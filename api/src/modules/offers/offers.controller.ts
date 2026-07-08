import { Controller, Get, Post, Put, Patch, Delete, Param, Body, Query, UseGuards } from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger'
import { UserRole } from '@prisma/client'
import { OffersService } from './offers.service'
import { Roles } from '@/common/decorators/roles.decorator'
import { Public } from '@/common/decorators/public.decorator'
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard'
import { RolesGuard } from '@/common/guards/roles.guard'
import { CurrentUser } from '@/common/decorators/current-user.decorator'

const OFFER_EMPLOYER_ROLES = [UserRole.EMPLOYER, UserRole.EMPLOYER_ADMIN, UserRole.RECRUITER] as const

@ApiTags('Offers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('offers')
export class OffersController {
  constructor(private readonly svc: OffersService) {}

  private getCompanyId(user: any) {
    return user?.companyId ?? user?.employerProfile?.companyId ?? user?.recruiterProfile?.companyId ?? null
  }

  @Get('templates')
  @Roles(...OFFER_EMPLOYER_ROLES)
  @ApiOperation({ summary: 'List offer templates for company' })
  listTemplates(@CurrentUser() user: any, @Query('companyId') companyId?: string) {
    const cId = companyId ?? this.getCompanyId(user)
    return this.svc.listTemplates(cId, user.id)
  }

  @Get('templates/:id')
  @Roles(...OFFER_EMPLOYER_ROLES)
  getTemplate(@Param('id') id: string, @CurrentUser() user: any) {
    return this.svc.getTemplate(id, this.getCompanyId(user), user.id)
  }

  @Post('templates')
  @Roles(...OFFER_EMPLOYER_ROLES)
  createTemplate(@CurrentUser() user: any, @Body() dto: any) {
    return this.svc.createTemplate(this.getCompanyId(user), user.id, dto)
  }

  @Put('templates/:id')
  @Roles(...OFFER_EMPLOYER_ROLES)
  updateTemplate(@Param('id') id: string, @CurrentUser() user: any, @Body() dto: any) {
    return this.svc.updateTemplate(id, this.getCompanyId(user), user.id, dto)
  }

  @Post('templates/:id/clone')
  @Roles(...OFFER_EMPLOYER_ROLES)
  cloneTemplate(@Param('id') id: string, @CurrentUser() user: any) {
    return this.svc.cloneTemplate(id, this.getCompanyId(user), user.id)
  }

  @Delete('templates/:id')
  @Roles(...OFFER_EMPLOYER_ROLES)
  deleteTemplate(@Param('id') id: string, @CurrentUser() user: any) {
    return this.svc.deleteTemplate(id, this.getCompanyId(user), user.id)
  }

  @Get()
  @Roles(...OFFER_EMPLOYER_ROLES)
  @ApiOperation({ summary: 'List all offer letters for company' })
  listOffers(
    @CurrentUser() user: any,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.svc.listOffers(this.getCompanyId(user), { status, search }, user.id)
  }

  @Post()
  @Roles(...OFFER_EMPLOYER_ROLES)
  @ApiOperation({ summary: 'Create offer letter' })
  createOffer(@CurrentUser() user: any, @Body() dto: any) {
    return this.svc.createOffer(this.getCompanyId(user), user.id, dto)
  }

  @Delete(':id')
  @Roles(...OFFER_EMPLOYER_ROLES)
  @ApiOperation({ summary: 'Delete offer letter' })
  deleteOffer(@Param('id') id: string, @CurrentUser() user: any) {
    return this.svc.deleteOffer(id, this.getCompanyId(user), user.id)
  }

  @Get('approvals/pending')
  @Roles(...OFFER_EMPLOYER_ROLES)
  @ApiOperation({ summary: 'Get pending approvals for current user' })
  async getPendingApprovals(@CurrentUser() user: any) {
    return (this as any).svc['prisma'].offerApproval.findMany({
      where: { approverId: user.id, status: 'PENDING' },
      include: {
        offer: {
          include: {
            application: {
              include: {
                candidate: { select: { firstName: true, lastName: true } },
                opportunity: { select: { title: true } },
              },
            },
            createdBy: { select: { firstName: true, lastName: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })
  }

  @Patch('approvals/:offerId/decide')
  @Roles(...OFFER_EMPLOYER_ROLES)
  @ApiOperation({ summary: 'Approve or reject an offer' })
  decideApproval(
    @Param('offerId') offerId: string,
    @CurrentUser() user: any,
    @Body() dto: { approved: boolean; comments?: string },
  ) {
    return this.svc.approveOffer(offerId, user.id, dto)
  }

  @Get('candidate/:token')
  @Public()
  @ApiOperation({ summary: 'Get offer by candidate token (no auth)' })
  getOfferByToken(@Param('token') token: string) {
    return this.svc.getOfferByToken(token)
  }

  @Post('candidate/:token/respond')
  @Public()
  @ApiOperation({ summary: 'Accept or reject offer' })
  respondToOffer(
    @Param('token') token: string,
    @Body() dto: { accept: boolean; reason?: string },
  ) {
    return this.svc.respondToOffer(token, dto)
  }

  @Get('onboarding/list')
  @Roles(...OFFER_EMPLOYER_ROLES)
  @ApiOperation({ summary: 'List all onboarding records for company' })
  listOnboardings(@CurrentUser() user: any) {
    return this.svc.listOnboardings(this.getCompanyId(user), user.id)
  }

  @Get('onboarding/my')
  @Roles(UserRole.CANDIDATE, UserRole.STUDENT)
  @ApiOperation({ summary: 'List onboarding records for current candidate' })
  listMyOnboardings(@CurrentUser() user: any) {
    return this.svc.listCandidateOnboardings(user.id)
  }

  @Get('onboarding/:id')
  @Roles(...OFFER_EMPLOYER_ROLES)
  getOnboarding(@Param('id') id: string, @CurrentUser() user: any) {
    return this.svc.getOnboarding(id, this.getCompanyId(user), user.id)
  }

  @Get('onboarding/my/:id')
  @Roles(UserRole.CANDIDATE, UserRole.STUDENT)
  @ApiOperation({ summary: 'Get onboarding detail for current candidate' })
  getMyOnboarding(@Param('id') id: string, @CurrentUser() user: any) {
    return this.svc.getCandidateOnboarding(id, user.id)
  }

  @Post('onboarding/:id/send')
  @Roles(...OFFER_EMPLOYER_ROLES)
  @ApiOperation({ summary: 'Send onboarding details to candidate' })
  sendOnboardingToCandidate(@Param('id') id: string, @CurrentUser() user: any) {
    return this.svc.sendOnboardingToCandidate(id, this.getCompanyId(user), user.id)
  }

  @Patch('onboarding/tasks/:taskId')
  @Roles(...OFFER_EMPLOYER_ROLES)
  updateTask(
    @Param('taskId') taskId: string,
    @CurrentUser() user: any,
    @Body() dto: { status: string; notes?: string },
  ) {
    return this.svc.updateOnboardingTask(taskId, this.getCompanyId(user), user.id, dto)
  }

  @Post('onboarding/:id/bgv')
  @Roles(...OFFER_EMPLOYER_ROLES)
  initiateBGV(@Param('id') id: string, @CurrentUser() user: any, @Body() dto: any) {
    return this.svc.initiateBGV(id, this.getCompanyId(user), user.id, dto)
  }

  @Post('onboarding/:id/probation')
  @Roles(...OFFER_EMPLOYER_ROLES)
  createProbation(@Param('id') id: string, @CurrentUser() user: any, @Body() dto: any) {
    return this.svc.createProbation(id, this.getCompanyId(user), user.id, dto)
  }

  @Get('compensation')
  @Roles(...OFFER_EMPLOYER_ROLES)
  listCompensation(@CurrentUser() user: any, @Query('companyId') companyId?: string) {
    const cId = companyId ?? this.getCompanyId(user)
    return this.svc.listCompensationStructures(cId, user.id)
  }

  @Post('compensation')
  @Roles(...OFFER_EMPLOYER_ROLES)
  createCompensation(@CurrentUser() user: any, @Query('companyId') companyId: string | undefined, @Body() dto: any) {
    const cId = companyId ?? this.getCompanyId(user)
    return this.svc.createCompensationStructure(cId, user.id, dto)
  }

  @Put('compensation/:id')
  @Roles(...OFFER_EMPLOYER_ROLES)
  updateCompensation(@Param('id') id: string, @CurrentUser() user: any, @Query('companyId') companyId: string | undefined, @Body() dto: any) {
    const cId = companyId ?? this.getCompanyId(user)
    return this.svc.updateCompensationStructure(id, cId, dto, user.id)
  }

  @Delete('compensation/:id')
  @Roles(...OFFER_EMPLOYER_ROLES)
  deleteCompensation(@Param('id') id: string, @CurrentUser() user: any, @Query('companyId') companyId?: string) {
    const cId = companyId ?? this.getCompanyId(user)
    return this.svc.deleteCompensationStructure(id, cId, user.id)
  }

  @Get('probation')
  @Roles(...OFFER_EMPLOYER_ROLES)
  listProbations(@CurrentUser() user: any) {
    return this.svc.listProbations(this.getCompanyId(user), user.id)
  }

  @Patch('probation/:id')
  @Roles(...OFFER_EMPLOYER_ROLES)
  updateProbation(@Param('id') id: string, @CurrentUser() user: any, @Body() dto: any) {
    return this.svc.updateProbation(id, this.getCompanyId(user), user.id, dto)
  }

  @Get(':id')
  @Roles(...OFFER_EMPLOYER_ROLES)
  getOffer(@Param('id') id: string, @CurrentUser() user: any) {
    return this.svc.getOffer(id, this.getCompanyId(user), user.id)
  }

  @Put(':id')
  @Roles(...OFFER_EMPLOYER_ROLES)
  @ApiOperation({ summary: 'Update offer letter content' })
  updateOffer(@Param('id') id: string, @CurrentUser() user: any, @Body() dto: any) {
    return this.svc.updateOfferContent(id, this.getCompanyId(user), user.id, dto)
  }

  @Post(':id/submit')
  @Roles(...OFFER_EMPLOYER_ROLES)
  @ApiOperation({ summary: 'Submit offer for approval' })
  submitForApproval(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body('approvers') approvers: Array<{ approverId: string; role: string }>,
  ) {
    return this.svc.submitForApproval(id, this.getCompanyId(user), user.id, approvers)
  }

  @Post(':id/send')
  @Roles(...OFFER_EMPLOYER_ROLES)
  @ApiOperation({ summary: 'Send offer to candidate' })
  sendOffer(@Param('id') id: string, @CurrentUser() user: any) {
    return this.svc.sendOffer(id, this.getCompanyId(user), user.id)
  }
}
