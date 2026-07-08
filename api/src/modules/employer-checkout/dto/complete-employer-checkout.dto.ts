import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CompleteEmployerCheckoutDto {
  @ApiProperty({ example: 'rzp_order_123' })
  @IsString()
  razorpayOrderId: string;

  @ApiProperty({ example: 'pay_123' })
  @IsString()
  razorpayPaymentId: string;

  @ApiProperty({ example: 'generated_signature' })
  @IsString()
  razorpaySignature: string;

  @ApiProperty({ example: 'Growth Labs' })
  @IsString()
  @MaxLength(300)
  companyName: string;

  @ApiProperty({ example: 'HU' })
  @IsString()
  @MaxLength(10)
  country: string;

  @ApiProperty({ example: 'GROWTH' })
  @IsIn(['STARTER', 'GROWTH', 'PROFESSIONAL', 'ENTERPRISE'])
  planId: 'STARTER' | 'GROWTH' | 'PROFESSIONAL' | 'ENTERPRISE';

  @ApiProperty({ example: 'ANNUAL' })
  @IsIn(['MONTHLY', 'ANNUAL'])
  billingCycle: 'MONTHLY' | 'ANNUAL';

  @ApiProperty({ example: 'Aman' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  firstName: string;

  @ApiProperty({ example: 'Sharma' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  lastName: string;

  @ApiProperty({ example: 'founder@growthlabs.com' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ example: 'SecurePass123' })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
    message: 'Password must contain uppercase, lowercase, and number',
  })
  password: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  agreeTerms: boolean;

  @ApiPropertyOptional({ example: 'SAVE1' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  couponCode?: string;
}
