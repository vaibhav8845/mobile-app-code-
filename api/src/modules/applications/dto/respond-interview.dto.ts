import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsEnum, IsISO8601, IsOptional, IsString, MaxLength } from 'class-validator'

export enum InterviewResponseAction {
  ACCEPT = 'ACCEPT',
  DECLINE = 'DECLINE',
  RESCHEDULE = 'RESCHEDULE',
}

export class RespondInterviewDto {
  @ApiProperty({ enum: InterviewResponseAction })
  @IsEnum(InterviewResponseAction)
  action: InterviewResponseAction

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsISO8601()
  proposedScheduledAt?: string
}
