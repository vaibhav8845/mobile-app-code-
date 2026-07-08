import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { UserRole } from '@prisma/client'
import { PrismaService } from '@/database/prisma.service'
import { EmailService } from '@/common/services/email.service'
import { NotificationsService } from '@/modules/notifications/notifications.service'
import { randomBytes, createHash } from 'crypto'

const OFFER_APPROVER_ROLES: UserRole[] = [UserRole.EMPLOYER, UserRole.EMPLOYER_ADMIN, UserRole.RECRUITER]

function isOfferApproverRole(role?: UserRole | string | null) {
  return OFFER_APPROVER_ROLES.includes(String(role ?? '').toUpperCase() as UserRole)
}

function generateRef(): string {
  const ts = Date.now().toString(36).toUpperCase()
  const rnd = randomBytes(3).toString('hex').toUpperCase()
  return `OFR-${ts}-${rnd}`
}

function generateToken(): string {
  return randomBytes(32).toString('hex')
}

const DEFAULT_TEMPLATE_CONTENT = {
  blocks: [
    {
      id: 'header',
      type: 'header',
      label: 'Company Header',
      visible: true,
      content: { showLogo: true, showCompanyName: true, showTagline: false },
    },
    {
      id: 'meta',
      type: 'meta',
      label: 'Date & Reference',
      visible: true,
      content: { showDate: true, showRef: true },
    },
    {
      id: 'greeting',
      type: 'text',
      label: 'Greeting',
      visible: true,
      content: 'Dear {{candidate_name}},\n\nWe are pleased to extend this offer of employment for the position of <strong>{{designation}}</strong> at <strong>{{company_name}}</strong>.',
    },
    {
      id: 'offer-table',
      type: 'details_table',
      label: 'Offer Details',
      visible: true,
      rows: [
        { label: 'Designation', value: '{{designation}}' },
        { label: 'Department', value: '{{department}}' },
        { label: 'Location', value: '{{location}}' },
        { label: 'Work Mode', value: '{{work_mode}}' },
        { label: 'Annual CTC', value: '{{ctc}}' },
        { label: 'Date of Joining', value: '{{joining_date}}' },
        { label: 'Reporting To', value: '{{reporting_to}}' },
      ],
    },
    {
      id: 'probation-clause',
      type: 'clause',
      label: 'Probation Period',
      visible: true,
      condition: { field: 'probation_days', operator: 'gt', value: '0' },
      title: 'Probation Period',
      content: 'You will be on probation for a period of {{probation_days}} days from your date of joining. During this period, your performance will be evaluated.',
    },
    {
      id: 'remote-clause',
      type: 'clause',
      label: 'Remote Work Clause',
      visible: false,
      condition: { field: 'work_mode', operator: 'eq', value: 'REMOTE' },
      title: 'Remote Work Policy',
      content: 'This is a fully remote position. You will be expected to maintain a dedicated workspace and be available during core business hours (10 AM – 6 PM IST).',
    },
    {
      id: 'next-steps',
      type: 'text',
      label: 'Next Steps',
      visible: true,
      content: 'Kindly confirm your acceptance of this offer by <strong>{{valid_until}}</strong>. Post acceptance, our HR team will reach out with onboarding details.',
    },
    {
      id: 'signature',
      type: 'signature',
      label: 'Signature',
      visible: true,
      content: { signerName: '{{hr_name}}', signerTitle: '{{hr_title}}', showDate: true },
    },
    {
      id: 'footer',
      type: 'footer',
      label: 'Footer',
      visible: true,
      content: { text: 'This is a confidential document. {{company_name}} | {{company_address}}' },
    },
  ],
  styles: {
    primaryColor: '#1e3a5f',
    accentColor: '#c41e3a',
    fontFamily: 'Inter',
    fontSize: 14,
    headerBg: '#1e3a5f',
    headerTextColor: '#ffffff',
    bodyBg: '#ffffff',
    bodyTextColor: '#1a1a2e',
    borderColor: '#e5e7eb',
    tableBg: '#f9fafb',
  },
}

@Injectable()
export class OffersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly emailService: EmailService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async resolveCompanyId(companyId: string | null | undefined, userId?: string) {
    if (companyId) return companyId

    if (!userId) {
      throw new BadRequestException('No company profile found. Please complete your employer profile first.')
    }

    const [employer, recruiter] = await Promise.all([
      this.prisma.employerProfile.findUnique({
        where: { userId },
        select: { companyId: true },
      }),
      this.prisma.recruiterProfile.findUnique({
        where: { userId },
        select: { companyId: true },
      }),
    ])

    const resolvedCompanyId = employer?.companyId ?? recruiter?.companyId ?? undefined
    if (!resolvedCompanyId) {
      throw new BadRequestException('No company profile found. Please complete your employer profile first.')
    }

