import { IsUUID, IsDateString, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsInt, Min } from 'class-validator'

export enum InterviewType {
  PHONE_SCREEN = 'PHONE_SCREEN',
  VIDEO_CALL = 'VIDEO_CALL',
  IN_PERSON = 'IN_PERSON',
  TECHNICAL = 'TECHNICAL',
  HR = 'HR',
  PANEL = 'PANEL',
  CASE_STUDY = 'CASE_STUDY',
  GROUP_DISCUSSION = 'GROUP_DISCUSSION',
}

export class ScheduleInterviewDto {
  @ApiProperty()
  @IsUUID()
  applicationId: string

  @ApiProperty()
  @IsDateString()
  scheduledAt: string

  @ApiProperty({ enum: InterviewType })
  @IsEnum(InterviewType)
  type: InterviewType

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  location?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  meetingLink?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  round?: number
}
