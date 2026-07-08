import { IsString, IsOptional, IsUUID, MaxLength } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class CreateApplicationDto {
  @ApiProperty()
  @IsUUID()
  opportunityId: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  coverLetter?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  resumeId?: string
}
