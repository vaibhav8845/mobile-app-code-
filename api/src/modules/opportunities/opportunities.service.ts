import {
  Injectable, NotFoundException, ForbiddenException, BadRequestException, Logger,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../database/prisma.service';
import { PaginationDto, createPaginationMeta } from '../../common/dto/pagination.dto';
import { CreateOpportunityDto } from './dto/create-opportunity.dto';
import { UpdateOpportunityDto } from './dto/update-opportunity.dto';
import { SearchOpportunitiesDto } from './dto/search-opportunities.dto';
import { OpportunityStatus, UserRole } from '@prisma/client';
import { EmailService } from '@/common/services/email.service';
import { ConfigService } from '@nestjs/config';
import slugify from 'slugify';

@Injectable()
export class OpportunitiesService {
  private readonly logger = new Logger(OpportunitiesService.name);
  private static readonly MIN_APPLICATION_DEADLINE_DAYS = 7;
  private static readonly EMPLOYER_ACTIVE_EDIT_WINDOW_MS = 30 * 60 * 1000;
  private static readonly DEADLINE_REMINDER_INTERVAL_MS = 24 * 60 * 60 * 1000;
  private static readonly MIN_APPLICATION_DEADLINE_ERROR =
    'The job posting date must be at least 7 days from today. Please select a valid future date.';
  private static readonly ACTIVE_EDIT_WINDOW_ERROR =
    'Active jobs can only be edited within 30 minutes of activation.';

  constructor(
    private prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService,
  ) {}

  private isAdminRole(userRole: UserRole) {
    return userRole === UserRole.SUPER_ADMIN || userRole === UserRole.ADMIN
  }

  private async syncOpportunitySkills(opportunityId: string, skills?: string[]) {
    if (!Array.isArray(skills)) return

    const normalizedSkillsMap = new Map<string, string>()
    skills
      .map((skill) => String(skill ?? '').trim())
      .filter(Boolean)
      .forEach((skillName) => {
        const slug = slugify(skillName, { lower: true, strict: true })
        if (!slug || normalizedSkillsMap.has(slug)) return
        normalizedSkillsMap.set(slug, skillName)
      })

    const normalizedSkills = Array.from(normalizedSkillsMap.entries()).map(([slug, skillName]) => ({
      slug,
      skillName,
    }))

    await this.prisma.opportunitySkill.deleteMany({ where: { opportunityId } })

    if (normalizedSkills.length === 0) return

    const skillRecords = await Promise.all(
      normalizedSkills.map(async ({ skillName, slug }) => {
        const existingSkill = await this.prisma.skill.findFirst({
          where: {
            OR: [
              { slug },
              { name: { equals: skillName, mode: 'insensitive' } },
            ],
          },
          select: { id: true, name: true, slug: true },
        })

        if (existingSkill) {
          if (existingSkill.name !== skillName || existingSkill.slug !== slug) {
            await this.prisma.skill.update({
              where: { id: existingSkill.id },
              data: {
                name: existingSkill.name || skillName,
                slug: existingSkill.slug || slug,
              },
            })
          }

          return { id: existingSkill.id }
        }

        try {
          return await this.prisma.skill.create({
            data: {
              name: skillName,
              slug,
            },
            select: { id: true },
          })
        } catch {
          const concurrentSkill = await this.prisma.skill.findFirst({
            where: {
              OR: [
                { slug },
                { name: { equals: skillName, mode: 'insensitive' } },
              ],
            },
            select: { id: true },
          })

          if (concurrentSkill) {
            return concurrentSkill
          }

          throw new BadRequestException(`Failed to save required skill: ${skillName}`)
        }
      })
    )

    await this.prisma.opportunitySkill.createMany({
      data: skillRecords.map((skill) => ({
        opportunityId,
        skillId: skill.id,
      })),
      skipDuplicates: true,
    })
  }

  private normalizeSearchText(value: string) {
    return value.toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  private normalizeDateOnlyInput(value: string) {
    return new Date(`${value}T00:00:00.000+05:30`);
  }

  private parseOptionalCompensationValue(value?: string | number | null) {
    if (value === null || value === undefined) return undefined

    const input = String(value).trim()
    if (!input) return undefined

    const normalizedInput = input
      .replace(/[₹$€,]/g, '')
      .replace(/[–—]/g, '-')
      .replace(/\s+/g, ' ')
      .trim()

    const matches = normalizedInput.match(/\d+(?:\.\d+)?/g) ?? []
    if (matches.length === 0) return undefined

    const normalizedValues = matches
      .map((item) => Number.parseFloat(item))
      .filter((item) => Number.isFinite(item))

    if (normalizedValues.length === 0) return undefined

    return normalizedValues[0]
  }

  private validateMinimumApplicationDeadline(applicationDeadline?: string | null) {
    if (!applicationDeadline) return;

    const parsedDeadline = this.normalizeDateOnlyInput(applicationDeadline);
    if (Number.isNaN(parsedDeadline.getTime())) {
      throw new BadRequestException('Invalid application deadline');
    }

    const today = new Date();
    const threshold = new Date(today);
    threshold.setHours(0, 0, 0, 0);
    threshold.setDate(threshold.getDate() + OpportunitiesService.MIN_APPLICATION_DEADLINE_DAYS);

    if (parsedDeadline.getTime() < threshold.getTime()) {
      throw new BadRequestException(OpportunitiesService.MIN_APPLICATION_DEADLINE_ERROR);
    }
  }

  private getOpportunityActivationDate(opportunity: {
    status?: OpportunityStatus | string | null;
    approvedAt?: Date | null;
    publishedAt?: Date | null;
    createdAt?: Date | null;
  }) {
    if (opportunity.status !== OpportunityStatus.ACTIVE) return null;
    return opportunity.approvedAt ?? opportunity.publishedAt ?? opportunity.createdAt ?? null;
  }

  private validateEmployerEditWindow(
    opportunity: {
      status?: OpportunityStatus | string | null;
      approvedAt?: Date | null;
      publishedAt?: Date | null;
      createdAt?: Date | null;
    },
    userRole: UserRole,
  ) {
    if (this.isAdminRole(userRole)) return;

    const activationDate = this.getOpportunityActivationDate(opportunity);
    if (!activationDate) return;

    if (Date.now() - activationDate.getTime() >= OpportunitiesService.EMPLOYER_ACTIVE_EDIT_WINDOW_MS) {
      throw new ForbiddenException(OpportunitiesService.ACTIVE_EDIT_WINDOW_ERROR);
    }
  }

  private normalizeOpportunityMetadata(metadata: unknown) {
    return ((metadata as Record<string, any> | null) ?? {}) as Record<string, any>;
  }

  private buildDeadlineTrackingMetadata(options: {
    currentMetadata?: unknown;
    status: 'ACTIVE' | 'EXPIRED';
    expiredAt?: string | null;
    reminderCount?: number;
    lastReminderSentAt?: string | null;
    lastReminderEmailTo?: string | null;
    reopenedAt?: string | null;
  }) {
    const currentMetadata = this.normalizeOpportunityMetadata(options.currentMetadata);
    const previousTracking = (currentMetadata.deadlineTracking as Record<string, any> | null) ?? {};

    return {
      ...currentMetadata,
      deadlineTracking: {
        ...previousTracking,
        status: options.status,
        isExpired: options.status === 'EXPIRED',
        expiredAt: options.status === 'EXPIRED' ? options.expiredAt ?? previousTracking.expiredAt ?? null : null,
        reminderCount: options.status === 'EXPIRED' ? options.reminderCount ?? previousTracking.reminderCount ?? 0 : 0,
        lastReminderSentAt: options.status === 'EXPIRED' ? options.lastReminderSentAt ?? previousTracking.lastReminderSentAt ?? null : null,
        lastReminderEmailTo: options.status === 'EXPIRED' ? options.lastReminderEmailTo ?? previousTracking.lastReminderEmailTo ?? null : null,
        reopenedAt: options.status === 'ACTIVE' ? options.reopenedAt ?? new Date().toISOString() : previousTracking.reopenedAt ?? null,
        updatedAt: new Date().toISOString(),
      },
    };
  }

  private shouldSendDeadlineReminder(lastReminderSentAt?: string | null) {
    if (!lastReminderSentAt) return true;

    const lastSentTime = new Date(lastReminderSentAt).getTime();
    if (Number.isNaN(lastSentTime)) return true;

    return Date.now() - lastSentTime >= OpportunitiesService.DEADLINE_REMINDER_INTERVAL_MS;
  }

  private formatDeadlineDateForEmployer(deadline?: Date | null) {
    if (!deadline) return 'the selected deadline';

    return deadline.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }

  private buildOpportunityApplyUrl(slug: string) {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL', 'https://internshipsa.interviewaxis.com').replace(/\/$/, '');
    return `${frontendUrl}/opportunities/${slug}`;
  }

  private formatOpportunityLocation(locations: unknown) {
    const normalizedLocations = Array.isArray(locations) ? locations : [];
    const labels = normalizedLocations
      .map((entry) => {
        if (typeof entry === 'string') return entry.trim();
        if (!entry || typeof entry !== 'object') return '';

        const parts = [
          typeof (entry as any).city === 'string' ? (entry as any).city.trim() : '',
          typeof (entry as any).state === 'string' ? (entry as any).state.trim() : '',
          typeof (entry as any).country === 'string' ? (entry as any).country.trim() : '',
        ].filter(Boolean);

        return parts.join(', ');
      })
      .filter(Boolean);

    if (labels.length === 0) return 'Location not specified';
    return labels.slice(0, 2).join(' | ');
  }

  async sendJobActivationAlerts(opportunityId: string) {
    const opportunity = await this.prisma.opportunity.findUnique({
      where: { id: opportunityId },
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        deletedAt: true,
        locations: true,
        company: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!opportunity || opportunity.deletedAt || opportunity.status !== OpportunityStatus.ACTIVE) {
      return { success: false, skipped: true, reason: 'Opportunity is not active' };
    }

    const applyUrl = this.buildOpportunityApplyUrl(opportunity.slug);
    const locationLabel = this.formatOpportunityLocation(opportunity.locations);

    const recipients = await this.prisma.user.findMany({
      where: {
        deletedAt: null,
        status: 'ACTIVE' as any,
        role: { in: ['CANDIDATE', 'STUDENT'] as any },
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
      },
    });

    if (recipients.length === 0) {
      return { success: true, sent: 0, skipped: 0, failed: 0 };
    }

    const existingSentNotifications = await this.prisma.notification.findMany({
      where: {
        recipientId: { in: recipients.map((recipient) => recipient.id) },
        type: 'JOB_RECOMMENDATION' as any,
        channel: 'EMAIL' as any,
        actionUrl: applyUrl,
        isSent: true,
      },
      select: {
        recipientId: true,
      },
    });

    const deliveredRecipientIds = new Set(existingSentNotifications.map((item) => item.recipientId));
    const pendingRecipients = recipients.filter((recipient) => !deliveredRecipientIds.has(recipient.id));

    if (pendingRecipients.length === 0) {
      return {
        success: true,
        sent: 0,
        skipped: recipients.length,
        failed: 0,
      };
    }

    let sentCount = 0;
    let failedCount = 0;

    for (const recipient of pendingRecipients) {
      try {
        await this.emailService.sendJobAlertEmail({
          email: recipient.email,
          recipientName: [recipient.firstName, recipient.lastName].filter(Boolean).join(' ').trim() || recipient.firstName || null,
          jobTitle: opportunity.title,
          companyName: opportunity.company?.name ?? null,
          location: locationLabel,
          applyUrl,
        });

        await this.prisma.notification.create({
          data: {
            recipientId: recipient.id,
            type: 'JOB_RECOMMENDATION' as any,
            channel: 'EMAIL' as any,
            title: `New job alert: ${opportunity.title}`,
            body: `${opportunity.company?.name ?? 'A company'} posted a new opportunity: ${opportunity.title}.`,
            data: {
              category: 'JOB_ALERT',
              opportunityId: opportunity.id,
              opportunitySlug: opportunity.slug,
              location: locationLabel,
            },
            actionUrl: applyUrl,
            isSent: true,
            sentAt: new Date(),
          },
        });

        sentCount += 1;
      } catch (error: any) {
        failedCount += 1;
        this.logger.error(`Failed to send job alert for opportunity ${opportunity.id} to ${recipient.email}: ${error?.message ?? error}`);

        await this.prisma.notification.create({
          data: {
            recipientId: recipient.id,
            type: 'JOB_RECOMMENDATION' as any,
            channel: 'EMAIL' as any,
            title: `New job alert: ${opportunity.title}`,
            body: `${opportunity.company?.name ?? 'A company'} posted a new opportunity: ${opportunity.title}.`,
            data: {
              category: 'JOB_ALERT',
              opportunityId: opportunity.id,
              opportunitySlug: opportunity.slug,
              location: locationLabel,
            },
            actionUrl: applyUrl,
            isSent: false,
            failedAt: new Date(),
            failReason: String(error?.message ?? 'Failed to send job alert email'),
          },
        });
      }
    }

    return {
      success: true,
      sent: sentCount,
      skipped: recipients.length - pendingRecipients.length,
      failed: failedCount,
    };
  }

  private async sendExpiredDeadlineReminder(opportunity: {
    id: string;
    title: string;
    slug: string;
    applicationDeadline?: Date | null;
    metadata?: unknown;
    company?: { name?: string | null } | null;
    postedBy?: {
      id: string;
      email?: string | null;
      firstName?: string | null;
      lastName?: string | null;
    } | null;
  }) {
    const email = opportunity.postedBy?.email?.trim();
    if (!email) {
      this.logger.warn(`Skipped deadline reminder for opportunity ${opportunity.id}: employer email missing`);
      return;
    }

    const metadata = this.normalizeOpportunityMetadata(opportunity.metadata);
    const tracking = (metadata.deadlineTracking as Record<string, any> | null) ?? {};
    if (!this.shouldSendDeadlineReminder(tracking.lastReminderSentAt)) return;

    const reminderCount = Number(tracking.reminderCount ?? 0) + 1;
    const sentAtIso = new Date().toISOString();

    try {
      await this.emailService.sendOpportunityDeadlineExpiredEmail({
        email,
        recipientName: [opportunity.postedBy?.firstName, opportunity.postedBy?.lastName].filter(Boolean).join(' ').trim() || opportunity.postedBy?.firstName || null,
        companyName: opportunity.company?.name ?? null,
        opportunityTitle: opportunity.title,
        deadlineDate: this.formatDeadlineDateForEmployer(opportunity.applicationDeadline ?? null),
        manageUrl: `/employer/jobs/${opportunity.slug}/edit`,
        reminderCount,
      });

      await this.prisma.opportunity.update({
        where: { id: opportunity.id },
        data: {
          metadata: this.buildDeadlineTrackingMetadata({
            currentMetadata: metadata,
            status: 'EXPIRED',
            expiredAt: tracking.expiredAt ?? new Date().toISOString(),
            reminderCount,
            lastReminderSentAt: sentAtIso,
            lastReminderEmailTo: email,
          }),
        },
      });
    } catch (error: any) {
      this.logger.error(`Failed to send deadline reminder for opportunity ${opportunity.id}: ${error?.message ?? error}`);
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async processExpiredOpportunityDeadlines() {
    const now = new Date();

    const activeExpiredJobs = await this.prisma.opportunity.findMany({
      where: {
        deletedAt: null,
        status: OpportunityStatus.ACTIVE,
        applicationDeadline: { lt: now },
      },
      select: {
        id: true,
        title: true,
        slug: true,
        applicationDeadline: true,
        metadata: true,
        postedBy: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        company: {
          select: {
            name: true,
          },
        },
      },
    });

    for (const opportunity of activeExpiredJobs) {
      const expiredAt = new Date().toISOString();

      await this.prisma.$transaction(async (tx) => {
        await tx.opportunity.update({
          where: { id: opportunity.id },
          data: {
            status: OpportunityStatus.EXPIRED,
            expiresAt: opportunity.applicationDeadline ?? now,
            metadata: this.buildDeadlineTrackingMetadata({
              currentMetadata: opportunity.metadata,
              status: 'EXPIRED',
              expiredAt,
              reminderCount: 0,
            }),
          },
        });

        if (opportunity.postedBy?.id) {
          await tx.notification.create({
            data: {
              recipientId: opportunity.postedBy.id,
              type: 'DEADLINE_REMINDER',
              channel: 'IN_APP',
              title: 'Job deadline expired',
              body: `The application deadline for "${opportunity.title}" has expired. Update the deadline to reopen the job.`,
              data: {
                category: 'OPPORTUNITY_DEADLINE',
                opportunityId: opportunity.id,
                opportunitySlug: opportunity.slug,
                expiredAt,
              },
              actionUrl: `/employer/jobs/${opportunity.slug}/edit`,
            },
          });
        }
      });

      await this.sendExpiredDeadlineReminder(opportunity);
    }

    const alreadyExpiredJobs = await this.prisma.opportunity.findMany({
      where: {
        deletedAt: null,
        status: OpportunityStatus.EXPIRED,
        applicationDeadline: { lt: now },
      },
      select: {
        id: true,
        title: true,
        slug: true,
        applicationDeadline: true,
        metadata: true,
        postedBy: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        company: {
          select: {
            name: true,
          },
        },
      },
    });

    for (const opportunity of alreadyExpiredJobs) {
      await this.sendExpiredDeadlineReminder(opportunity);
    }
  }

  async create(companyId: string | undefined, postedById: string, dto: CreateOpportunityDto) {
    // Fallback: look up companyId from employer profile if JWT didn't include it
    let resolvedCompanyId = companyId;
    if (!resolvedCompanyId) {
      const employer = await this.prisma.employerProfile.findUnique({
        where: { userId: postedById },
        select: { companyId: true },
      });
      resolvedCompanyId = employer?.companyId ?? undefined;
    }
    if (!resolvedCompanyId) {
      throw new BadRequestException('No company profile found. Please complete your employer profile first.');
    }

    const baseSlug = slugify(`${dto.title}-${Date.now()}`, { lower: true, strict: true });

    // Normalise locations: accept either locations array or location string
    const locations: any[] = dto.locations ??
      (dto.location ? [{ city: dto.location }] : []);

    // Normalise stipend: parse numeric value from either stipendAmount or stipend string
    const stipendRaw = dto.stipendAmount ?? dto.stipend;
    const stipendAmount = this.parseOptionalCompensationValue(stipendRaw);

    // Extract fields not directly on the Opportunity model
    const { skills, questions, location, stipend, locations: _loc, applicationDeadline, startDate, ...rest } = dto;

    this.validateMinimumApplicationDeadline(applicationDeadline);

    // Convert date strings to proper DateTime objects for Prisma
    const parsedDeadline = applicationDeadline ? new Date(applicationDeadline) : undefined;
    const parsedStartDate = startDate ? new Date(startDate) : undefined;

    const opportunity = await this.prisma.opportunity.create({
      data: {
        ...rest,
        stipendAmount,
        companyId: resolvedCompanyId,
        postedById,
        slug: baseSlug,
        status: OpportunityStatus.DRAFT,
        locations: locations as any,
        questionsJson: questions as any,
        ...(parsedDeadline && { applicationDeadline: parsedDeadline }),
        ...(parsedDeadline && { expiresAt: parsedDeadline }),
        ...(parsedStartDate && { startDate: parsedStartDate }),
      },
      include: {
        company: { select: { id: true, name: true, logoUrl: true, slug: true } },
        skills: { include: { skill: true } },
      },
    });

    await this.syncOpportunitySkills(opportunity.id, skills)

    return this.prisma.opportunity.findUnique({
      where: { id: opportunity.id },
      include: {
        company: { select: { id: true, name: true, logoUrl: true, slug: true } },
        skills: { include: { skill: true } },
      },
    });
  }

  async findAll(dto: SearchOpportunitiesDto) {
    const {
      page = 1, limit = 20, search, type, workMode, industryId,
      salaryMin, salaryMax, experienceMin, experienceMax,
      sortBy = 'publishedAt', sortOrder = 'desc',
    } = dto;

    const where: any = {
      status: OpportunityStatus.ACTIVE,
      deletedAt: null,
    };

    if (type) where.type = type;
    if (workMode) where.workMode = workMode;
    if (industryId) where.industryId = industryId;
    if (salaryMin) where.salaryMax = { gte: salaryMin };
    if (salaryMax) where.salaryMin = { lte: salaryMax };
    if (experienceMin !== undefined) where.experienceMax = { gte: experienceMin };
    if (experienceMax !== undefined) where.experienceMin = { lte: experienceMax };

    const include = {
      company: {
        select: { id: true, name: true, logoUrl: true, slug: true, rating: true, companySize: true },
      },
      industry: { select: { id: true, name: true } },
      skills: { include: { skill: { select: { id: true, name: true } } } },
      _count: { select: { applications: true } },
    } as const;

    if (!search) {
      const [total, items] = await Promise.all([
        this.prisma.opportunity.count({ where }),
        this.prisma.opportunity.findMany({
          where,
          skip: (page - 1) * limit,
          take: limit,
          orderBy: { [sortBy]: sortOrder },
          include,
        }),
      ]);

      return {
        data: items,
        meta: createPaginationMeta(total, page, limit),
      };
    }

    const normalizedSearch = this.normalizeSearchText(search);
    const allItems = await this.prisma.opportunity.findMany({
      where,
      orderBy: { [sortBy]: sortOrder },
      include,
    });

    const filteredItems = allItems.filter((item) => {
      const haystack = [
        item.title,
        item.description,
        item.company?.name,
        ...(item.skills ?? []).map((entry: any) => entry.skill?.name ?? ''),
      ]
        .filter(Boolean)
        .map((value) => this.normalizeSearchText(String(value)))
        .join(' ');

      return haystack.includes(normalizedSearch);
    });

    const total = filteredItems.length;
    const items = filteredItems.slice((page - 1) * limit, page * limit);

    return {
      data: items,
      meta: createPaginationMeta(total, page, limit),
    };
  }

  async findOne(slugOrId: string, userId?: string) {
    const where = slugOrId.includes('-') && !slugOrId.match(/^[0-9a-f-]{36}$/)
      ? { slug: slugOrId }
      : { id: slugOrId };

    const opportunity = await this.prisma.opportunity.findFirst({
      where: { ...where, deletedAt: null },
      include: {
        company: {
          select: {
            id: true, name: true, logoUrl: true, coverImageUrl: true, slug: true,
            description: true, companySize: true, foundedYear: true, websiteUrl: true,
            linkedinUrl: true, rating: true, reviewCount: true,
          },
        },
        industry: true,
        skills: { include: { skill: true } },
        _count: { select: { applications: true } },
      },
    });

    if (!opportunity) throw new NotFoundException('Opportunity not found');

    await this.prisma.opportunity.update({
      where: { id: opportunity.id },
      data: { viewCount: { increment: 1 } },
    });

    let isSaved = false;
    if (userId) {
      const saved = await this.prisma.savedJob.findFirst({
        where: { opportunityId: opportunity.id, candidate: { userId } },
      });
      isSaved = !!saved;
    }

    return { ...opportunity, isSaved };
  }

  async update(id: string, userId: string, userRole: UserRole, dto: UpdateOpportunityDto) {
    const opportunity = await this.prisma.opportunity.findUnique({ where: { id } });
    if (!opportunity) throw new NotFoundException('Opportunity not found');

    const canEdit = userRole === UserRole.SUPER_ADMIN || userRole === UserRole.ADMIN
      || opportunity.postedById === userId;
    if (!canEdit) throw new ForbiddenException('Cannot edit this opportunity');
    this.validateEmployerEditWindow(opportunity, userRole);

    const locations: any[] = dto.locations ??
      (dto.location ? [{ city: dto.location }] : [])

    const stipendRaw = dto.stipendAmount ?? dto.stipend
    const stipendAmount = this.parseOptionalCompensationValue(stipendRaw) ?? null

    const {
      skills,
      questions,
      location,
      stipend,
      locations: _loc,
      applicationDeadline,
      startDate,
      ...rest
    } = dto

    this.validateMinimumApplicationDeadline(applicationDeadline);

    const parsedDeadline = applicationDeadline === undefined
      ? undefined
      : (applicationDeadline ? new Date(applicationDeadline) : null);
    const shouldReactivateExpiredOpportunity =
      opportunity.status === OpportunityStatus.EXPIRED
      && !!parsedDeadline
      && parsedDeadline.getTime() > Date.now();
    const nextMetadata = shouldReactivateExpiredOpportunity
      ? this.buildDeadlineTrackingMetadata({
          currentMetadata: opportunity.metadata,
          status: 'ACTIVE',
          reopenedAt: new Date().toISOString(),
        })
      : opportunity.metadata;

    const updated = await this.prisma.opportunity.update({
      where: { id },
      data: {
        ...rest,
        stipendAmount,
        locations: locations as any,
        questionsJson: questions as any,
        ...(applicationDeadline !== undefined ? { applicationDeadline: parsedDeadline, expiresAt: parsedDeadline } : {}),
        ...(startDate !== undefined ? { startDate: startDate ? new Date(startDate) : null } : {}),
        ...(shouldReactivateExpiredOpportunity ? { status: OpportunityStatus.ACTIVE, metadata: nextMetadata } : {}),
      },
      include: {
        company: { select: { id: true, name: true, logoUrl: true } },
        skills: { include: { skill: true } },
      },
    });

    await this.syncOpportunitySkills(id, skills)

    return this.prisma.opportunity.findUnique({
      where: { id: updated.id },
      include: {
        company: { select: { id: true, name: true, logoUrl: true } },
        skills: { include: { skill: true } },
      },
    })
  }

  async publish(id: string, userId: string, userRole: UserRole) {
    const opportunity = await this.prisma.opportunity.findUnique({ where: { id } });
    if (!opportunity) throw new NotFoundException('Opportunity not found');

    const requiresApproval = userRole !== UserRole.SUPER_ADMIN && userRole !== UserRole.ADMIN;

    const updated = await this.prisma.opportunity.update({
      where: { id },
      data: {
        status: requiresApproval
          ? OpportunityStatus.PENDING_APPROVAL
          : OpportunityStatus.ACTIVE,
        publishedAt: requiresApproval ? undefined : new Date(),
        expiresAt: opportunity.applicationDeadline ?? opportunity.expiresAt,
        metadata: this.buildDeadlineTrackingMetadata({
          currentMetadata: opportunity.metadata,
          status: 'ACTIVE',
        }),
      },
    });

    if (updated.status === OpportunityStatus.ACTIVE) {
      await this.sendJobActivationAlerts(updated.id);
    }

    return updated;
  }

  async approve(id: string, approverId: string) {
    const opportunity = await this.prisma.opportunity.findUnique({ where: { id } });
    if (!opportunity) throw new NotFoundException('Opportunity not found');
    if (opportunity.status !== OpportunityStatus.PENDING_APPROVAL) {
      throw new BadRequestException('Opportunity is not pending approval');
    }

    const updated = await this.prisma.opportunity.update({
      where: { id },
      data: {
        status: OpportunityStatus.ACTIVE,
        approvedById: approverId,
        approvedAt: new Date(),
        publishedAt: new Date(),
        expiresAt: opportunity.applicationDeadline ?? opportunity.expiresAt,
        metadata: this.buildDeadlineTrackingMetadata({
          currentMetadata: opportunity.metadata,
          status: 'ACTIVE',
        }),
      },
    });

    await this.sendJobActivationAlerts(updated.id);

    return updated;
  }

  async getTrending(limit = 10) {
    return this.prisma.opportunity.findMany({
      where: { status: OpportunityStatus.ACTIVE, deletedAt: null },
      orderBy: [{ viewCount: 'desc' }, { applicationCount: 'desc' }],
      take: limit,
      include: {
        company: { select: { id: true, name: true, logoUrl: true, slug: true } },
        skills: { include: { skill: { select: { id: true, name: true } } } },
      },
    });
  }

  async getRecommended(userId: string, limit = 10) {
    const candidate = await this.prisma.candidateProfile.findUnique({
      where: { userId },
      include: {
        skills: { include: { skill: true } },
        education: { orderBy: { startDate: 'desc' }, take: 1 },
      },
    });

    if (!candidate) return [];

    const skillIds = candidate.skills.map((s) => s.skillId);

    return this.prisma.opportunity.findMany({
      where: {
        status: OpportunityStatus.ACTIVE,
        deletedAt: null,
        skills: skillIds.length ? { some: { skillId: { in: skillIds } } } : undefined,
        workMode: candidate.preferredWorkModes?.length
          ? { in: candidate.preferredWorkModes as any }
          : undefined,
      },
      orderBy: { publishedAt: 'desc' },
      take: limit,
      include: {
        company: { select: { id: true, name: true, logoUrl: true, slug: true } },
        skills: { include: { skill: { select: { id: true, name: true } } } },
      },
    });
  }

  async getSimilar(id: string, limit = 5) {
    const opportunity = await this.prisma.opportunity.findUnique({
      where: { id },
      include: { skills: true },
    });
    if (!opportunity) throw new NotFoundException('Opportunity not found');

    const skillIds = opportunity.skills.map((s) => s.skillId);

    return this.prisma.opportunity.findMany({
      where: {
        id: { not: id },
        status: OpportunityStatus.ACTIVE,
        type: opportunity.type,
        deletedAt: null,
        ...(skillIds.length ? { skills: { some: { skillId: { in: skillIds } } } } : {}),
      },
      take: limit,
      include: {
        company: { select: { id: true, name: true, logoUrl: true, slug: true } },
      },
    });
  }

  async delete(id: string, userId: string, userRole: UserRole) {
    const opportunity = await this.prisma.opportunity.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        slug: true,
        companyId: true,
        postedById: true,
        status: true,
        deletedAt: true,
        metadata: true,
        company: { select: { name: true } },
      },
    });
    if (!opportunity) throw new NotFoundException('Opportunity not found');

    const canDelete = this.isAdminRole(userRole)
      || opportunity.postedById === userId;
    if (!canDelete) throw new ForbiddenException('Cannot delete this opportunity');

    if (this.isAdminRole(userRole)) {
      await this.prisma.opportunity.update({
        where: { id },
        data: {
          deletedAt: new Date(),
          status: OpportunityStatus.CLOSED,
          metadata: {
            ...((opportunity.metadata as Record<string, unknown> | null) ?? {}),
            deleteRequest: {
              status: 'APPROVED',
              approvedAt: new Date().toISOString(),
              approvedById: userId,
            },
          },
        },
      });

      return { success: true, message: 'Opportunity deleted successfully' };
    }

    if (opportunity.deletedAt) {
      return { success: true, alreadyDeleted: true, message: 'Opportunity already deleted' };
    }

    const existingDeleteRequest = ((opportunity.metadata as Record<string, any> | null) ?? {})?.deleteRequest
    if (existingDeleteRequest?.status === 'PENDING') {
      return {
        success: true,
        alreadyRequested: true,
        ticketNo: existingDeleteRequest.ticketNo,
        message: 'Deletion request already sent to admin',
      };
    }

    const requester = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, firstName: true, lastName: true },
    })
    if (!requester) throw new NotFoundException('User not found')

    const requesterName = [requester.firstName, requester.lastName].filter(Boolean).join(' ').trim() || requester.email

    await this.prisma.$transaction(async (tx) => {
      await tx.opportunity.update({
        where: { id: opportunity.id },
        data: {
          metadata: {
            ...((opportunity.metadata as Record<string, unknown> | null) ?? {}),
            deleteRequest: {
              status: 'PENDING',
              requestedAt: new Date().toISOString(),
              requestedById: userId,
            },
          },
        },
      })

      const adminRecipients = await tx.user.findMany({
        where: {
          deletedAt: null,
          role: { in: ['ADMIN', 'SUPER_ADMIN', 'SUPPORT'] as any },
        },
        select: { id: true },
      })

      if (adminRecipients.length > 0) {
        await tx.notification.createMany({
          data: adminRecipients.map((recipient) => ({
            recipientId: recipient.id,
            senderId: userId,
            type: 'ADMIN_NOTICE' as any,
            channel: 'IN_APP' as any,
            title: 'Job deletion approval requested',
            body: `${requesterName} requested admin approval to delete "${opportunity.title}".`,
            data: {
              category: 'OPPORTUNITY_DELETION',
              opportunityId: opportunity.id,
            },
            actionUrl: '/admin/opportunities',
          })),
        })
      }
    })

    return {
      success: true,
      message: 'Deletion request sent to admin for approval',
    };
  }
}