    return resolvedCompanyId
  }

  // ── TEMPLATES ──────────────────────────────────────────────────

  async listTemplates(companyId: string | null | undefined, userId?: string) {
    const resolvedCompanyId = await this.resolveCompanyId(companyId, userId)
    return this.prisma.offerTemplate.findMany({
      where: { companyId: resolvedCompanyId },
      orderBy: { updatedAt: 'desc' },
      include: {
        createdBy: { select: { id: true, firstName: true, lastName: true } },
        _count: { select: { offerLetters: true } },
      },
    })
  }

  async getTemplate(id: string, companyId: string | null | undefined, userId?: string) {
    const resolvedCompanyId = await this.resolveCompanyId(companyId, userId)
    const t = await this.prisma.offerTemplate.findFirst({
      where: { id, companyId: resolvedCompanyId },
      include: {
        versions: { orderBy: { version: 'desc' }, take: 10 },
        createdBy: { select: { id: true, firstName: true, lastName: true } },
      },
    })
    if (!t) throw new NotFoundException('Template not found')
    return t
  }

  async createTemplate(companyId: string | null | undefined, createdById: string, dto: any) {
    const resolvedCompanyId = await this.resolveCompanyId(companyId, createdById)
    const content = dto.content ?? DEFAULT_TEMPLATE_CONTENT
    const template = await this.prisma.offerTemplate.create({
      data: {
        companyId: resolvedCompanyId,
        createdById,
        name: dto.name,
        category: dto.category ?? 'STANDARD',
        description: dto.description,
        content,
        styles: content.styles ?? DEFAULT_TEMPLATE_CONTENT.styles,
        placeholders: this.extractPlaceholders(content),
      },
    })
    await this.snapshotTemplate(template.id, content, content.styles, 1, createdById, 'Initial version')
    return template
  }

  async updateTemplate(id: string, companyId: string | null | undefined, userId: string, dto: any) {
    const existing = await this.getTemplate(id, companyId, userId)
    const newVersion = existing.currentVersion + 1
    const content = dto.content ?? existing.content
    const styles = dto.styles ?? existing.styles

    await this.snapshotTemplate(id, content, styles, newVersion, userId, dto.changeSummary ?? 'Updated')

    return this.prisma.offerTemplate.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        category: dto.category ?? existing.category,
        description: dto.description ?? existing.description,
        content,
        styles,
        isActive: dto.isActive ?? existing.isActive,
        isDefault: dto.isDefault ?? existing.isDefault,
        currentVersion: newVersion,
        placeholders: this.extractPlaceholders(content),
      },
    })
  }

  async cloneTemplate(id: string, companyId: string | null | undefined, userId: string) {
    const resolvedCompanyId = await this.resolveCompanyId(companyId, userId)
    const src = await this.getTemplate(id, resolvedCompanyId, userId)
    return this.createTemplate(resolvedCompanyId, userId, {
      name: `${src.name} (Copy)`,
      category: src.category,
      description: src.description,
      content: src.content,
    })
  }

  async deleteTemplate(id: string, companyId: string | null | undefined, userId?: string) {
    const t = await this.getTemplate(id, companyId, userId)
    const inUse = await this.prisma.offerLetter.count({ where: { templateId: id } })
    if (inUse > 0) throw new BadRequestException('Template is in use by offer letters')
    return this.prisma.offerTemplate.delete({ where: { id: t.id } })
  }

  private async snapshotTemplate(templateId: string, content: any, styles: any, version: number, userId: string, summary: string) {
    return this.prisma.offerTemplateVersion.upsert({
      where: { templateId_version: { templateId, version } },
      create: { templateId, version, content, styles, changeSummary: summary, createdById: userId },
      update: { content, styles, changeSummary: summary },
    })
  }

  // ── OFFER LETTERS ────────────────────────────────────────────

  async listOffers(companyId: string | null | undefined, filters: { status?: string; search?: string }, userId?: string) {
    const resolvedCompanyId = await this.resolveCompanyId(companyId, userId)
    const where: any = { companyId: resolvedCompanyId }
    if (filters.status && filters.status !== 'ALL') where.status = filters.status

    const offers = await this.prisma.offerLetter.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        application: {
          include: {
            candidate: {
              select: {
                firstName: true,
                lastName: true,
                avatarUrl: true,
                user: { select: { email: true } },
              },
            },
            opportunity: { select: { title: true } },
          },
        },
        createdBy: { select: { id: true, firstName: true, lastName: true } },
        approvals: { select: { status: true, stepOrder: true } },
      },
    })

    if (filters.search) {
      const q = filters.search.toLowerCase()
      return offers.filter((o) => {
        const name = `${o.application.candidate.firstName ?? ''} ${o.application.candidate.lastName ?? ''}`.toLowerCase()
        return name.includes(q) || (o.designation ?? '').toLowerCase().includes(q) || o.referenceNumber.toLowerCase().includes(q)
      })
    }
    return offers
  }

  async getOffer(id: string, companyId: string | null | undefined, userId?: string) {
    const resolvedCompanyId = await this.resolveCompanyId(companyId, userId)
    const offer = await this.prisma.offerLetter.findFirst({
      where: { id, companyId: resolvedCompanyId },
      include: {
        application: {
          include: {
            candidate: {
              include: {
                user: { select: { id: true, email: true, phone: true } },
                education: { take: 1, orderBy: { startDate: 'desc' } },
              },
            },
            opportunity: {
              select: {
                id: true,
                title: true,
                type: true,
                workMode: true,
                company: { select: { name: true } },
              },
            },
          },
        },
        template: true,
        createdBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        approvals: {
          include: { approver: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
          orderBy: { stepOrder: 'asc' },
        },
        statusHistory: {
          include: { actor: { select: { id: true, firstName: true, lastName: true } } },
          orderBy: { createdAt: 'desc' },
        },
        onboarding: {
          include: {
            tasks: { orderBy: { sortOrder: 'asc' } },
            documents: true,
          },
        },
      },
    })
    if (!offer) throw new NotFoundException('Offer letter not found')
    return offer
  }

  async createOffer(companyId: string | null | undefined, userId: string, dto: any) {
    const resolvedCompanyId = await this.resolveCompanyId(companyId, userId)
    const application = await this.prisma.application.findFirst({
      where: { id: dto.applicationId },
      include: {
        candidate: { include: { user: { select: { email: true } } } },
        opportunity: { include: { company: { select: { name: true, logoUrl: true } } } },
      },
    })
    if (!application) throw new NotFoundException('Application not found')

    let template: any = null
    if (dto.templateId) {
      template = await this.prisma.offerTemplate.findFirst({ where: { id: dto.templateId, companyId: resolvedCompanyId } })
    }

    const content = template?.content ?? DEFAULT_TEMPLATE_CONTENT
    const fieldValues = this.buildFieldValues(dto, application)

    return this.prisma.offerLetter.create({
      data: {
        applicationId: dto.applicationId,
        candidateId: application.candidateId,
        companyId: resolvedCompanyId,
        opportunityId: application.opportunityId,
        templateId: dto.templateId ?? null,
        referenceNumber: generateRef(),
        content,
        fieldValues,
        styles: template?.styles ?? DEFAULT_TEMPLATE_CONTENT.styles,
        ctc: dto.ctc,
        salaryBreakup: dto.salaryBreakup,
        joiningDate: dto.joiningDate ? new Date(dto.joiningDate) : null,
        validUntil: dto.validUntil ? new Date(dto.validUntil) : null,
        probationDays: dto.probationDays ?? 90,
        workMode: dto.workMode ?? application.opportunity.workMode,
        designation: dto.designation ?? application.opportunity.title,
        department: dto.department,
        location: dto.location,
        reportingTo: dto.reportingTo,
        noticePeriodDays: dto.noticePeriodDays ?? 30,
        nextSteps: dto.nextSteps,
        status: 'DRAFT',
        createdById: userId,
        expiresAt: dto.validUntil ? new Date(dto.validUntil) : null,
        approvalConfig: dto.approvalConfig ?? null,
      },
    })
  }

  async deleteOffer(id: string, companyId: string | null | undefined, userId: string) {
    const offer = await this.getOffer(id, companyId, userId)

    if (!['DRAFT', 'PENDING_REVIEW'].includes(offer.status)) {
      throw new BadRequestException('Only draft or pending review offers can be deleted')
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.offerApproval.deleteMany({ where: { offerId: id } })
      await tx.offerStatusHistory.deleteMany({ where: { offerId: id } })
      await tx.offerLetter.delete({ where: { id } })
    })

    return { message: 'Offer deleted successfully' }
  }

  async updateOfferContent(id: string, companyId: string | null | undefined, userId: string, dto: any) {
    const offer = await this.getOffer(id, companyId, userId)
    if (!['DRAFT', 'PENDING_REVIEW'].includes(offer.status)) {
      throw new BadRequestException('Cannot edit offer in current status')
    }

    const fieldValues = { ...(offer.fieldValues as any), ...(dto.fieldValues ?? {}) }

    await this.prisma.offerLetter.update({
      where: { id },
      data: {
        content: dto.content ?? offer.content,
        styles: dto.styles ?? offer.styles,
        fieldValues,
        ctc: dto.ctc ?? offer.ctc,
        salaryBreakup: dto.salaryBreakup ?? offer.salaryBreakup,
        joiningDate: dto.joiningDate ? new Date(dto.joiningDate) : offer.joiningDate,
        validUntil: dto.validUntil ? new Date(dto.validUntil) : offer.validUntil,
        probationDays: dto.probationDays ?? offer.probationDays,
        workMode: dto.workMode ?? offer.workMode,
        designation: dto.designation ?? offer.designation,
        department: dto.department ?? offer.department,
        location: dto.location ?? offer.location,
        reportingTo: dto.reportingTo ?? offer.reportingTo,
        noticePeriodDays: dto.noticePeriodDays ?? offer.noticePeriodDays,
        nextSteps: dto.nextSteps ?? offer.nextSteps,
        currentVersion: offer.currentVersion + 1,
      },
    })

    return this.getOffer(id, companyId, userId)
  }

  async submitForApproval(
    id: string,
    companyId: string | null | undefined,
    userId: string,
    approvers: Array<{ approverId: string; role: string }>,
  ) {
    const offer = await this.getOffer(id, companyId, userId)
    if (offer.status !== 'DRAFT') throw new BadRequestException('Offer must be in DRAFT status')
    const resolvedApprovers = await this.resolveApproversForOffer(offer.companyId, userId, approvers)

    await this.prisma.$transaction(async (tx) => {
      await tx.offerApproval.deleteMany({ where: { offerId: id } })
      if (resolvedApprovers.length) {
        await tx.offerApproval.createMany({
          data: resolvedApprovers.map((a, i) => ({
            offerId: id,
            approverId: a.approverId,
            role: a.role,
            stepOrder: i + 1,
          })),
        })
      }
      await tx.offerLetter.update({ where: { id }, data: { status: 'PENDING_REVIEW' } })
      await tx.offerStatusHistory.create({
        data: { offerId: id, fromStatus: 'DRAFT', toStatus: 'PENDING_REVIEW', actorId: userId },
      })
    })

    return this.getOffer(id, companyId, userId)
  }

  async approveOffer(id: string, approverId: string, dto: { approved: boolean; comments?: string }) {
    let approval = await this.prisma.offerApproval.findFirst({
      where: { offerId: id, approverId, status: 'PENDING' },
      include: { offer: true },
    })

    if (!approval) {
      const [employerProfile, recruiterProfile] = await Promise.all([
        this.prisma.employerProfile.findFirst({
          where: { userId: approverId },
          select: { companyId: true },
        }),
        this.prisma.recruiterProfile.findFirst({
          where: { userId: approverId },
          select: { companyId: true },
        }),
      ])

      const companyId = employerProfile?.companyId ?? recruiterProfile?.companyId
      if (!companyId) throw new NotFoundException('Approval request not found')

      const offer = await this.prisma.offerLetter.findFirst({
        where: { id, companyId, status: 'PENDING_REVIEW' },
        select: { id: true, companyId: true, status: true },
      })
      if (!offer) throw new NotFoundException('Approval request not found')

      const now = new Date()
      const fallbackStatus = dto.approved ? 'APPROVED' : 'REJECTED'
      const decision = await this.prisma.$transaction(async (tx) => {
        await tx.offerApproval.updateMany({
          where: { offerId: id, status: 'PENDING' },
          data: { status: fallbackStatus, comments: dto.comments, decidedAt: now },
        })

        const nextOfferStatus = dto.approved ? 'APPROVED' : 'DRAFT'
        await tx.offerLetter.update({
          where: { id },
          data: { status: nextOfferStatus },
        })
        await tx.offerStatusHistory.create({
          data: {
            offerId: id,
            fromStatus: offer.status,
            toStatus: nextOfferStatus,
            actorId: approverId,
            note: dto.comments,
          },
        })

        return { offerStatus: nextOfferStatus, companyId: offer.companyId }
      })

      if (decision.offerStatus === 'APPROVED') {
        await this.sendOffer(id, decision.companyId, approverId)
      }

      return this.prisma.offerLetter.findUnique({ where: { id } })
    }

    const newStatus = dto.approved ? 'APPROVED' : 'REJECTED'
    const decision = await this.prisma.$transaction(async (tx) => {
      await tx.offerApproval.update({
        where: { id: approval.id },
        data: { status: newStatus, comments: dto.comments, decidedAt: new Date() },
      })

      const allApprovals = await tx.offerApproval.findMany({ where: { offerId: id } })
      const allApproved = allApprovals.every((a) => a.id === approval.id ? dto.approved : a.status === 'APPROVED')
      const anyRejected = !dto.approved

      const offerStatus = anyRejected ? 'DRAFT' : allApproved ? 'APPROVED' : 'PENDING_REVIEW'
      if (offerStatus !== approval.offer.status) {
        await tx.offerLetter.update({ where: { id }, data: { status: offerStatus } })
        await tx.offerStatusHistory.create({
          data: { offerId: id, fromStatus: approval.offer.status, toStatus: offerStatus, actorId: approverId, note: dto.comments },
        })
      }
      return { offerStatus, companyId: approval.offer.companyId }
    })

    if (decision.offerStatus === 'APPROVED') {
      await this.sendOffer(id, decision.companyId, approverId)
    }

    return this.prisma.offerLetter.findUnique({ where: { id } })
  }

  async sendOffer(id: string, companyId: string | null | undefined, userId: string) {
    const offer = await this.getOffer(id, companyId, userId)
    if (!['APPROVED', 'DRAFT'].includes(offer.status)) {
      throw new BadRequestException('Offer must be approved or draft to send')
    }

    const token = generateToken()
    const tokenExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

    await this.prisma.$transaction(async (tx) => {
      await tx.offerLetter.update({
        where: { id },
        data: { status: 'SENT', sentAt: new Date(), candidateToken: token, tokenExpiresAt, expiresAt: offer.validUntil },
      })
      await tx.offerStatusHistory.create({
        data: { offerId: id, fromStatus: offer.status, toStatus: 'SENT', actorId: userId },
      })
      // Update application status
      await tx.application.update({
        where: { id: offer.applicationId },
        data: { status: 'OFFER_EXTENDED' as any },
      })
    })

    await this.notifyCandidateOfferSent(offer, token)

    return { token, message: 'Offer sent successfully' }
  }

  private async resolveApproversForOffer(
    companyId: string,
    requesterId: string,
    approvers: Array<{ approverId: string; role: string }> = [],
  ) {
    const requestedApprovers = approvers.filter((item) => item?.approverId)
    if (requestedApprovers.length > 0) {
      const memberRecords = await this.prisma.employerProfile.findMany({
        where: {
          companyId,
          userId: { in: requestedApprovers.map((item) => item.approverId) },
        },
        include: {
          user: { select: { id: true, role: true } },
        },
      })

      if (memberRecords.length !== new Set(requestedApprovers.map((item) => item.approverId)).size) {
        throw new BadRequestException('One or more approvers do not belong to your company')
      }

      if (memberRecords.some((item) => !isOfferApproverRole(item.user?.role))) {
        throw new BadRequestException('Only employer or recruiter team members can approve offers')
      }

      const byUserId = new Map(memberRecords.map((item) => [item.user.id, item]))
      return requestedApprovers
        .filter((item, index, list) => list.findIndex((entry) => entry.approverId === item.approverId) === index)
        .map((item) => {
          const member = byUserId.get(item.approverId)!
          return {
            approverId: item.approverId,
            role: item.role?.trim() || (member.isAdmin ? 'Admin Approver' : member.user.role || 'Approver'),
          }
        })
    }

    const fallbackMembers = await this.prisma.employerProfile.findMany({
      where: {
        companyId,
        userId: { not: requesterId },
        user: { role: { in: OFFER_APPROVER_ROLES } },
      },
      include: {
        user: { select: { id: true, role: true } },
      },
      orderBy: [{ isAdmin: 'desc' }, { createdAt: 'asc' }],
    })

    const selectedFallbacks = fallbackMembers.length
      ? fallbackMembers
      : await this.prisma.employerProfile.findMany({
          where: {
            companyId,
            userId: requesterId,
            user: { role: { in: OFFER_APPROVER_ROLES } },
          },
          include: {
            user: { select: { id: true, role: true } },
          },
          take: 1,
        })

    if (!selectedFallbacks.length) {
      throw new BadRequestException('No company approvers found for this offer')
    }

    return selectedFallbacks.map((item) => ({
      approverId: item.user.id,
      role: item.isAdmin ? 'Admin Approver' : item.user.role || 'Approver',
    }))
  }

  private async notifyCandidateOfferSent(offer: any, token: string) {
    const candidateUser = offer.application?.candidate?.user
    if (!candidateUser?.email && !candidateUser?.id) return

    const frontendUrl = this.configService.get<string>('FRONTEND_URL', 'https://internship.interviewaxis.com')
    const offerUrl = `${frontendUrl.replace(/\/$/, '')}/offer/${token}`
    const candidateName =
      `${offer.application?.candidate?.firstName ?? ''} ${offer.application?.candidate?.lastName ?? ''}`.trim() || 'there'
    const companyName =
      (offer.fieldValues as any)?.company_name ??
      offer.application?.opportunity?.company?.name ??
      'Interview Axis'
    const designation = offer.designation ?? offer.application?.opportunity?.title ?? 'your role'
    const validUntil = offer.validUntil
      ? new Date(offer.validUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
      : null

    const tasks: Promise<unknown>[] = []

    if (candidateUser.email) {
      tasks.push(
        this.emailService.sendOfferLetterEmail(
          candidateUser.email,
          candidateName,
          companyName,
          designation,
          offerUrl,
          validUntil,
        ),
      )
    }

    if (candidateUser.id) {
      tasks.push(
        this.notificationsService.create({
          userId: candidateUser.id,
          title: 'Offer Letter Received',
          message: `${companyName}: your offer letter for ${designation} is ready to review.`,
          type: 'OFFER_RECEIVED',
          link: '/candidate/applications',
          metadata: {
            offerId: offer.id,
            referenceNumber: offer.referenceNumber,
            offerUrl,
          },
        }),
      )
    }

    if (tasks.length > 0) {
      await Promise.allSettled(tasks)
    }
  }

  // ── CANDIDATE ACTIONS ────────────────────────────────────────

  async getOfferByToken(token: string) {
    const offer = await this.prisma.offerLetter.findFirst({
      where: { candidateToken: token },
      include: {
        application: {
          include: {
            candidate: { select: { firstName: true, lastName: true, avatarUrl: true } },
            opportunity: { select: { title: true } },
          },
        },
      },
    })
    if (!offer) throw new NotFoundException('Offer not found')
    if (offer.tokenExpiresAt && offer.tokenExpiresAt < new Date()) {
      throw new ForbiddenException('This offer link has expired')
    }

    // Mark as viewed
    if (!offer.viewedAt) {
      await this.prisma.offerLetter.update({ where: { id: offer.id }, data: { viewedAt: new Date(), status: 'VIEWED' } })
      await this.prisma.offerStatusHistory.create({
        data: { offerId: offer.id, fromStatus: 'SENT', toStatus: 'VIEWED', actorId: offer.createdById },
      })
    }

    return offer
  }

  async respondToOffer(token: string, dto: { accept: boolean; reason?: string }) {
    const offer = await this.prisma.offerLetter.findFirst({ where: { candidateToken: token } })
    if (!offer) throw new NotFoundException('Offer not found')
    if (!['SENT', 'VIEWED'].includes(offer.status)) {
      throw new BadRequestException('Offer is no longer actionable')
    }

    const newStatus = dto.accept ? 'ACCEPTED' : 'REJECTED'
    await this.prisma.$transaction(async (tx) => {
      await tx.offerLetter.update({
        where: { id: offer.id },
        data: {
          status: newStatus,
          acceptedAt: dto.accept ? new Date() : null,
          rejectedAt: !dto.accept ? new Date() : null,
          rejectionReason: dto.reason,
        },
      })
      await tx.offerStatusHistory.create({
        data: { offerId: offer.id, fromStatus: offer.status, toStatus: newStatus, actorId: offer.createdById, note: dto.reason },
      })
      await tx.application.update({
        where: { id: offer.applicationId },
        data: { status: dto.accept ? ('OFFER_ACCEPTED' as any) : ('OFFER_DECLINED' as any) },
      })

      if (dto.accept) {
        await this.triggerOnboarding(tx, offer)
        await tx.offerLetter.update({
          where: { id: offer.id },
          data: { status: 'ONBOARDING' },
        })
        await tx.offerStatusHistory.create({
          data: { offerId: offer.id, fromStatus: 'ACCEPTED', toStatus: 'ONBOARDING', actorId: offer.createdById },
        })
      }
    })

    return { status: newStatus }
  }

  private async triggerOnboarding(tx: any, offer: any) {
    const application = await tx.application.findUnique({
      where: { id: offer.applicationId },
      select: {
        candidate: {
          select: {
            userId: true,
          },
        },
      },
    })

    const candidateUserId = application?.candidate?.userId
    if (!candidateUserId) {
      throw new NotFoundException('Candidate user not found for onboarding')
    }

    const record = await tx.onboardingRecord.create({
      data: {
        offerId: offer.id,
        candidateId: candidateUserId,
        companyId: offer.companyId,
        joiningDate: offer.joiningDate,
        status: 'PENDING',
      },
    })

    const defaultTasks = [
      { category: 'HR', title: 'Send welcome email', assignedTeam: 'HR', sortOrder: 1 },
      { category: 'HR', title: 'Collect KYC documents', assignedTeam: 'HR', sortOrder: 2 },
      { category: 'IT', title: 'Provision laptop & credentials', assignedTeam: 'IT', sortOrder: 3 },
      { category: 'IT', title: 'Setup email account', assignedTeam: 'IT', sortOrder: 4 },
      { category: 'PAYROLL', title: 'Add to payroll system', assignedTeam: 'PAYROLL', sortOrder: 5 },
      { category: 'ADMIN', title: 'Issue ID card & access badge', assignedTeam: 'ADMIN', sortOrder: 6 },
      { category: 'ADMIN', title: 'Assign seating & workspace', assignedTeam: 'ADMIN', sortOrder: 7 },
      { category: 'MANAGER', title: 'Schedule Day-1 orientation with manager', assignedTeam: 'MANAGER', sortOrder: 8 },
    ]

    await tx.onboardingTask.createMany({
      data: defaultTasks.map((t) => ({ ...t, onboardingId: record.id })),
    })

    const defaultDocs = [
      { type: 'ID_PROOF', label: 'Government ID (Aadhaar/Passport)', required: true },
      { type: 'ADDRESS_PROOF', label: 'Address Proof', required: true },
      { type: 'EDUCATION', label: 'Highest Education Certificate', required: true },
      { type: 'EXPERIENCE', label: 'Previous Employment Letter', required: false },
      { type: 'BANK', label: 'Bank Account Details (Cancelled Cheque)', required: true },
      { type: 'PAN', label: 'PAN Card', required: true },
      { type: 'PHOTO', label: 'Passport Size Photo', required: true },
    ]

    await tx.candidateDocument.createMany({
      data: defaultDocs.map((d) => ({ ...d, onboardingId: record.id, candidateId: candidateUserId })),
    })

    const startDate = offer.joiningDate ? new Date(offer.joiningDate) : new Date()
    const durationDays = Number(offer.probationDays ?? 90)
    const endDate = new Date(startDate)
    endDate.setDate(endDate.getDate() + durationDays)

    await tx.probationRecord.create({
      data: {
        onboardingId: record.id,
        candidateId: candidateUserId,
        startDate,
        endDate,
        durationDays,
        status: 'ACTIVE',
        checkIns: [],
      },
    })

    return record
  }

  // ── ONBOARDING ────────────────────────────────────────────────

  async listCandidateOnboardings(userId: string) {
    const records = await this.prisma.onboardingRecord.findMany({
      where: { candidateId: userId },
      include: {
        tasks: { orderBy: { sortOrder: 'asc' } },
        documents: { select: { id: true, label: true, type: true, required: true, status: true } },
        offer: { select: { id: true, referenceNumber: true, designation: true, joiningDate: true, probationDays: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    return records.filter((record) => (record.metadata as any)?.candidateVisible)
  }

  async getCandidateOnboarding(id: string, userId: string) {
    const record = await this.prisma.onboardingRecord.findFirst({
      where: { id, candidateId: userId },
      include: {
        offer: {
          select: {
            id: true,
            referenceNumber: true,
            designation: true,
            joiningDate: true,
            ctc: true,
            probationDays: true,
          },
        },
        tasks: { orderBy: { sortOrder: 'asc' } },
        documents: true,
        bgv: { include: { checks: true } },
        probation: true,
      },
    })
    if (!record || !(record.metadata as any)?.candidateVisible) {
      throw new NotFoundException('Onboarding record not found')
    }

    return record
  }

  async listOnboardings(companyId: string | null | undefined, userId?: string) {
    const resolvedCompanyId = await this.resolveCompanyId(companyId, userId)
    return this.prisma.onboardingRecord.findMany({
      where: { companyId: resolvedCompanyId },
      include: {
        candidate: {
          select: {
            firstName: true,
            lastName: true,
            avatarUrl: true,
            email: true,
          },
        },
        tasks: { orderBy: { sortOrder: 'asc' } },
        documents: { select: { id: true, label: true, type: true, required: true, status: true } },
        offer: { select: { id: true, referenceNumber: true, designation: true, joiningDate: true, probationDays: true } },
      },
      orderBy: { createdAt: 'desc' },
    })
  }

  async getOnboarding(id: string, companyId: string | null | undefined, userId?: string) {
    const resolvedCompanyId = await this.resolveCompanyId(companyId, userId)
    const record = await this.prisma.onboardingRecord.findFirst({
      where: { id, companyId: resolvedCompanyId },
      include: {
        candidate: {
          select: {
            firstName: true,
            lastName: true,
            avatarUrl: true,
            email: true,
          },
        },
        offer: {
          select: {
            id: true,
            referenceNumber: true,
            designation: true,
            joiningDate: true,
            ctc: true,
            probationDays: true,
          },
        },
        tasks: { orderBy: { sortOrder: 'asc' } },
        documents: true,
        bgv: { include: { checks: true } },
        probation: true,
      },
    })
    if (!record) throw new NotFoundException('Onboarding record not found')
    return record
  }

  async sendOnboardingToCandidate(id: string, companyId: string | null | undefined, userId: string) {
    const resolvedCompanyId = await this.resolveCompanyId(companyId, userId)
    const record = await this.prisma.onboardingRecord.findFirst({
      where: { id, companyId: resolvedCompanyId },
      include: {
        candidate: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        offer: {
          select: {
            id: true,
            referenceNumber: true,
            designation: true,
            joiningDate: true,
          },
        },
      },
    })
    if (!record) throw new NotFoundException('Onboarding record not found')

    const currentMetadata = ((record.metadata as any) ?? {}) as Record<string, any>
    const sentAt = new Date().toISOString()
    const nextMetadata = {
      ...currentMetadata,
      candidateVisible: true,
      sentToCandidateAt: sentAt,
      sentToCandidateById: userId,
    }

    await this.prisma.onboardingRecord.update({
      where: { id: record.id },
      data: { metadata: nextMetadata },
    })

    const frontendUrl = this.configService.get<string>('FRONTEND_URL', 'https://internship.interviewaxis.com')
    const onboardingUrl = `${frontendUrl.replace(/\/$/, '')}/candidate/onboarding`
    const candidateName = `${record.candidate.firstName ?? ''} ${record.candidate.lastName ?? ''}`.trim() || 'there'
    const joiningDate = record.offer.joiningDate
      ? new Date(record.offer.joiningDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
      : null

    const tasks: Promise<unknown>[] = []

    if (record.candidate.email) {
      tasks.push(
        this.emailService.sendOnboardingInviteEmail(
          record.candidate.email,
          candidateName,
          record.offer.designation ?? 'your role',
          onboardingUrl,
          joiningDate,
        ),
      )
    }

    tasks.push(
      this.notificationsService.create({
        userId: record.candidate.id,
        title: 'Onboarding Started',
        message: `Your onboarding for ${record.offer.designation ?? 'your role'} is now available. Please review the required steps and documents.`,
        type: 'SYSTEM_ALERT',
        link: '/candidate/onboarding',
        metadata: {
          onboardingId: record.id,
          offerId: record.offer.id,
          referenceNumber: record.offer.referenceNumber,
        },
      }),
    )

    await Promise.allSettled(tasks)

    return { message: 'Onboarding details sent to candidate successfully' }
  }

  async updateOnboardingTask(
    taskId: string,
    companyId: string | null | undefined,
    userId: string,
    dto: { status: string; notes?: string },
  ) {
    const resolvedCompanyId = await this.resolveCompanyId(companyId, userId)
    const existingTask = await this.prisma.onboardingTask.findFirst({
      where: { id: taskId, onboarding: { companyId: resolvedCompanyId } },
      select: { id: true, onboardingId: true },
    })
    if (!existingTask) throw new NotFoundException('Onboarding task not found')

    const task = await this.prisma.onboardingTask.update({
      where: { id: existingTask.id },
      data: {
        status: dto.status,
        notes: dto.notes,
        completedAt: dto.status === 'COMPLETED' ? new Date() : null,
        completedById: dto.status === 'COMPLETED' ? userId : null,
      },
    })

    const onboardingTasks = await this.prisma.onboardingTask.findMany({
      where: { onboardingId: existingTask.onboardingId },
      select: { status: true },
    })

    const allCompleted = onboardingTasks.length > 0 && onboardingTasks.every((item) => item.status === 'COMPLETED')
    const anyStarted = onboardingTasks.some((item) => ['IN_PROGRESS', 'COMPLETED', 'BLOCKED'].includes(item.status))

    await this.prisma.onboardingRecord.update({
      where: { id: existingTask.onboardingId },
      data: {
        status: allCompleted ? 'COMPLETED' : anyStarted ? 'IN_PROGRESS' : 'PENDING',
        completedAt: allCompleted ? new Date() : null,
      },
    })

    return task
  }

  // ── COMPENSATION ──────────────────────────────────────────────

  async listCompensationStructures(companyId: string | null | undefined, userId?: string) {
    const resolvedCompanyId = await this.resolveCompanyId(companyId, userId)
    return this.prisma.compensationStructure.findMany({
      where: { companyId: resolvedCompanyId, isActive: true },
      orderBy: { createdAt: 'desc' },
    })
  }

  async createCompensationStructure(companyId: string | null | undefined, userId: string, dto: any) {
    const resolvedCompanyId = await this.resolveCompanyId(companyId, userId)
    return this.prisma.compensationStructure.create({
      data: {
        companyId: resolvedCompanyId,
        name: dto.name,
        grade: dto.grade,
        minCtc: dto.minCtc,
        maxCtc: dto.maxCtc,
        components: dto.components ?? [],
        approvalThresholds: dto.approvalThresholds,
        isActive: true,
        createdById: userId,
      },
    })
  }

  async updateCompensationStructure(id: string, companyId: string | null | undefined, dto: any, userId?: string) {
    const resolvedCompanyId = await this.resolveCompanyId(companyId, userId)
    const existing = await this.prisma.compensationStructure.findFirst({
      where: { id, companyId: resolvedCompanyId },
    })
    if (!existing) throw new NotFoundException('Compensation structure not found')

    return this.prisma.compensationStructure.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        grade: dto.grade ?? existing.grade,
        minCtc: dto.minCtc ?? existing.minCtc,
        maxCtc: dto.maxCtc ?? existing.maxCtc,
        components: dto.components ?? existing.components,
        approvalThresholds: dto.approvalThresholds ?? existing.approvalThresholds,
        isActive: dto.isActive ?? existing.isActive,
      },
    })
  }

  // ── BGV ────────────────────────────────────────────────────────

  async deleteCompensationStructure(id: string, companyId: string | null | undefined, userId?: string) {
    const resolvedCompanyId = await this.resolveCompanyId(companyId, userId)
    const existing = await this.prisma.compensationStructure.findFirst({
      where: { id, companyId: resolvedCompanyId },
      select: { id: true },
    })
    if (!existing) throw new NotFoundException('Compensation structure not found')

    await this.prisma.compensationStructure.delete({
      where: { id: existing.id },
    })

    return { message: 'Compensation structure deleted successfully' }
  }

  async initiateBGV(onboardingId: string, companyId: string | null | undefined, userId: string, dto: any) {
    const resolvedCompanyId = await this.resolveCompanyId(companyId, userId)
    const existing = await this.prisma.backgroundVerification.findUnique({ where: { onboardingId } })
    if (existing) throw new BadRequestException('BGV already initiated')

    const onboarding = await this.prisma.onboardingRecord.findFirst({
      where: { id: onboardingId, companyId: resolvedCompanyId },
    })
    if (!onboarding) throw new NotFoundException('Onboarding record not found')

    const bgv = await this.prisma.backgroundVerification.create({
      data: {
        onboardingId,
        candidateId: onboarding.candidateId,
        companyId: onboarding.companyId,
        status: 'INITIATED',
        vendorName: dto.vendorName,
        initiatedAt: new Date(),
      },
    })

    const checkTypes = dto.checks ?? ['EDUCATION', 'EMPLOYMENT', 'CRIMINAL', 'ADDRESS', 'REFERENCE']
    await this.prisma.bGCheckItem.createMany({
      data: checkTypes.map((type: string) => ({
        verificationId: bgv.id,
        type,
        title: this.bgvCheckTitle(type),
      })),
    })

    return this.prisma.backgroundVerification.findUnique({ where: { id: bgv.id }, include: { checks: true } })
  }

  private bgvCheckTitle(type: string): string {
    const titles: Record<string, string> = {
      EDUCATION: 'Education Verification',
      EMPLOYMENT: 'Employment History Verification',
      CRIMINAL: 'Criminal Background Check',
      ADDRESS: 'Address Verification',
      REFERENCE: 'Reference Check',
      CREDIT: 'Credit Check',
    }
    return titles[type] ?? type
  }

  // ── PROBATION ─────────────────────────────────────────────────

  async createProbation(
    onboardingId: string,
    companyId: string | null | undefined,
    userId: string,
    dto: any,
  ) {
    const resolvedCompanyId = await this.resolveCompanyId(companyId, userId)
    const onboarding = await this.prisma.onboardingRecord.findFirst({
      where: { id: onboardingId, companyId: resolvedCompanyId },
    })
    if (!onboarding) throw new NotFoundException('Onboarding record not found')

    const existing = await this.prisma.probationRecord.findUnique({ where: { onboardingId } })
    if (existing) throw new BadRequestException('Probation record already exists')

    return this.prisma.probationRecord.create({
      data: {
        onboardingId,
        candidateId: onboarding.candidateId,
        managerId: dto.managerId,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        durationDays: dto.durationDays ?? 90,
        status: 'ACTIVE',
        checkIns: [],
      },
    })
  }

  async updateProbation(id: string, companyId: string | null | undefined, userId: string, dto: any) {
    const resolvedCompanyId = await this.resolveCompanyId(companyId, userId)
    const existing = await this.prisma.probationRecord.findFirst({
      where: { id, onboarding: { companyId: resolvedCompanyId } },
      select: { id: true },
    })
    if (!existing) throw new NotFoundException('Probation record not found')

    return this.prisma.probationRecord.update({
      where: { id: existing.id },
      data: {
        status: dto.status,
        finalDecision: dto.finalDecision,
        completedAt: ['PASSED', 'TERMINATED'].includes(dto.status) ? new Date() : dto.status === 'ACTIVE' ? null : undefined,
        notes: dto.notes,
        checkIns: dto.checkIns,
      },
    })
  }

  async listProbations(companyId: string | null | undefined, userId?: string) {
    const resolvedCompanyId = await this.resolveCompanyId(companyId, userId)
    return this.prisma.probationRecord.findMany({
      where: { onboarding: { companyId: resolvedCompanyId } },
      include: {
        onboarding: {
          include: {
            offer: { select: { id: true, designation: true, referenceNumber: true, joiningDate: true } },
            candidate: { select: { firstName: true, lastName: true, avatarUrl: true, email: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })
  }

  // ── HELPERS ────────────────────────────────────────────────────

  private buildFieldValues(dto: any, application: any) {
    const candidate = application.candidate
    const opp = application.opportunity
    return {
      candidate_name: `${candidate.firstName ?? ''} ${candidate.lastName ?? ''}`.trim(),
      candidate_email: candidate.user?.email ?? '',
      designation: dto.designation ?? opp.title ?? '',
      department: dto.department ?? '',
      location: dto.location ?? '',
      work_mode: dto.workMode ?? opp.workMode ?? '',
      ctc: dto.ctc ? `₹ ${Number(dto.ctc).toLocaleString('en-IN')} per annum` : '',
      joining_date: dto.joiningDate ? new Date(dto.joiningDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '',
      reporting_to: dto.reportingTo ?? '',
      notice_period: `${dto.noticePeriodDays ?? 30} days`,
      probation_days: dto.probationDays ?? 90,
      valid_until: dto.validUntil ? new Date(dto.validUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '',
      company_name: opp.company?.name ?? '',
      offer_date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
      hr_name: '',
      hr_title: 'HR Manager',
      ref_number: '',
    }
  }

  private extractPlaceholders(content: any): string[] {
    const str = JSON.stringify(content)
    const matches = str.match(/\{\{([^}]+)\}\}/g) ?? []
    return [...new Set(matches.map((m) => m.replace(/\{\{|\}\}/g, '')))]
  }
}
