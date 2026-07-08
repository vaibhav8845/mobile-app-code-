import { BadRequestException, ConflictException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'crypto';
import { UserRole } from '@prisma/client';
import { PrismaService } from '@/database/prisma.service';
import { AuthService } from '@/modules/auth/auth.service';
import { CreateEmployerOrderDto } from './dto/create-employer-order.dto';
import { CompleteEmployerCheckoutDto } from './dto/complete-employer-checkout.dto';

type EmployerPlanId = 'STARTER' | 'GROWTH' | 'PROFESSIONAL' | 'ENTERPRISE';
type BillingCycle = 'MONTHLY' | 'ANNUAL';
type SupportedCurrency = 'EUR' | 'USD' | 'INR';
const SAVE1_COUPON = 'SAVE1';

const PLAN_CONFIG: Record<EmployerPlanId, { monthly: number; annual: number; foundedAnnual?: number; name: string }> = {
  STARTER: { name: 'Starter', monthly: 39, annual: 149, foundedAnnual: 99 },
  GROWTH: { name: 'Growth', monthly: 79, annual: 249, foundedAnnual: 199 },
  PROFESSIONAL: { name: 'Professional', monthly: 149, annual: 399, foundedAnnual: 349 },
  ENTERPRISE: { name: 'Enterprise', monthly: 299, annual: 799 },
};

const EUROPEAN_COUNTRIES = new Set([
  'AL', 'AD', 'AT', 'BA', 'BE', 'BG', 'BY', 'CH', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI',
  'FO', 'FR', 'GB', 'GE', 'GI', 'GR', 'HR', 'HU', 'IE', 'IS', 'IT', 'LI', 'LT', 'LU', 'LV',
  'MC', 'MD', 'ME', 'MK', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'RS', 'SE', 'SI', 'SK', 'SM',
  'UA', 'UK', 'VA', 'XK',
]);

const CURRENCY_RATES: Record<SupportedCurrency, number> = {
  EUR: 1,
  USD: 1.1,
  INR: 90,
};

@Injectable()
export class EmployerCheckoutService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly authService: AuthService,
  ) {}

  async createOrder(dto: CreateEmployerOrderDto) {
    await this.ensureRegistrationAvailable(dto.email);

    const pricing = this.resolvePricing(dto.planId, dto.billingCycle, dto.country, dto.couponCode);
    const keyId = this.configService.get<string>('RAZORPAY_KEY_ID');
    const keySecret = this.configService.get<string>('RAZORPAY_KEY_SECRET');

    if (!keyId || !keySecret) {
      throw new InternalServerErrorException('Razorpay credentials are not configured');
    }

    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: pricing.amountInMinorUnits,
        currency: pricing.currency,
        receipt: `emp_${Date.now()}`,
        notes: {
          companyName: dto.companyName.trim(),
          country: dto.country.toUpperCase(),
          planId: dto.planId,
          billingCycle: dto.billingCycle,
          originalAmount: String(pricing.originalAmount),
          finalAmount: String(pricing.amount),
          couponCode: pricing.appliedCouponCode ?? '',
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new InternalServerErrorException(`Failed to create Razorpay order: ${errorText}`);
    }

    const order = await response.json();

    return {
      orderId: order.id,
      amount: pricing.amount,
      originalAmount: pricing.originalAmount,
      currency: pricing.currency,
      amountInMinorUnits: pricing.amountInMinorUnits,
      planName: PLAN_CONFIG[dto.planId].name,
      billingCycle: dto.billingCycle,
      country: dto.country.toUpperCase(),
      isFoundingPrice: pricing.isFoundingPrice,
      appliedCouponCode: pricing.appliedCouponCode,
      merchantId: this.configService.get<string>('RAZORPAY_MERCHANT_ID') ?? '',
    };
  }

  async verifyPaymentAndRegister(dto: CompleteEmployerCheckoutDto) {
    if (!dto.agreeTerms) {
      throw new BadRequestException('You must accept the terms to continue');
    }

    await this.ensureRegistrationAvailable(dto.email);

    const keySecret = this.configService.get<string>('RAZORPAY_KEY_SECRET');
    if (!keySecret) {
      throw new InternalServerErrorException('Razorpay credentials are not configured');
    }

    const expectedSignature = createHmac('sha256', keySecret)
      .update(`${dto.razorpayOrderId}|${dto.razorpayPaymentId}`)
      .digest('hex');

    if (expectedSignature !== dto.razorpaySignature) {
      throw new BadRequestException('Payment verification failed');
    }

    const pricing = this.resolvePricing(dto.planId, dto.billingCycle, dto.country, dto.couponCode);

    return this.authService.register({
      email: dto.email,
      password: dto.password,
      firstName: dto.firstName,
      lastName: dto.lastName,
      phone: dto.phone,
      role: UserRole.EMPLOYER,
      companyName: dto.companyName,
      country: dto.country.toUpperCase(),
      metadata: {
        employerSubscription: {
          planId: dto.planId,
          billingCycle: dto.billingCycle,
          country: dto.country.toUpperCase(),
          currency: pricing.currency,
          amount: pricing.amount,
          originalAmount: pricing.originalAmount,
          isFoundingPrice: pricing.isFoundingPrice,
          couponCode: pricing.appliedCouponCode,
          paymentProvider: 'razorpay',
          razorpayOrderId: dto.razorpayOrderId,
          razorpayPaymentId: dto.razorpayPaymentId,
        },
      },
    } as any);
  }

  private async ensureRegistrationAvailable(email: string) {
    const existing = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }
  }

  private resolvePricing(planId: EmployerPlanId, billingCycle: BillingCycle, country: string, couponCode?: string) {
    const normalizedCountry = String(country ?? '').trim().toUpperCase();
    const currency = this.resolveCurrency(normalizedCountry);
    const basePlan = PLAN_CONFIG[planId];
    const originalAmount = billingCycle === 'MONTHLY' ? basePlan.monthly : basePlan.annual;
    const isFoundingPrice =
      normalizedCountry === 'HU' &&
      billingCycle === 'ANNUAL' &&
      typeof basePlan.foundedAnnual === 'number';
    const payableBaseAmount = isFoundingPrice ? basePlan.foundedAnnual! : originalAmount;
    const normalizedCouponCode = String(couponCode ?? '').trim().toUpperCase();
    const hasSave1Coupon = normalizedCouponCode === SAVE1_COUPON;
    const amount = hasSave1Coupon ? 1 : this.convertFromEuro(payableBaseAmount, currency);

    return {
      currency,
      originalAmount: this.convertFromEuro(originalAmount, currency),
      amount,
      amountInMinorUnits: Math.round(amount * 100),
      isFoundingPrice,
      appliedCouponCode: hasSave1Coupon ? SAVE1_COUPON : undefined,
    };
  }

  private resolveCurrency(country: string): SupportedCurrency {
    if (country === 'IN') return 'INR';
    if (EUROPEAN_COUNTRIES.has(country)) return 'EUR';
    return 'USD';
  }

  private convertFromEuro(amountInEuro: number, currency: SupportedCurrency) {
    const converted = amountInEuro * CURRENCY_RATES[currency];

    if (currency === 'INR') {
      return Math.round(converted / 100) * 100 - 1;
    }

    return Math.round(converted);
  }
}
