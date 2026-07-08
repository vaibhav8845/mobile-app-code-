import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common'
import { PrismaService } from '@/database/prisma.service'
import { CreateApplicationDto } from './dto/create-application.dto'
import { UpdateApplicationStatusDto } from './dto/update-status.dto'
import { ScheduleInterviewDto } from './dto/schedule-interview.dto'
import { PaginationDto } from '@/common/dto/pagination.dto'
import { NotificationsService } from '../notifications/notifications.service'
import { InterviewResponseAction, RespondInterviewDto } from './dto/respond-interview.dto'
import { ReviewRescheduleAction, ReviewRescheduleDto } from './dto/review-reschedule.dto'
import { EmailService } from '@/common/services/email.service'

const APPLICATION_INCLUDE = {
  opportunity: {
    select: {
      id: true,
      title: true,
      slug: true,
      type: true,
      applicationDeadline: true,
      workMode: true,
      salaryMin: true,
      salaryMax: true,
      duration: true,
      company: {
        select: { id: true, name: true, logoUrl: true },
      },
    },
  },
  candidate: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      avatarUrl: true,
      headline: true,
      userId: true,
      user: { select: { id: true, email: true } },
      institute: {
        select: {
          id: true,
          name: true,
        },
      },
      resumes: {
        where: { isDefault: true },
        select: { id: true, title: true, pdfUrl: true, isDefault: true },
        take: 1,
      },
    },
  },
  resume: {
    select: { id: true, title: true, pdfUrl: true },
  },
  offerLetters: {
    orderBy: { createdAt: 'desc' as const },
    take: 1,
    select: {
      id: true,
      referenceNumber: true,
      status: true,
      candidateToken: true,
      validUntil: true,
      sentAt: true,
      onboarding: {
        select: {
          id: true,
          metadata: true,
        },
      },
    },
  },
  history: {
    orderBy: { createdAt: 'desc' as const },
  },
}

