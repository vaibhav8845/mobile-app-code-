import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger'
import { ApplicationsService } from './applications.service'
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard'
import { RolesGuard } from '@/common/guards/roles.guard'
import { Roles } from '@/common/decorators/roles.decorator'
import { CurrentUser } from '@/common/decorators/current-user.decorator'
import { CreateApplicationDto } from './dto/create-application.dto'
import { UpdateApplicationStatusDto } from './dto/update-status.dto'
import { ScheduleInterviewDto } from './dto/schedule-interview.dto'
import { ListApplicationsDto } from './dto/list-applications.dto'
import { RespondInterviewDto } from './dto/respond-interview.dto'
import { ReviewRescheduleDto } from './dto/review-reschedule.dto'

@ApiTags('Applications')
@ApiBearerAuth()
@Controller('applications')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @Post()
  @Roles('CANDIDATE', 'STUDENT')
  @ApiOperation({ summary: 'Apply to an opportunity' })
  apply(@CurrentUser() user: any, @Body() dto: CreateApplicationDto) {
    return this.applicationsService.apply(user.id, dto)
  }

  @Get('company')
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER', 'RECRUITER')
  @ApiOperation({ summary: "Get all applications for my company's opportunities" })
  findCompanyApplications(
    @CurrentUser() user: any,
    @Query() dto: ListApplicationsDto,
  ) {
    return this.applicationsService.findCompanyApplications(user.id, dto)
  }

  @Get('my')
  @Roles('CANDIDATE', 'STUDENT')
  @ApiOperation({ summary: 'Get my applications' })
  findMyApplications(
    @CurrentUser() user: any,
    @Query() dto: ListApplicationsDto,
  ) {
    return this.applicationsService.findMyApplications(user.id, dto)
  }

  @Get('opportunity/:opportunityId')
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER', 'RECRUITER', 'ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: "Get an opportunity's applications" })
  findOpportunityApplications(
    @Param('opportunityId') opportunityId: string,
    @CurrentUser() user: any,
    @Query() dto: ListApplicationsDto,
  ) {
    return this.applicationsService.findOpportunityApplications(
      opportunityId,
      user.id,
      dto
    )
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single application' })
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.applicationsService.findOne(id, user.id)
  }

  @Patch(':id/status')
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER', 'RECRUITER', 'ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Update application status' })
  updateStatus(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() dto: UpdateApplicationStatusDto
  ) {
    return this.applicationsService.updateStatus(id, user.id, dto)
  }

  @Post(':id/resume-viewed')
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER', 'RECRUITER', 'ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Mark candidate resume as viewed by employer' })
  markResumeViewed(@Param('id') id: string, @CurrentUser() user: any) {
    return this.applicationsService.markResumeViewed(id, user.id)
  }

  @Patch(':id/withdraw')
  @Roles('CANDIDATE', 'STUDENT')
  @ApiOperation({ summary: 'Withdraw an application' })
  withdraw(@Param('id') id: string, @CurrentUser() user: any) {
    return this.applicationsService.withdraw(id, user.id)
  }

  @Post('interviews')
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER', 'RECRUITER')
  @ApiOperation({ summary: 'Schedule an interview' })
  scheduleInterview(
    @CurrentUser() user: any,
    @Body() dto: ScheduleInterviewDto
  ) {
    return this.applicationsService.scheduleInterview(user.id, dto)
  }

  @Patch('interviews/:id/respond')
  @Roles('CANDIDATE', 'STUDENT')
  @ApiOperation({ summary: 'Respond to an interview invite' })
  respondToInterview(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() dto: RespondInterviewDto,
  ) {
    return this.applicationsService.respondToInterview(id, user.id, dto)
  }

  @Patch('interviews/:id/complete')
  @Roles('CANDIDATE', 'STUDENT')
  @ApiOperation({ summary: 'Mark an interview as completed' })
  completeInterview(@Param('id') id: string, @CurrentUser() user: any) {
    return this.applicationsService.completeInterview(id, user.id)
  }

  @Patch('interviews/:id/reschedule-review')
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER', 'RECRUITER')
  @ApiOperation({ summary: 'Accept or decline a candidate reschedule request' })
  reviewRescheduleRequest(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() dto: ReviewRescheduleDto,
  ) {
    return this.applicationsService.reviewRescheduleRequest(id, user.id, dto)
  }

  @Get('analytics/:opportunityId')
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER', 'RECRUITER', 'ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Get application analytics for an opportunity' })
  getAnalytics(
    @Param('opportunityId') opportunityId: string,
    @CurrentUser() user: any
  ) {
    return this.applicationsService.getApplicationAnalytics(opportunityId, user.id)
  }
}
