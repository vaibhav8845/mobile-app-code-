import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator'

export enum ReviewRescheduleAction {
  ACCEPT = 'ACCEPT',
  DECLINE = 'DECLINE',
}

export class ReviewRescheduleDto {
  @ApiProperty({ enum: ReviewRescheduleAction })
  @IsEnum(ReviewRescheduleAction)
  action: ReviewRescheduleAction

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string
}