@Injectable()
export class ApplicationsService {
  private readonly logger = new Logger(ApplicationsService.name)
  private readonly interviewTimeZone = 'Asia/Kolkata'
  private static readonly RESCHEDULE_DEADLINE_ERROR =
    'Application deadline ke baad interview reschedule nahi kiya ja sakta.'

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly emailService: EmailService,
  ) {}

  private async hasApplicationEmailBeenSent(applicationId: string, emailKey: string) {
    const history = await this.prisma.applicationHistory.findMany({
      where: { applicationId },
      select: { metadata: true },
      orderBy: { createdAt: 'desc' },
    })

    return history.some((entry) => {
      const metadata = entry.metadata as Record<string, unknown> | null
      return metadata?.emailNotificationKey === emailKey && metadata?.emailSent === true
    })
  }

  private async markApplicationEmailSent(options: {
    applicationId: string
    changedById: string
    status: string
    emailKey: string
    action: string
  }) {
    await this.prisma.applicationHistory.create({
      data: {
        applicationId: options.applicationId,
        fromStatus: options.status as any,
        toStatus: options.status as any,
        changedById: options.changedById,
        note: `Application email sent for ${options.action}`,
        metadata: {
          systemEvent: 'APPLICATION_EMAIL_SENT',
          emailSent: true,
          emailNotificationKey: options.emailKey,
          action: options.action,
        } as any,
      },
    })
  }

  private async sendApplicationActionEmailIfNeeded(options: {
    applicationId: string
    changedById: string
    currentStatus: string
    action: 'RESUME_VIEWED' | 'UNDER_REVIEW' | 'SHORTLISTED' | 'ON_HOLD' | 'INTERVIEW_SCHEDULED' | 'REJECTED' | 'WITHDRAWN' | 'OFFER_EXTENDED'
    candidateEmail?: string | null
    candidateName?: string | null
    companyName?: string | null
    opportunityTitle: string
    actorName?: string | null
  }) {
    const emailKey = `APPLICATION_${options.action}`
    const candidateEmail = String(options.candidateEmail ?? '').trim().toLowerCase()
    if (!candidateEmail) {
      this.logger.warn(`Skipping application email ${emailKey} for ${options.applicationId}: candidate email missing`)
      return false
    }

    const alreadySent = await this.hasApplicationEmailBeenSent(options.applicationId, emailKey)
    if (alreadySent) {
      return false
    }

    try {
      await this.emailService.sendApplicationActionEmail({
        email: candidateEmail,
        recipientName: options.candidateName,
        companyName: options.companyName,
        opportunityTitle: options.opportunityTitle,
        action: options.action,
        actorName: options.actorName,
      })

      await this.markApplicationEmailSent({
        applicationId: options.applicationId,
        changedById: options.changedById,
        status: options.currentStatus,
        emailKey,
        action: options.action,
      })

      return true
    } catch (error: any) {
      this.logger.error(
        `Failed to send application email ${emailKey} for ${options.applicationId}: ${error?.message ?? 'Unknown error'}`,
      )
      return false
    }
  }

  private buildStatusFilter(status?: string) {
    const value = String(status ?? '').trim().toUpperCase()
    if (!value) return undefined

    if (value === 'SELECTED') {
      return { in: ['SHORTLISTED', 'INTERVIEW_SCHEDULED', 'INTERVIEW_COMPLETED', 'OFFER_PENDING'] }
    }

    if (value === 'SHORTLISTED') {
      return { in: ['SHORTLISTED', 'INTERVIEW_SCHEDULED', 'INTERVIEW_COMPLETED'] }
    }

    return value
  }

  private normalizeInterviewType(type: string) {
    const mapped: Record<string, string> = {
      PHONE: 'PHONE_SCREEN',
      VIDEO: 'VIDEO_CALL',
      ONSITE: 'IN_PERSON',
      GROUP: 'GROUP_DISCUSSION',
    }

    return (mapped[type] ?? type) as any
  }

  private formatRescheduleDateTime(value: string) {
    const parsed = new Date(value)
    if (Number.isNaN(parsed.getTime())) return null

    return {
      date: parsed.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: this.interviewTimeZone,
      }),
      time: parsed.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: this.interviewTimeZone,
      }),
      dateTime: parsed.toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: this.interviewTimeZone,
      }),
    }
  }

  private parseRescheduleNote(note?: string | null) {
    const raw = note?.trim()
    if (!raw) {
      return { reason: '', preferredDate: '', preferredTime: '' }
    }

    const lines = raw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)

    const reasonLine = lines.find((line) => line.startsWith('Reason:'))
    const preferredDateLine = lines.find((line) => line.startsWith('Preferred date:'))
    const preferredTimeLine = lines.find((line) => line.startsWith('Preferred time:'))
    const preferredIsoLine = lines.find((line) => line.startsWith('Preferred ISO:'))

    return {
      reason:
        reasonLine?.replace(/^Reason:\s*/, '') ||
        lines
          .filter(
            (line) =>
              !line.startsWith('Preferred date:') &&
              !line.startsWith('Preferred time:') &&
              !line.startsWith('Preferred ISO:')
          )
          .join('\n'),
      preferredDate: preferredDateLine?.replace(/^Preferred date:\s*/, '') || '',
      preferredTime: preferredTimeLine?.replace(/^Preferred time:\s*/, '') || '',
      preferredIso: preferredIsoLine?.replace(/^Preferred ISO:\s*/, '') || '',
    }
  }

  private ensureRescheduleAllowed(interview: {
    application?: {
      opportunity?: {
        applicationDeadline?: Date | string | null
      }
    }
  }, proposedSchedule?: string | null) {
    const deadlineValue = interview.application?.opportunity?.applicationDeadline
    if (!deadlineValue) return

    const deadline = new Date(deadlineValue)
    if (Number.isNaN(deadline.getTime())) return

    if (Date.now() > deadline.getTime()) {
      throw new BadRequestException(ApplicationsService.RESCHEDULE_DEADLINE_ERROR)
    }

    if (proposedSchedule) {
      const proposedDate = new Date(proposedSchedule)
      if (Number.isNaN(proposedDate.getTime())) {
        throw new BadRequestException('Invalid proposed date and time for the reschedule request')
      }

      if (proposedDate.getTime() > deadline.getTime()) {
        throw new BadRequestException('Rescheduled interview date application deadline se pehle honi chahiye.')
      }
    }
  }

  async apply(candidateUserId: string, dto: CreateApplicationDto) {
    const opportunity = await this.prisma.opportunity.findUnique({
      where: { id: dto.opportunityId },
    })
    if (!opportunity) throw new NotFoundException('Opportunity not found')
    if (opportunity.status !== 'ACTIVE') {
      throw new BadRequestException('This opportunity is no longer accepting applications')
    }

    const profile = await this.prisma.candidateProfile.findUnique({
      where: { userId: candidateUserId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        resumes: {
          where: { pdfUrl: { not: null } },
          orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
          select: { id: true, pdfUrl: true, isDefault: true },
        },
      },
    })
    if (!profile) throw new BadRequestException('Candidate profile not found')

    const primaryResume = profile.resumes.find((resume) => resume.isDefault) ?? profile.resumes[0]
    if (!primaryResume?.id) {
      throw new BadRequestException('Please upload your resume first')
    }

    let resolvedResumeId = primaryResume.id
    if (dto.resumeId) {
      const requestedResume = profile.resumes.find((resume) => resume.id === dto.resumeId)
      if (!requestedResume) {
        throw new BadRequestException('Selected resume was not found')
      }
      resolvedResumeId = requestedResume.id
    }

    const existing = await this.prisma.application.findUnique({
      where: {
        candidateId_opportunityId: {
          candidateId: profile.id,
          opportunityId: dto.opportunityId,
        },
      },
    })
    if (existing) throw new ConflictException('You have already applied to this opportunity')

    const [application] = await this.prisma.$transaction([
      this.prisma.application.create({
        data: {
          candidateId: profile.id,
          opportunityId: dto.opportunityId,
          coverLetter: dto.coverLetter,
          resumeId: resolvedResumeId,
          status: 'APPLIED',
        },
        include: APPLICATION_INCLUDE,
      }),
      this.prisma.opportunity.update({
        where: { id: dto.opportunityId },
        data: { applicationCount: { increment: 1 } },
      }),
    ])

    // Notify employer(s) about new application
    const employerProfiles = await this.prisma.employerProfile.findMany({
      where: { companyId: opportunity.companyId },
      select: { userId: true },
    })
    const candidateName = `${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim() || 'A candidate'
    await Promise.allSettled(
      employerProfiles.map((ep) =>
        this.notificationsService.create({
          userId: ep.userId,
          title: 'New Application Received',
          message: `${candidateName} applied for ${opportunity.title}`,
          type: 'APPLICATION_UPDATE',
          link: `/employer/applications`,
        })
      )
    )

    // Notify candidate that application was submitted
    await this.notificationsService.create({
      userId: candidateUserId,
      title: 'Application Submitted',
      message: `Your application for ${opportunity.title} has been submitted successfully`,
      type: 'APPLICATION_UPDATE',
      link: `/candidate/applications`,
    })

    return application
  }

  async findMyApplications(
    candidateUserId: string,
    dto: PaginationDto & { status?: string; search?: string }
  ) {
    const page = Math.max(1, Number(dto.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(dto.limit) || 20))
    const { status, search } = dto

    const where: any = { candidate: { userId: candidateUserId } }
    const statusFilter = this.buildStatusFilter(status)
    if (statusFilter) where.status = statusFilter
    if (search?.trim()) {
      where.OR = [
        { opportunity: { title: { contains: search.trim(), mode: 'insensitive' } } },
        { opportunity: { company: { name: { contains: search.trim(), mode: 'insensitive' } } } },
      ]
    }

    const [data, total] = await Promise.all([
      this.prisma.application.findMany({
        where,
        include: {
          ...APPLICATION_INCLUDE,
          interviews: { orderBy: { scheduledAt: 'desc' } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.application.count({ where }),
    ])

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async findOpportunityApplications(
    opportunityId: string,
    employerUserId: string,
    dto: PaginationDto & { status?: string; search?: string }
  ) {
    const opportunity = await this.prisma.opportunity.findUnique({
      where: { id: opportunityId },
      include: {
        company: {
          include: { employerProfiles: { where: { userId: employerUserId } } },
        },
      },
    })
    if (!opportunity) throw new NotFoundException('Opportunity not found')
    if (!opportunity.company.employerProfiles.length) {
      throw new ForbiddenException('Access denied')
    }

    const page = Math.max(1, Number(dto.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(dto.limit) || 20))
    const { status, search } = dto
    const where: any = { opportunityId }
    const statusFilter = this.buildStatusFilter(status)
    if (statusFilter) where.status = statusFilter
    if (search?.trim()) {
      where.OR = [
        { candidate: { firstName: { contains: search.trim(), mode: 'insensitive' } } },
        { candidate: { lastName: { contains: search.trim(), mode: 'insensitive' } } },
        { candidate: { user: { email: { contains: search.trim(), mode: 'insensitive' } } } },
      ]
    }

    const [data, total] = await Promise.all([
      this.prisma.application.findMany({
        where,
        include: APPLICATION_INCLUDE,
        orderBy: [{ aiScore: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.application.count({ where }),
    ])

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async findOne(id: string, userId: string) {
    const app = await this.prisma.application.findUnique({
      where: { id },
      include: {
        ...APPLICATION_INCLUDE,
        interviews: { orderBy: { scheduledAt: 'desc' } },
        history: { orderBy: { createdAt: 'asc' } },
      },
    })
    if (!app) throw new NotFoundException('Application not found')

    const isCandidate = app.candidate.userId === userId
    const isEmployer = await this.prisma.employerProfile.findFirst({
      where: {
        userId,
        company: { opportunities: { some: { id: app.opportunityId } } },
      },
    })
    if (!isCandidate && !isEmployer) throw new ForbiddenException('Access denied')

    return app
  }

  async markResumeViewed(id: string, employerUserId: string) {
    const app = await this.prisma.application.findUnique({
      where: { id },
      include: {
        candidate: {
          select: {
            userId: true,
            firstName: true,
            lastName: true,
            user: { select: { email: true } },
          },
        },
        opportunity: {
          select: {
            id: true,
            title: true,
            company: { select: { id: true, name: true } },
          },
        },
      },
    })
    if (!app) throw new NotFoundException('Application not found')

    const [member, recruiterMember, viewer] = await Promise.all([
      this.prisma.employerProfile.findFirst({
        where: {
          userId: employerUserId,
          company: { opportunities: { some: { id: app.opportunity.id } } },
        },
      }),
      this.prisma.recruiterProfile.findFirst({
        where: {
          userId: employerUserId,
          companyId: app.opportunity.company?.id ?? undefined,
        },
      }),
      this.prisma.user.findUnique({
        where: { id: employerUserId },
        select: { firstName: true, lastName: true, email: true },
      }),
    ])
    if (!member && !recruiterMember) throw new ForbiddenException('Access denied')

    const actorName =
      `${viewer?.firstName ?? ''} ${viewer?.lastName ?? ''}`.trim() ||
      String(viewer?.email ?? '').split('@')[0] ||
      null

    await this.sendApplicationActionEmailIfNeeded({
      applicationId: app.id,
      changedById: employerUserId,
      currentStatus: app.status,
      action: 'RESUME_VIEWED',
      candidateEmail: app.candidate.user?.email,
      candidateName: `${app.candidate.firstName ?? ''} ${app.candidate.lastName ?? ''}`.trim(),
      companyName: app.opportunity.company?.name,
      opportunityTitle: app.opportunity.title,
      actorName,
    })

    return { success: true }
  }

  async updateStatus(
    id: string,
    employerUserId: string,
    dto: UpdateApplicationStatusDto
  ) {
    const app = await this.prisma.application.findUnique({
      where: { id },
      include: {
        candidate: { select: { userId: true } },
        opportunity: { select: { title: true } },
      },
    })
    if (!app) throw new NotFoundException('Application not found')
    if (dto.status === 'REJECTED' && !dto.feedback?.trim()) {
      throw new BadRequestException('Please add a rejection note for the candidate')
    }

    const member = await this.prisma.employerProfile.findFirst({
      where: {
        userId: employerUserId,
        company: { opportunities: { some: { id: app.opportunityId } } },
      },
    })
    if (!member) throw new ForbiddenException('Access denied')

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.application.update({
        where: { id },
        data: { status: dto.status as any },
        include: APPLICATION_INCLUDE,
      })
      await tx.applicationHistory.create({
        data: {
          applicationId: id,
          fromStatus: app.status as any,
          toStatus: dto.status as any,
          changedById: employerUserId,
          note: (dto as any).feedback,
        },
      })
      return result
    })

    // Notify candidate about status change
    const STATUS_MESSAGES: Record<string, string> = {
      UNDER_REVIEW: 'Your application is under review',
      SHORTLISTED: 'Congratulations! You have been shortlisted',
      INTERVIEW_SCHEDULED: 'An interview has been scheduled for your application',
      OFFER_EXTENDED: 'You have received a job offer!',
      REJECTED: 'Your application was not selected at this time',
    }
    const candidateUserId = updated.candidate.userId
    const message = STATUS_MESSAGES[dto.status] ?? `Your application status changed to ${dto.status}`
    const feedbackSuffix = dto.feedback?.trim() ? ` Note: ${dto.feedback.trim()}` : ''
    await this.notificationsService.create({
      userId: candidateUserId,
      title: 'Application Update',
      message: `${updated.opportunity.title}: ${message}${feedbackSuffix}`,
      type: 'APPLICATION_UPDATE',
      link: `/candidate/applications`,
    })

    if (dto.status === 'UNDER_REVIEW' || dto.status === 'SHORTLISTED' || dto.status === 'ON_HOLD' || dto.status === 'REJECTED' || dto.status === 'OFFER_EXTENDED') {
      await this.sendApplicationActionEmailIfNeeded({
        applicationId: updated.id,
        changedById: employerUserId,
        currentStatus: updated.status,
        action: dto.status,
        candidateEmail: updated.candidate.user?.email,
        candidateName: `${updated.candidate.firstName ?? ''} ${updated.candidate.lastName ?? ''}`.trim(),
        companyName: updated.opportunity.company?.name,
        opportunityTitle: updated.opportunity.title,
      })
    }

    return updated
  }

  async withdraw(id: string, candidateUserId: string) {
    const app = await this.prisma.application.findUnique({
      where: { id },
      include: { candidate: { select: { userId: true } } },
    })
    if (!app) throw new NotFoundException('Application not found')
    if (app.candidate.userId !== candidateUserId) throw new ForbiddenException('Access denied')

    const NON_WITHDRAWABLE = ['OFFER_EXTENDED', 'OFFER_ACCEPTED', 'REJECTED', 'WITHDRAWN']
    if (NON_WITHDRAWABLE.includes(app.status)) {
      throw new BadRequestException(
        `Cannot withdraw an application in ${app.status} status`
      )
    }

    const updated = await this.prisma.application.update({
      where: { id },
      data: { status: 'WITHDRAWN' },
      include: APPLICATION_INCLUDE,
    })

    await this.sendApplicationActionEmailIfNeeded({
      applicationId: updated.id,
      changedById: candidateUserId,
      currentStatus: updated.status,
      action: 'WITHDRAWN',
      candidateEmail: updated.candidate.user?.email,
      candidateName: `${updated.candidate.firstName ?? ''} ${updated.candidate.lastName ?? ''}`.trim(),
      companyName: updated.opportunity.company?.name,
      opportunityTitle: updated.opportunity.title,
    })

    return updated
  }

  async scheduleInterview(employerUserId: string, dto: ScheduleInterviewDto) {
    const app = await this.prisma.application.findUnique({
      where: { id: dto.applicationId },
    })
    if (!app) throw new NotFoundException('Application not found')

    const member = await this.prisma.employerProfile.findFirst({
      where: {
        userId: employerUserId,
        company: { opportunities: { some: { id: app.opportunityId } } },
      },
    })
    if (!member) throw new ForbiddenException('Access denied')

    const interview = await this.prisma.$transaction(async (tx) => {
      const created = await tx.interview.create({
        data: {
          applicationId: dto.applicationId,
          scheduledAt: new Date(dto.scheduledAt),
          type: this.normalizeInterviewType(dto.type),
          location: dto.location,
          meetingUrl: (dto as any).meetingLink ?? (dto as any).meetingUrl,
          instructions: (dto as any).notes ?? (dto as any).instructions,
          round: dto.round ?? 1,
        },
      })
      await tx.applicationHistory.create({
        data: {
          applicationId: dto.applicationId,
          fromStatus: app.status as any,
          toStatus: 'INTERVIEW_SCHEDULED',
          changedById: employerUserId,
          note: (dto as any).notes ?? null,
          metadata: {
            interviewId: created.id,
            round: dto.round ?? 1,
            type: this.normalizeInterviewType(dto.type),
          } as any,
        },
      })
      return created
    })

    // Notify candidate about interview
    const appDetail = await this.prisma.application.findUnique({
      where: { id: dto.applicationId },
      include: {
        candidate: { select: { userId: true, firstName: true, lastName: true, user: { select: { email: true } } } },
        opportunity: { select: { title: true, company: { select: { name: true } } } },
      },
    })
    if (appDetail) {
      const scheduledDate = new Date(dto.scheduledAt).toLocaleString('en-IN', {
        dateStyle: 'medium', timeStyle: 'short', timeZone: this.interviewTimeZone,
      })
      const roundLabel = this.normalizeInterviewType(dto.type)
        .toLowerCase()
        .replace(/_/g, ' ')
      const noteSuffix = dto.notes?.trim() ? ` Instructions: ${dto.notes.trim()}` : ''
      await this.notificationsService.create({
        userId: appDetail.candidate.userId,
        title: 'Interview Scheduled',
        message: `Your round ${dto.round ?? 1} ${roundLabel} interview for ${appDetail.opportunity.title} is scheduled on ${scheduledDate}.${noteSuffix}`,
        type: 'INTERVIEW_SCHEDULED',
        link: `/candidate/interviews`,
      })

      await this.sendApplicationActionEmailIfNeeded({
        applicationId: appDetail.id,
        changedById: employerUserId,
        currentStatus: 'INTERVIEW_SCHEDULED',
        action: 'INTERVIEW_SCHEDULED',
        candidateEmail: appDetail.candidate.user?.email,
        candidateName: `${appDetail.candidate.firstName ?? ''} ${appDetail.candidate.lastName ?? ''}`.trim(),
        companyName: appDetail.opportunity.company?.name,
        opportunityTitle: appDetail.opportunity.title,
      })
    }

    return interview
  }

  async respondToInterview(interviewId: string, candidateUserId: string, dto: RespondInterviewDto) {
    const interview = await this.prisma.interview.findUnique({
      where: { id: interviewId },
      include: {
        application: {
          include: {
            candidate: { select: { id: true, userId: true, firstName: true, lastName: true } },
            opportunity: { select: { id: true, title: true, companyId: true, applicationDeadline: true } },
          },
        },
      },
    })
    if (!interview) throw new NotFoundException('Interview not found')
    if (interview.application.candidate.userId !== candidateUserId) {
      throw new ForbiddenException('Access denied')
    }

    const note = dto.note?.trim()
    const proposedSchedule = dto.proposedScheduledAt?.trim()
    if (dto.action === InterviewResponseAction.RESCHEDULE && !note) {
      throw new BadRequestException('Please add a note for the reschedule request')
    }
    if (dto.action === InterviewResponseAction.RESCHEDULE && !proposedSchedule) {
      throw new BadRequestException('Please add a proposed date and time for the reschedule request')
    }
    if (dto.action === InterviewResponseAction.RESCHEDULE) {
      this.ensureRescheduleAllowed(interview, proposedSchedule)
    }

    const formattedProposedSchedule =
      dto.action === InterviewResponseAction.RESCHEDULE && proposedSchedule
        ? this.formatRescheduleDateTime(proposedSchedule)
        : null
    if (dto.action === InterviewResponseAction.RESCHEDULE && !formattedProposedSchedule) {
      throw new BadRequestException('Invalid proposed date and time for the reschedule request')
    }

    const candidateNotes =
      dto.action === InterviewResponseAction.RESCHEDULE && note && formattedProposedSchedule
        ? `Reason: ${note}\nPreferred date: ${formattedProposedSchedule.date}\nPreferred time: ${formattedProposedSchedule.time}\nPreferred ISO: ${proposedSchedule}`
        : note ?? null

    const statusByAction = {
      [InterviewResponseAction.ACCEPT]: 'CONFIRMED',
      [InterviewResponseAction.DECLINE]: 'CANCELLED',
      [InterviewResponseAction.RESCHEDULE]: 'RESCHEDULED',
    } as const

    const updated = await this.prisma.interview.update({
      where: { id: interviewId },
      data: {
        status: statusByAction[dto.action] as any,
        candidateNotes,
      },
      include: {
        application: {
          include: {
            candidate: { select: { firstName: true, lastName: true, userId: true } },
            opportunity: { select: { title: true, companyId: true } },
          },
        },
      },
    })

    const employerProfiles = await this.prisma.employerProfile.findMany({
      where: { companyId: interview.application.opportunity.companyId },
      select: { userId: true },
    })
    const candidateName =
      `${interview.application.candidate.firstName ?? ''} ${interview.application.candidate.lastName ?? ''}`.trim() ||
      'Candidate'
    const actionMessageMap = {
      [InterviewResponseAction.ACCEPT]: 'accepted the interview invite',
      [InterviewResponseAction.DECLINE]: 'declined the interview invite',
      [InterviewResponseAction.RESCHEDULE]: 'requested to reschedule the interview',
    }
    const titleByAction = {
      [InterviewResponseAction.ACCEPT]: 'Interview Accepted',
      [InterviewResponseAction.DECLINE]: 'Interview Declined',
      [InterviewResponseAction.RESCHEDULE]: 'Interview Reschedule Requested',
    }
    const noteMessage = note ? ` Note: ${note}` : ''
    const proposedScheduleMessage = formattedProposedSchedule
      ? ` Proposed new slot: ${formattedProposedSchedule.dateTime}.`
      : ''

    await Promise.allSettled(
      employerProfiles.map((profile) =>
        this.notificationsService.create({
          userId: profile.userId,
          title: titleByAction[dto.action],
          message: `${candidateName} ${actionMessageMap[dto.action]} for ${interview.application.opportunity.title}.${proposedScheduleMessage}${noteMessage}`.trim(),
          type: 'INTERVIEW_SCHEDULED',
          link: `/employer/interviews`,
          metadata: {
            action: dto.action,
            interviewId,
            proposedScheduledAt: proposedSchedule ?? null,
          },
        }),
      ),
    )

    if (dto.action === InterviewResponseAction.RESCHEDULE) {
      await this.notificationsService.create({
        userId: candidateUserId,
        title: 'Reschedule Request Sent',
        message: `Your reschedule request for ${interview.application.opportunity.title} has been sent to the employer for review.`,
        type: 'INTERVIEW_SCHEDULED',
        link: `/candidate/interviews`,
        metadata: {
          action: dto.action,
          interviewId,
          proposedScheduledAt: proposedSchedule ?? null,
        },
      })
    }

    return updated
  }

  async completeInterview(interviewId: string, candidateUserId: string) {
    const interview = await this.prisma.interview.findUnique({
      where: { id: interviewId },
      include: {
        application: {
          include: {
            candidate: { select: { userId: true, firstName: true, lastName: true } },
            opportunity: { select: { title: true, companyId: true } },
          },
        },
      },
    })
    if (!interview) throw new NotFoundException('Interview not found')
    if (interview.application.candidate.userId !== candidateUserId) {
      throw new ForbiddenException('Access denied')
    }

    if (interview.status === 'COMPLETED') {
      return interview
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const completed = await tx.interview.update({
        where: { id: interviewId },
        data: { status: 'COMPLETED' },
        include: {
          application: {
            include: {
              candidate: { select: { userId: true, firstName: true, lastName: true } },
              opportunity: { select: { title: true, companyId: true } },
            },
          },
        },
      })

      await tx.applicationHistory.create({
        data: {
          applicationId: interview.applicationId,
          fromStatus: interview.application.status as any,
          toStatus: 'INTERVIEW_COMPLETED' as any,
          changedById: candidateUserId,
          metadata: {
            interviewId,
            completedAt: new Date().toISOString(),
          } as any,
        },
      })

      return completed
    })

    const employerProfiles = await this.prisma.employerProfile.findMany({
      where: { companyId: updated.application.opportunity.companyId },
      select: { userId: true },
    })
    const candidateName =
      `${updated.application.candidate.firstName ?? ''} ${updated.application.candidate.lastName ?? ''}`.trim() ||
      'Candidate'

    await Promise.allSettled(
      employerProfiles.map((profile) =>
        this.notificationsService.create({
          userId: profile.userId,
          title: 'Interview Completed',
          message: `${candidateName} completed the interview for ${updated.application.opportunity.title}.`,
          type: 'INTERVIEW_SCHEDULED',
          link: `/employer/applications`,
          metadata: { interviewId },
        }),
      ),
    )

    return updated
  }

  async reviewRescheduleRequest(interviewId: string, employerUserId: string, dto: ReviewRescheduleDto) {
    const interview = await this.prisma.interview.findUnique({
      where: { id: interviewId },
      include: {
        application: {
          include: {
            candidate: { select: { userId: true, firstName: true, lastName: true } },
            opportunity: { select: { title: true, companyId: true } },
          },
        },
      },
    })
    if (!interview) throw new NotFoundException('Interview not found')

    const member = await this.prisma.employerProfile.findFirst({
      where: {
        userId: employerUserId,
        companyId: interview.application.opportunity.companyId,
      },
    })
    if (!member) throw new ForbiddenException('Access denied')
    if (interview.status !== 'RESCHEDULED') {
      throw new BadRequestException('This interview does not have a pending reschedule request')
    }

    const reason = dto.reason?.trim()
    if (dto.action === ReviewRescheduleAction.DECLINE && !reason) {
      throw new BadRequestException('Please add a reason before declining the reschedule request')
    }

    const parsedRequest = this.parseRescheduleNote(interview.candidateNotes)
    if (dto.action === ReviewRescheduleAction.ACCEPT && !parsedRequest.preferredIso) {
      throw new BadRequestException('No proposed date and time found for this reschedule request')
    }
    const acceptedDateTime = parsedRequest.preferredIso ? new Date(parsedRequest.preferredIso) : null
    if (dto.action === ReviewRescheduleAction.ACCEPT && (!acceptedDateTime || Number.isNaN(acceptedDateTime.getTime()))) {
      throw new BadRequestException('Invalid proposed date and time for this reschedule request')
    }

    const updated = await this.prisma.interview.update({
      where: { id: interviewId },
      data:
        dto.action === ReviewRescheduleAction.ACCEPT
          ? {
              status: 'CONFIRMED',
              scheduledAt: acceptedDateTime as Date,
              candidateNotes: null,
              feedback: null,
            }
          : {
              status: 'SCHEDULED',
              feedback: `Reschedule request declined. Reason: ${reason}`,
            },
      include: {
        application: {
          include: {
            candidate: { select: { userId: true, firstName: true, lastName: true } },
            opportunity: { select: { title: true } },
          },
        },
      },
    })

    const candidateName =
      `${updated.application.candidate.firstName ?? ''} ${updated.application.candidate.lastName ?? ''}`.trim() ||
      'Candidate'
    const jobTitle = updated.application.opportunity.title

    if (dto.action === ReviewRescheduleAction.ACCEPT) {
      const acceptedLabel = acceptedDateTime!.toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: this.interviewTimeZone,
      })
      await this.notificationsService.create({
        userId: updated.application.candidate.userId,
        title: 'Reschedule Request Accepted',
        message: `Your reschedule request for ${jobTitle} was accepted and confirmed. New interview slot: ${acceptedLabel}.`,
        type: 'INTERVIEW_SCHEDULED',
        link: `/candidate/interviews`,
      })
    } else {
      await this.notificationsService.create({
        userId: updated.application.candidate.userId,
        title: 'Reschedule Request Declined',
        message: `Your reschedule request for ${jobTitle} was declined. Reason: ${reason}`,
        type: 'INTERVIEW_SCHEDULED',
        link: `/candidate/interviews`,
      })
    }

    return {
      message:
        dto.action === ReviewRescheduleAction.ACCEPT
          ? `${candidateName} reschedule request accepted`
          : `${candidateName} reschedule request declined`,
      data: updated,
    }
  }

  async findCompanyApplications(
    employerUserId: string,
    filters: { page?: number; limit?: number; status?: string; search?: string; instituteId?: string; opportunityId?: string }
  ) {
    const [employer, recruiter] = await Promise.all([
      this.prisma.employerProfile.findFirst({
        where: { userId: employerUserId },
        select: { companyId: true },
      }),
      this.prisma.recruiterProfile.findFirst({
        where: { userId: employerUserId },
        select: { companyId: true },
      }),
    ])
    const companyId = employer?.companyId ?? recruiter?.companyId
    if (!companyId) {
      const page = Math.max(1, Number(filters.page) || 1)
      const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20))
      return { data: [], meta: { total: 0, page, limit, totalPages: 0 } }
    }

    const page = Math.max(1, Number(filters.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20))
    const where: any = { opportunity: { companyId } }
    if (filters.opportunityId?.trim()) {
      where.opportunityId = filters.opportunityId.trim()
    }
    const statusFilter = this.buildStatusFilter(filters.status)
    if (statusFilter) where.status = statusFilter
    if (filters.instituteId?.trim()) {
      where.candidate = {
        ...(where.candidate ?? {}),
        instituteId: filters.instituteId.trim(),
      }
    }
    if (filters.search?.trim()) {
      where.OR = [
        { candidate: { firstName: { contains: filters.search.trim(), mode: 'insensitive' } } },
        { candidate: { lastName: { contains: filters.search.trim(), mode: 'insensitive' } } },
        { candidate: { user: { email: { contains: filters.search.trim(), mode: 'insensitive' } } } },
        { opportunity: { title: { contains: filters.search.trim(), mode: 'insensitive' } } },
      ]
    }

    const [data, total] = await Promise.all([
      this.prisma.application.findMany({
        where,
        include: {
          ...APPLICATION_INCLUDE,
          interviews: { orderBy: { scheduledAt: 'desc' } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.application.count({ where }),
    ])

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async getApplicationAnalytics(opportunityId: string, employerUserId: string) {
    const opportunity = await this.prisma.opportunity.findUnique({
      where: { id: opportunityId },
      include: {
        company: { include: { employerProfiles: { where: { userId: employerUserId } } } },
      },
    })
    if (!opportunity) throw new NotFoundException('Opportunity not found')
    if (!opportunity.company.employerProfiles.length) throw new ForbiddenException('Access denied')

    const statusCounts = await this.prisma.application.groupBy({
      by: ['status'],
      where: { opportunityId },
      _count: { status: true },
    })

    return {
      total: statusCounts.reduce((sum, s) => sum + s._count.status, 0),
      byStatus: Object.fromEntries(
        statusCounts.map((s) => [s.status, s._count.status])
      ),
    }
  }
}
