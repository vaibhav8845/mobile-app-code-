import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../../database/prisma.service';
import { UsersService } from '../users/users.service';
import { EmailService } from '../../common/services/email.service';
import { normalizePhoneNumber } from '../../common/phone.util';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UserRole, UserStatus } from '@prisma/client';
import slugify from 'slugify';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private usersService: UsersService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private emailService: EmailService,
  ) {}

  async register(dto: RegisterDto) {
    if (dto.role === UserRole.EMPLOYER && !String(dto.companyName ?? '').trim()) {
      throw new BadRequestException('Please continue with employer plan selection before creating an employer account');
    }

    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: { candidateProfile: true },
    });

    if (existing) {
      if (!existing.emailVerified || existing.status === UserStatus.PENDING_VERIFICATION) {
        await this.prisma.otpCode.updateMany({
          where: { userId: existing.id, purpose: 'EMAIL_VERIFICATION', isUsed: false },
          data: { isUsed: true },
        });

        await this.sendVerificationEmail(existing);

        return {
          userId: existing.id,
          email: existing.email,
          message: 'Account already exists but is not verified. A new OTP has been sent to your email.',
        };
      }

      throw new ConflictException('An account with this email already exists');
    }

    const rounds = this.configService.get('app.bcryptRounds', 12);
    const passwordHash = await bcrypt.hash(dto.password, rounds);

    const referralCode = this.generateReferralCode();
    const normalizedPhone = this.normalizePhone(dto.phone);
    let phoneToStore: string | undefined;

    if (normalizedPhone) {
      const phoneOwner = await this.prisma.user.findFirst({
        where: { phone: normalizedPhone },
        select: { id: true, email: true },
      });

      if (phoneOwner) {
        this.logger.warn(
          `Skipping duplicate phone during registration for ${dto.email.toLowerCase()}; already used by ${phoneOwner.email}`,
        );
      } else {
        phoneToStore = normalizedPhone;
      }
    }

    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        phone: phoneToStore,
        passwordHash,
        firstName: dto.firstName?.trim() || null,
        lastName: dto.lastName?.trim() || null,
        role: dto.role || UserRole.CANDIDATE,
        status: UserStatus.PENDING_VERIFICATION,
        referralCode,
        metadata: dto.metadata as any,
        referredById: dto.referralCode
          ? await this.findUserByReferralCode(dto.referralCode)
          : null,
      },
    });

    await this.createRoleProfile(user.id, dto);
    await this.sendVerificationEmail(user);

    this.logger.log(`New user registered: ${user.email} (${user.role})`);

    return {
      userId: user.id,
      email: user.email,
      message: 'Account created. Please verify your email to continue.',
    };
  }

  async login(dto: LoginDto, ipAddress?: string, userAgent?: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minutes = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
      throw new ForbiddenException(`Account locked. Try again in ${minutes} minutes.`);
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);

    if (!passwordValid) {
      await this.handleFailedLogin(user);
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.status === UserStatus.PENDING_VERIFICATION || !user.emailVerified) {
      await this.sendVerificationEmail(user);
      throw new ForbiddenException('Please verify your email before signing in. A new OTP has been sent to your inbox.');
    }

    if (user.status === UserStatus.SUSPENDED) {
      throw new ForbiddenException('Your account has been suspended. Contact support.');
    }

    if (user.status === UserStatus.BANNED) {
      throw new ForbiddenException('Your account has been permanently banned.');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date(),
        lastLoginIp: ipAddress,
        loginCount: { increment: 1 },
        failedLoginCount: 0,
        lockedUntil: null,
      },
    });

    const tokens = await this.generateTokens(user.id, user.email, user.role);

    await this.prisma.session.create({
      data: {
        userId: user.id,
        token: tokens.accessToken,
        ipAddress,
        userAgent,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });

    this.logger.log(`User logged in: ${user.email}`);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async refreshToken(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get('jwt.refreshSecret'),
      });

      const storedToken = await this.prisma.refreshToken.findUnique({
        where: { token: refreshToken },
      });

      if (!storedToken || storedToken.isRevoked) {
        if (storedToken && !storedToken.isRevoked) {
          await this.revokeTokenFamily(storedToken.family);
        }
        throw new UnauthorizedException('Invalid refresh token');
      }

      if (storedToken.expiresAt < new Date()) {
        throw new UnauthorizedException('Refresh token expired');
      }

      await this.prisma.refreshToken.update({
        where: { id: storedToken.id },
        data: { isRevoked: true },
      });

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
      });

      if (!user || user.status !== UserStatus.ACTIVE) {
        throw new UnauthorizedException('User not found or inactive');
      }

      return this.generateTokens(user.id, user.email, user.role, storedToken.family);
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(userId: string, accessToken: string) {
    await Promise.all([
      this.prisma.session.updateMany({
        where: { userId, token: accessToken },
        data: { isActive: false },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId, isRevoked: false },
        data: { isRevoked: true },
      }),
    ]);
    this.logger.log(`User logged out: ${userId}`);
    return { message: 'Logged out successfully' };
  }

  async verifyEmail(userId: string, code: string) {
    const otp = await this.prisma.otpCode.findFirst({
      where: {
        userId,
        code,
        purpose: 'EMAIL_VERIFICATION',
        isUsed: false,
        expiresAt: { gt: new Date() },
      },
    });

    if (!otp) {
      throw new BadRequestException('Invalid or expired verification code');
    }

    const [updatedUser] = await Promise.all([
      this.prisma.user.update({
        where: { id: userId },
        data: {
          emailVerified: true,
          status: UserStatus.ACTIVE,
          onboardingStep: 1,
        },
      }),
      this.prisma.otpCode.update({
        where: { id: otp.id },
        data: { isUsed: true },
      }),
    ]);

    const tokens = await this.generateTokens(updatedUser.id, updatedUser.email, updatedUser.role);

    this.logger.log(`Email verified and account activated: ${updatedUser.email}`);

    return {
      user: this.sanitizeUser(updatedUser),
      ...tokens,
      message: 'Email verified successfully',
    };
  }

  async requestPasswordReset(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      return { message: 'If this email exists, a reset link has been sent.' };
    }

    const token = uuidv4();
    await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });

    const frontendUrl = this.configService.get('FRONTEND_URL', 'https://internship.interviewaxis.com');
    const resetUrl = `${frontendUrl}/auth/reset-password?token=${token}`;
    const firstName = (user as any).candidateProfile?.firstName || '';
    try {
      await this.emailService.sendPasswordResetEmail(user.email, firstName, resetUrl);
    } catch (err: any) {
      this.logger.error(`Failed to send password reset email to ${email}: ${err.message}`);
    }
    this.logger.log(`Password reset requested for: ${email}`);
    return { message: 'If this email exists, a reset link has been sent.' };
  }

  async resetPassword(token: string, newPassword: string) {
    const resetToken = await this.prisma.passwordResetToken.findUnique({
      where: { token },
    });

    if (!resetToken || resetToken.isUsed || resetToken.expiresAt < new Date()) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const rounds = this.configService.get('app.bcryptRounds', 12);
    const passwordHash = await bcrypt.hash(newPassword, rounds);

    await Promise.all([
      this.prisma.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: resetToken.id },
        data: { isUsed: true },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: resetToken.userId },
        data: { isRevoked: true },
      }),
    ]);

    return { message: 'Password reset successfully' };
  }

  async validateUser(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (user && user.passwordHash && await bcrypt.compare(password, user.passwordHash)) {
      return user;
    }
    return null;
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        candidateProfile: true,
        employerProfile: { include: { company: true } },
        instituteProfile: { include: { institute: true } },
      },
    });

    if (!user) throw new UnauthorizedException();
    return this.sanitizeUser(user);
  }

  private async generateTokens(
    userId: string,
    email: string,
    role: UserRole,
    family?: string,
  ) {
    const tokenFamily = family || uuidv4();
    const payload = { sub: userId, email, role };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload),
      this.jwtService.signAsync(payload, {
        secret: this.configService.get('jwt.refreshSecret'),
        expiresIn: this.configService.get('jwt.refreshExpiresIn'),
      }),
    ]);

    await this.prisma.refreshToken.create({
      data: {
        userId,
        token: refreshToken,
        family: tokenFamily,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    return { accessToken, refreshToken };
  }

  private async handleFailedLogin(user: any) {
    const failedCount = user.failedLoginCount + 1;
    const lockUntil = failedCount >= 5
      ? new Date(Date.now() + 15 * 60 * 1000)
      : null;

    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLoginCount: failedCount, lockedUntil: lockUntil },
    });
  }

  private async revokeTokenFamily(family: string) {
    await this.prisma.refreshToken.updateMany({
      where: { family },
      data: { isRevoked: true },
    });
  }

  private async createRoleProfile(userId: string, dto: RegisterDto) {
    // Candidate profiles created by default
    if (!dto.role || dto.role === UserRole.CANDIDATE || dto.role === UserRole.STUDENT) {
      await this.prisma.candidateProfile.create({
        data: {
          userId,
          firstName: dto.firstName || '',
          lastName: dto.lastName || '',
        },
      });
      return;
    }

    if (dto.role === UserRole.EMPLOYER) {
      const companyName = String(dto.companyName ?? '').trim();
      if (!companyName) {
        throw new BadRequestException('Please continue with employer plan selection before creating an employer account');
      }

      const companySlug = await this.generateUniqueCompanySlug(companyName);
      await this.prisma.$transaction(async (tx) => {
        const company = await tx.company.create({
          data: {
            name: companyName,
            slug: companySlug,
            headquarters: dto.country || null,
            verificationStatus: 'PENDING',
            metadata: {
              country: dto.country || null,
              onboarding: dto.metadata ?? null,
            },
          },
        });

        await tx.employerProfile.create({
          data: {
            userId,
            companyId: company.id,
            isAdmin: true,
            designation: 'Account Owner',
          },
        });
      });
    }
  }

  private async findUserByReferralCode(code: string): Promise<string | null> {
    const user = await this.prisma.user.findUnique({
      where: { referralCode: code },
      select: { id: true },
    });
    return user?.id || null;
  }

  async resendVerificationEmail(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { candidateProfile: true },
    });
    if (!user) throw new NotFoundException('User not found');
    if (user.emailVerified) throw new BadRequestException('Email already verified');

    await this.prisma.otpCode.updateMany({
      where: { userId: user.id, purpose: 'EMAIL_VERIFICATION', isUsed: false },
      data: { isUsed: true },
    });

    await this.sendVerificationEmail(user);
    return { message: 'Verification code resent' };
  }

  private async sendVerificationEmail(user: any) {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const firstName = user.candidateProfile?.firstName || user.firstName || '';
    const otp = await this.prisma.otpCode.create({
      data: {
        userId: user.id,
        email: user.email,
        code,
        purpose: 'EMAIL_VERIFICATION',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    try {
      await this.emailService.sendVerificationEmail(user.email, firstName, code);
    } catch (err: any) {
      await this.prisma.otpCode.update({
        where: { id: otp.id },
        data: { isUsed: true },
      });
      this.logger.error(`Failed to send verification email to ${user.email}: ${err.message}`);
      throw new ServiceUnavailableException('Verification email could not be sent right now. Please try again in a moment.');
    }
  }

  private generateReferralCode(): string {
    return Math.random().toString(36).substring(2, 10).toUpperCase();
  }

  private normalizePhone(phone?: string | null) {
    return normalizePhoneNumber(phone);
  }

  private async generateUniqueCompanySlug(companyName: string) {
    const baseSlug = slugify(companyName, { lower: true, strict: true }) || 'company';
    let slug = baseSlug;
    let suffix = 1;

    while (await this.prisma.company.findUnique({ where: { slug }, select: { id: true } })) {
      suffix += 1;
      slug = `${baseSlug}-${suffix}`;
    }

    return slug;
  }

  sanitizeUser(user: any) {
    const { passwordHash, twoFactorSecret, ...safe } = user;
    return safe;
  }
}
