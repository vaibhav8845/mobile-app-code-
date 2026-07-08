import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common'
import { PrismaService } from '@/database/prisma.service'
import { EmailService } from '@/common/services/email.service'
import { ConfigService } from '@nestjs/config'
import * as bcrypt from 'bcryptjs'
import { v4 as uuidv4 } from 'uuid'
import slugify from 'slugify'

const COMPANY_PUBLIC_SELECT = {
  id: true,
  name: true,
  slug: true,
  logoUrl: true,
  websiteUrl: true,
  about: true,
  companySize: true,
  verificationStatus: true,
  industry: { select: { id: true, name: true, iconUrl: true } },
  _count: { select: { opportunities: true } },
}

@Injectable()
export class CompaniesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService,
  ) {}

  private async resolveIndustryId(industryName?: string | null, industryId?: string | null) {
    if (industryId) return industryId

    const normalizedName = String(industryName ?? '').trim()
    if (!normalizedName) return null

    const slug = slugify(normalizedName, { lower: true, strict: true })
    const industry = await this.prisma.industry.upsert({
      where: { slug },
      update: { name: normalizedName, isActive: true },
      create: {
        name: normalizedName,
        slug,
        isActive: true,
      },
      select: { id: true },
    })

    return industry.id
  }

  async findAll(filters: { page?: number; limit?: number; search?: string; industryId?: string }) {
    const page = Math.max(1, Number(filters.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20))
    const { search, industryId } = filters
    const where: any = { deletedAt: null, verificationStatus: 'VERIFIED' }
    if (search) where.name = { contains: search, mode: 'insensitive' }
    if (industryId) where.industryId = industryId

    const [data, total] = await Promise.all([
      this.prisma.company.findMany({
        where,
        select: COMPANY_PUBLIC_SELECT,
        orderBy: { name: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.company.count({ where }),
    ])

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async findOne(slug: string) {
    const company = await this.prisma.company.findUnique({
      where: { slug },
      include: {
        industry: true,
        opportunities: {
          where: { status: 'ACTIVE', deletedAt: null },
          select: {
            id: true,
            slug: true,
            title: true,
            type: true,
            workMode: true,
            salaryMin: true,
            salaryMax: true,
            publishedAt: true,
            applicationCount: true,
          },
          orderBy: { publishedAt: 'desc' },
          take: 10,
        },
        _count: {
          select: { opportunities: true, campusDrives: true },
        },
      },
    })
    if (!company) throw new NotFoundException('Company not found')
    return company
  }

  async create(userId: string, data: {
    name: string
    slug?: string
    website?: string
    websiteUrl?: string
    about?: string
    industryId?: string
    industry?: string
    size?: string
    companySize?: string
    headquarters?: string
    foundedYear?: number | string | null
    logoUrl?: string
  }) {
    const slug = data.slug ?? data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const existing = await this.prisma.company.findUnique({ where: { slug } })
    if (existing) throw new ConflictException('A company with this name already exists')
    const resolvedIndustryId = await this.resolveIndustryId(data.industry, data.industryId)
    const foundedYearRaw = String(data.foundedYear ?? '').trim()
    const foundedYear = foundedYearRaw ? Number(foundedYearRaw) : null

    return this.prisma.$transaction(async (tx) => {
      const company = await tx.company.create({
        data: {
          name: data.name,
          slug,
          websiteUrl: data.websiteUrl ?? data.website,
          about: data.about,
          industryId: resolvedIndustryId,
          companySize: (data.companySize ?? data.size) as any,
          headquarters: data.headquarters,
          foundedYear: foundedYear && Number.isFinite(foundedYear) ? foundedYear : null,
          logoUrl: data.logoUrl,
          verificationStatus: 'PENDING',
        },
      })
      await tx.employerProfile.create({
        data: { companyId: company.id, userId, isAdmin: true },
      })
      return company
    })
  }

  async update(slug: string, userId: string, data: Record<string, unknown>) {
    const company = await this.prisma.company.findUnique({
      where: { slug },
      include: { employerProfiles: { where: { userId } } },
    })
    if (!company) throw new NotFoundException('Company not found')
    if (!company.employerProfiles.length) throw new ForbiddenException('Access denied')

    const {
      id: _id,
      createdAt: _c,
      updatedAt: _u,
      industry,
      industryId,
      ...safeData
    } = data as any

    const nextIndustryId =
      industry !== undefined || industryId !== undefined
        ? await this.resolveIndustryId(
            industry === '' ? null : industry,
            industryId === '' ? null : industryId,
          )
        : undefined

    return this.prisma.company.update({
      where: { slug },
      data: {
        ...safeData,
        ...(nextIndustryId !== undefined ? { industryId: nextIndustryId } : {}),
      },
    })
  }

  async getMyCompany(userId: string) {
    const member = await this.prisma.employerProfile.findFirst({
      where: { userId },
      include: {
        company: {
          include: {
            industry: true,
            _count: { select: { opportunities: true, campusDrives: true, employerProfiles: true } },
          },
        },
      },
    })
    if (!member) throw new NotFoundException('No company found for this user')
    return member.company
  }

  async getMyMembers(userId: string) {
    const member = await this.prisma.employerProfile.findFirst({
      where: { userId },
      select: { companyId: true },
    })
    if (!member) throw new NotFoundException('No company found for this user')

    const members = await this.prisma.employerProfile.findMany({
      where: { companyId: member.companyId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
            emailVerified: true,
            createdAt: true,
            lastLoginAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return members.map((item) => ({
      id: item.user.id,
      memberId: item.user.id,
      email: item.user.email,
      firstName: item.user.firstName,
      lastName: item.user.lastName,
      name: [item.user.firstName, item.user.lastName].filter(Boolean).join(' ').trim() || item.user.email,
      role: item.user.role,
      status: item.user.lastLoginAt ? 'ACTIVE' : 'INVITED',
      added: item.createdAt,
      isAdmin: item.isAdmin,
    }))
  }

  async addMember(companySlug: string, ownerId: string, email: string, role: string) {
    const company = await this.prisma.company.findUnique({
      where: { slug: companySlug },
      include: { employerProfiles: { where: { userId: ownerId, isAdmin: true } } },
    })
    if (!company) throw new NotFoundException('Company not found')
    if (!company.employerProfiles.length) throw new ForbiddenException('Only admins can add members')

    const user = await this.prisma.user.findUnique({ where: { email } })
    if (!user) throw new NotFoundException(`No user found with email ${email}`)

    const existing = await this.prisma.employerProfile.findFirst({
      where: { companyId: company.id, userId: user.id },
    })
    if (existing) throw new ConflictException('User is already a member')

    return this.prisma.employerProfile.create({
      data: { companyId: company.id, userId: user.id, isAdmin: role === 'ADMIN' },
    })
  }

  async inviteMember(ownerId: string, body: { name: string; email: string; role?: string }) {
    const role = String(body.role ?? 'RECRUITER').toUpperCase()
    if (role !== 'RECRUITER') throw new BadRequestException('Only recruiter invites are supported')

    const ownerMembership = await this.prisma.employerProfile.findFirst({
      where: { userId: ownerId, isAdmin: true },
      include: {
        company: { select: { id: true, name: true } },
        user: { select: { firstName: true, lastName: true, email: true } },
      },
    })
    if (!ownerMembership) throw new ForbiddenException('Only admins can invite recruiters')

    const email = String(body.email ?? '').trim().toLowerCase()
    const fullName = String(body.name ?? '').trim()
    if (!fullName) throw new BadRequestException('Name is required')
    if (!email) throw new BadRequestException('Email is required')

    const [firstName, ...rest] = fullName.split(/\s+/)
    const lastName = rest.join(' ').trim() || null

    let user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        employerProfile: true,
        recruiterProfile: true,
      },
    })

    if (user?.employerProfile && user.employerProfile.companyId !== ownerMembership.company.id) {
      throw new ConflictException('This user already belongs to another company team')
    }

    if (user?.employerProfile && user.employerProfile.companyId === ownerMembership.company.id) {
      throw new ConflictException('This recruiter is already part of your team')
    }

    if (user?.recruiterProfile?.companyId && user.recruiterProfile.companyId !== ownerMembership.company.id) {
      throw new ConflictException('This recruiter already belongs to another company')
    }

    if (!user) {
      const tempPassword = uuidv4()
      const passwordHash = await bcrypt.hash(tempPassword, 12)

      user = await this.prisma.user.create({
        data: {
          email,
          passwordHash,
          role: 'RECRUITER' as any,
          status: 'ACTIVE' as any,
          emailVerified: true,
          firstName,
          lastName,
        },
        include: {
          employerProfile: true,
          recruiterProfile: true,
        },
      })
    } else {
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          role: 'RECRUITER' as any,
          status: 'ACTIVE' as any,
          emailVerified: true,
          firstName: user.firstName ?? firstName,
          lastName: user.lastName ?? lastName,
        },
      })
    }

    await this.prisma.$transaction(async (tx) => {
      const existingEmployer = await tx.employerProfile.findUnique({ where: { userId: user!.id } })
      if (!existingEmployer) {
        await tx.employerProfile.create({
          data: {
            companyId: ownerMembership.company.id,
            userId: user!.id,
            isAdmin: false,
          },
        })
      }

      const existingRecruiter = await tx.recruiterProfile.findUnique({ where: { userId: user!.id } })
      if (!existingRecruiter) {
        await tx.recruiterProfile.create({
          data: {
            userId: user!.id,
            companyId: ownerMembership.company.id,
            specializations: [],
            isIndependent: false,
          },
        })
      } else if (!existingRecruiter.companyId) {
        await tx.recruiterProfile.update({
          where: { userId: user!.id },
          data: { companyId: ownerMembership.company.id, isIndependent: false },
        })
      }

      await tx.passwordResetToken.create({
        data: {
          userId: user!.id,
          token: uuidv4(),
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      })
    })

    const latestToken = await this.prisma.passwordResetToken.findFirst({
      where: { userId: user.id, isUsed: false },
      orderBy: { createdAt: 'desc' },
      select: { token: true },
    })

    const frontendUrl = this.configService.get('FRONTEND_URL', 'https://internship.interviewaxis.com')
    const setupUrl = `${frontendUrl}/auth/reset-password?token=${latestToken?.token}`
    const inviterName =
      [ownerMembership.user.firstName, ownerMembership.user.lastName].filter(Boolean).join(' ').trim() ||
      ownerMembership.user.email

    await this.emailService.sendRecruiterInviteEmail(
      email,
      fullName,
      ownerMembership.company.name,
      inviterName,
      setupUrl,
    )

    return {
      success: true,
      message: `Recruiter invite sent to ${email}`,
    }
  }

  async removeMember(ownerId: string, memberId: string) {
    const ownerMembership = await this.prisma.employerProfile.findFirst({
      where: { userId: ownerId, isAdmin: true },
      select: { companyId: true },
    })
    if (!ownerMembership) throw new ForbiddenException('Only admins can remove members')
    if (ownerId === memberId) throw new BadRequestException('You cannot remove yourself')

    const membership = await this.prisma.employerProfile.findFirst({
      where: { userId: memberId, companyId: ownerMembership.companyId },
    })
    if (!membership) throw new NotFoundException('Team member not found')

    await this.prisma.employerProfile.delete({ where: { userId: memberId } })
    await this.prisma.recruiterProfile.updateMany({
      where: { userId: memberId, companyId: ownerMembership.companyId },
      data: { companyId: null, isIndependent: true },
    })

    return { success: true, message: 'Team member removed' }
  }

  async getMyInterviews(userId: string) {
    const employer = await this.prisma.employerProfile.findFirst({
      where: { userId },
      select: { companyId: true },
    });
    if (!employer) return [];

    return this.prisma.interview.findMany({
      where: { application: { opportunity: { companyId: employer.companyId } } },
      include: {
        application: {
          include: {
            candidate: { select: { firstName: true, lastName: true, avatarUrl: true } },
            opportunity: { select: { id: true, title: true } },
          },
        },
      },
      orderBy: { scheduledAt: 'desc' },
      take: 50,
    });
  }

  async getMyOpportunities(userId: string, filters: {
    page?: number; limit?: number; status?: string; search?: string
  }) {
    const member = await this.prisma.employerProfile.findFirst({
      where: { userId },
      select: { companyId: true },
    })
    if (!member) throw new NotFoundException('No company found for this user')

    const page = Math.max(1, Number(filters.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20))
    const where: any = { companyId: member.companyId, deletedAt: null }
    if (filters.status) where.status = filters.status
    if (filters.search) where.title = { contains: filters.search, mode: 'insensitive' }

    const [data, total] = await Promise.all([
      this.prisma.opportunity.findMany({
        where,
        select: {
          id: true, title: true, type: true, status: true, slug: true,
          applicationCount: true, viewCount: true, applicationDeadline: true,
          createdAt: true, approvedAt: true, publishedAt: true, metadata: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.opportunity.count({ where }),
    ])

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }
}
