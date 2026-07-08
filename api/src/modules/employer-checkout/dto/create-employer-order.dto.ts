import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateEmployerOrderDto {
  @ApiProperty({ example: 'Growth Labs' })
  @IsString()
  @MaxLength(300)
  companyName: string;

  @ApiProperty({ example: 'founder@growthlabs.com' })
  @IsEmail()
  email: string;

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

  @ApiPropertyOptional({ example: 'SAVE1' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  couponCode?: string;
}
