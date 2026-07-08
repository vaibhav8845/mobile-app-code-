import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { normalizePhoneNumber } from '../../../common/phone.util';

export class RegisterInstituteDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(300)
  instituteName: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  instituteType: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  state: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  city: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  website?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  studentRange?: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  tpoName: string;

  @ApiProperty()
  @IsEmail()
  tpoEmail: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => normalizePhoneNumber(value))
  @IsString()
  @Matches(/^\+?[1-9]\d{7,14}$/, { message: 'Invalid phone number' })
  tpoPhone?: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  designation: string;

  @ApiProperty()
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @MaxLength(128)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
    message: 'Password must contain uppercase, lowercase, and number',
  })
  password: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  selectedPlan?: string;
}
