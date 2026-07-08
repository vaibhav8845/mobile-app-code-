import {
  Controller,
  Get,
  Put,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger'
import { UsersService } from './users.service'
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard'
import { CurrentUser } from '@/common/decorators/current-user.decorator'

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current user full profile' })
  getMe(@CurrentUser() user: any) {
    return this.usersService.findById(user.id)
  }

  @Get('me/stats')
  @ApiOperation({ summary: 'Get current user stats' })
  getStats(@CurrentUser() user: any) {
    return this.usersService.getStats(user.id)
  }

  @Get('me/dashboard')
  @ApiOperation({ summary: 'Get candidate dashboard data (upcoming interviews etc.)' })
  getDashboard(@CurrentUser() user: any) {
    return this.usersService.getCandidateDashboard(user.id)
  }

  @Get('me/recommendations')
  @ApiOperation({ summary: 'Get candidate assessments and learning recommendations based on profile skills' })
  getRecommendations(@CurrentUser() user: any) {
    return this.usersService.getCandidateRecommendations(user.id)
  }

  @Post('me/learning-certificates')
  @ApiOperation({ summary: 'Issue a learning certificate for a completed course' })
  issueLearningCertificate(
    @CurrentUser() user: any,
    @Body() dto: { courseId?: string; courseTitle?: string; provider?: string; category?: string },
  ) {
    return this.usersService.issueLearningCertificate(user.id, dto)
  }

  @Get('me/interviews')
  @ApiOperation({ summary: 'Get all my interviews' })
  getInterviews(@CurrentUser() user: any) {
    return this.usersService.getMyInterviews(user.id)
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update user info (firstName, lastName, phone, avatarUrl)' })
  updateMe(@CurrentUser() user: any, @Body() dto: { firstName?: string; lastName?: string; phone?: string; avatarUrl?: string }) {
    return this.usersService.updateUser(user.id, dto)
  }

  @Delete('me')
  @ApiOperation({ summary: 'Deactivate (soft-delete) current user account' })
  deleteMe(@CurrentUser() user: any) {
    return this.usersService.deactivateAccount(user.id)
  }

  @Post('me/account-deletion-request')
  @ApiOperation({ summary: 'Request account deletion approval from admin' })
  requestAccountDeletion(@CurrentUser() user: any, @Body() body: { note?: string }) {
    return this.usersService.createAccountDeletionRequest(user.id, body?.note)
  }

  @Patch('me/password')
  @ApiOperation({ summary: 'Change password' })
  changePassword(
    @CurrentUser() user: any,
    @Body() dto: { currentPassword: string; newPassword: string }
  ) {
    return this.usersService.changePassword(user.id, dto.currentPassword, dto.newPassword)
  }

  @Put('me/profile')
  @ApiOperation({ summary: 'Update current user profile' })
  async updateProfile(@CurrentUser() user: any, @Body() dto: any) {
    const result = await this.usersService.updateMyProfile(user.id, dto)
    if (user.role === 'CANDIDATE' || user.role === 'STUDENT') {
      await this.usersService.updateProfileCompleteness(user.id)
    }
    return result
  }

  @Post('me/education')
  @ApiOperation({ summary: 'Add education entry' })
  addEducation(@CurrentUser() user: any, @Body() dto: any) {
    return this.usersService.addEducation(user.id, dto)
  }

  @Put('me/education/:id')
  @ApiOperation({ summary: 'Update education entry' })
  updateEducation(@Param('id') id: string, @CurrentUser() user: any, @Body() dto: any) {
    return this.usersService.updateEducation(id, user.id, dto)
  }

  @Delete('me/education/:id')
  @ApiOperation({ summary: 'Delete education entry' })
  deleteEducation(@Param('id') id: string, @CurrentUser() user: any) {
    return this.usersService.deleteEducation(id, user.id)
  }

  @Post('me/experience')
  @ApiOperation({ summary: 'Add experience entry' })
  addExperience(@CurrentUser() user: any, @Body() dto: any) {
    return this.usersService.addExperience(user.id, dto)
  }

  @Put('me/experience/:id')
  @ApiOperation({ summary: 'Update experience entry' })
  updateExperience(@Param('id') id: string, @CurrentUser() user: any, @Body() dto: any) {
    return this.usersService.updateExperience(id, user.id, dto)
  }

  @Delete('me/experience/:id')
  @ApiOperation({ summary: 'Delete experience entry' })
  deleteExperience(@Param('id') id: string, @CurrentUser() user: any) {
    return this.usersService.deleteExperience(id, user.id)
  }

  @Post('me/skills/:skillId')
  @ApiOperation({ summary: 'Add a skill' })
  addSkill(
    @Param('skillId') skillId: string,
    @CurrentUser() user: any,
    @Body('proficiency') proficiency?: string
  ) {
    return this.usersService.addSkill(user.id, skillId, proficiency)
  }

  @Delete('me/skills/:skillId')
  @ApiOperation({ summary: 'Remove a skill' })
  removeSkill(@Param('skillId') skillId: string, @CurrentUser() user: any) {
    return this.usersService.removeSkill(user.id, skillId)
  }

  @Get('me/saved-opportunities')
  @ApiOperation({ summary: 'Get saved opportunities' })
  getSavedOpportunities(@CurrentUser() user: any) {
    return this.usersService.getSavedOpportunities(user.id)
  }

  @Post('me/saved-opportunities/:opportunityId')
  @ApiOperation({ summary: 'Save an opportunity' })
  saveOpportunity(@Param('opportunityId') id: string, @CurrentUser() user: any) {
    return this.usersService.saveOpportunity(user.id, id)
  }

  @Delete('me/saved-opportunities/:opportunityId')
  @ApiOperation({ summary: 'Unsave an opportunity' })
  unsaveOpportunity(@Param('opportunityId') id: string, @CurrentUser() user: any) {
    return this.usersService.unsaveOpportunity(user.id, id)
  }

  @Get('candidates')
  @ApiOperation({ summary: 'Search candidates (employer talent search)' })
  searchCandidates(
    @CurrentUser() user: any,
    @Query('search') search?: string,
    @Query('location') location?: string,
    @Query('openToWork') openToWork?: string,
    @Query('category') category?: string,
    @Query('instituteId') instituteId?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.usersService.searchCandidates({
      requesterRole: user?.role,
      search,
      location,
      openToWork: openToWork === 'true',
      category,
      instituteId,
      page,
      limit,
    })
  }

  @Post('candidates/:id/view')
  @ApiOperation({ summary: 'Track employer viewing a candidate profile' })
  trackCandidateProfileView(@Param('id') id: string, @CurrentUser() user: any) {
    return this.usersService.trackCandidateProfileView(id, user.id)
  }

  @Post('candidates/:id/resume-view')
  @ApiOperation({ summary: 'Track employer viewing a candidate resume' })
  trackCandidateResumeView(@Param('id') id: string, @CurrentUser() user: any) {
    return this.usersService.trackCandidateResumeView(id, user.id)
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get user public profile by ID' })
  findById(@Param('id') id: string) {
    return this.usersService.findById(id)
  }
}
