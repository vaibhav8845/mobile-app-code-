import {
  Controller,
  Get,
  Patch,
  Delete,
  Put,
  Param,
  Body,
  Query,
  UseGuards,
  Post,
} from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger'
import { AdminService } from './admin.service'
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard'
import { RolesGuard } from '@/common/guards/roles.guard'
import { Roles } from '@/common/decorators/roles.decorator'
import { CurrentUser } from '@/common/decorators/current-user.decorator'

@ApiTags('Admin')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'SUPER_ADMIN')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Get platform statistics' })
  getPlatformStats() {
    return this.adminService.getPlatformStats()
  }

  @Get('users')
  @ApiOperation({ summary: 'List all users' })
  listUsers(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('role') role?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('category') category?: string,
    @Query('company') company?: string,
    @Query('institute') institute?: string,
  ) {
    return this.adminService.listUsers({ page, limit, role, status, search, category, company, institute })
  }

  @Patch('users/:id/status')
  @ApiOperation({ summary: 'Update user status' })
  updateUserStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @CurrentUser() admin: any
  ) {
    return this.adminService.updateUserStatus(id, status, admin.id)
  }

  @Delete('users/:id')
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Delete (soft-ban) a user' })
  deleteUser(@Param('id') id: string, @CurrentUser() admin: any) {
    return this.adminService.deleteUser(id, admin.id)
  }

  @Get('verifications')
  @ApiOperation({ summary: 'Get all verifications (companies + institutes)' })
  getPendingVerifications(
    @Query('status') status?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.adminService.getPendingVerifications({ status, page, limit })
  }

  @Patch('verifications/:companyId')
  @ApiOperation({ summary: 'Approve or reject a company verification' })
  verifyCompany(
    @Param('companyId') companyId: string,
    @Body() body: { approved: boolean; reason?: string },
    @CurrentUser() admin: any
  ) {
    return this.adminService.verifyCompany(
      companyId,
      body.approved,
      body.reason,
      admin.id
    )
  }

  @Get('audit-logs')
  @ApiOperation({ summary: 'Get audit log' })
  getAuditLogs(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('action') action?: string
  ) {
    return this.adminService.getAuditLogs({ page, limit, action })
  }

  @Get('companies')
  @ApiOperation({ summary: 'List all companies' })
  listCompanies(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('status') status?: string
  ) {
    return this.adminService.listCompanies({ page, limit, search, status })
  }

  @Get('opportunities')
  @ApiOperation({ summary: 'List all opportunities' })
  listOpportunities(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('type') type?: string,
  ) {
    return this.adminService.listOpportunities({ page, limit, search, status, type })
  }

  @Patch('opportunities/:id/moderate')
  @ApiOperation({ summary: 'Approve or reject an opportunity' })
  moderateOpportunity(
    @Param('id') id: string,
    @Body() body: { approved: boolean; reason?: string },
    @CurrentUser() admin: any
  ) {
    return this.adminService.moderateOpportunity(
      id,
      body.approved ? 'ACTIVE' : 'REJECTED',
      body.reason,
      admin.id
    )
  }

  @Get('growth-metrics')
  @ApiOperation({ summary: 'Get growth metrics' })
  getGrowthMetrics(@Query('days') days?: number) {
    return this.adminService.getGrowthMetrics(days)
  }

  @Get('settings')
  @ApiOperation({ summary: 'Get platform settings' })
  getPlatformSettings() {
    return this.adminService.getPlatformSettings()
  }

  @Put('settings')
  @ApiOperation({ summary: 'Update platform settings' })
  updatePlatformSettings(@Body() body: any) {
    return this.adminService.updatePlatformSettings(body)
  }

  @Get('institutes')
  @ApiOperation({ summary: 'List all institutes' })
  listInstitutes(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('status') status?: string
  ) {
    return this.adminService.listInstitutes({ page, limit, search, status })
  }

  @Get('institutes/:id')
  @ApiOperation({ summary: 'Get institute details with student records' })
  getInstituteDetails(@Param('id') id: string) {
    return this.adminService.getInstituteDetails(id)
  }

  @Patch('verifications/institute/:id')
  @ApiOperation({ summary: 'Approve or reject an institute' })
  verifyInstitute(
    @Param('id') id: string,
    @Body() body: { approved: boolean; reason?: string },
    @CurrentUser() admin: any
  ) {
    return this.adminService.verifyInstitute(id, body.approved, body.reason, admin.id)
  }

  @Get('applications')
  @ApiOperation({ summary: 'List all applications (admin view)' })
  listApplications(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('status') status?: string
  ) {
    return this.adminService.listAllApplications({ page, limit, search, status })
  }

  @Patch('applications/:id/status')
  @ApiOperation({ summary: 'Update application status (admin)' })
  updateApplicationStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @CurrentUser() admin: any
  ) {
    return this.adminService.updateApplicationStatus(id, status, admin.id)
  }

  @Patch('opportunities/:id/status')
  @ApiOperation({ summary: 'Update opportunity status' })
  updateOpportunityStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @CurrentUser() admin: any
  ) {
    return this.adminService.updateOpportunityStatus(id, status, admin.id)
  }

  @Patch('opportunities/:id/delete-request')
  @ApiOperation({ summary: 'Approve or decline an employer delete request for an opportunity' })
  reviewOpportunityDeleteRequest(
    @Param('id') id: string,
    @Body('action') action: 'APPROVE' | 'DECLINE',
    @CurrentUser() admin: any
  ) {
    return this.adminService.reviewOpportunityDeleteRequest(id, action, admin.id)
  }

  @Delete('opportunities/:id')
  @ApiOperation({ summary: 'Remove (soft-delete) an opportunity' })
  removeOpportunity(@Param('id') id: string, @CurrentUser() admin: any) {
    return this.adminService.removeOpportunity(id, admin.id)
  }

  @Get('support')
  @ApiOperation({ summary: 'List support tickets' })
  @Roles('ADMIN', 'SUPER_ADMIN', 'SUPPORT')
  listSupportTickets(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: string,
    @Query('search') search?: string
  ) {
    return this.adminService.listSupportTickets({ page, limit, status, search })
  }

  @Patch('support/:id/status')
  @ApiOperation({ summary: 'Update support ticket status' })
  @Roles('ADMIN', 'SUPER_ADMIN', 'SUPPORT')
  updateSupportTicketStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @CurrentUser() admin: any
  ) {
    return this.adminService.updateSupportTicketStatus(id, status, admin.id)
  }
}
