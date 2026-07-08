import { Controller, Get, UseGuards } from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger'
import { AnalyticsService } from './analytics.service'
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard'
import { RolesGuard } from '@/common/guards/roles.guard'
import { Roles } from '@/common/decorators/roles.decorator'
import { CurrentUser } from '@/common/decorators/current-user.decorator'

@ApiTags('Analytics')
@ApiBearerAuth()
@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('candidate')
  @Roles('CANDIDATE', 'STUDENT')
  @ApiOperation({ summary: 'Get candidate analytics' })
  candidateAnalytics(@CurrentUser() user: any) {
    return this.analyticsService.getCandidateAnalytics(user.id)
  }

  @Get('employer')
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER', 'RECRUITER')
  @ApiOperation({ summary: 'Get employer analytics' })
  employerAnalytics(@CurrentUser() user: any) {
    return this.analyticsService.getEmployerAnalytics(user.id)
  }

  @Get('institute')
  @Roles('TPO', 'PLACEMENT_OFFICER', 'INSTITUTE_ADMIN')
  @ApiOperation({ summary: 'Get institute placement analytics' })
  instituteAnalytics(@CurrentUser() user: any) {
    return this.analyticsService.getInstituteAnalytics(user.id)
  }
}
