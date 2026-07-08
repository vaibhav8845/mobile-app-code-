import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common'
import { PrismaService } from '@/database/prisma.service'
import { OpportunitiesService } from '@/modules/opportunities/opportunities.service'

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly opportunitiesService: OpportunitiesService,
  ) {}

  private formatLpa(value?: number | null) {
    if (!value || Number.isNaN(value)) return null
    return `${(value / 100000).toFixed(value >= 1000000 ? 1 : 2).replace(/\.00$/, '')} LPA`
  }

  private deriveStudentYear(graduationYear?: number | null, batchYear?: number | null) {
    if (graduationYear) {
      const yearsLeft = graduationYear - new Date().getFullYear()
      if (yearsLeft <= 0) return 'Final'
      if (yearsLeft === 1) return 'Third'
      if (yearsLeft === 2) return 'Second'
      return `${graduationYear}`
    }

    if (batchYear) return `Batch ${batchYear}`
    return '-'
  }

  private getIndiaTodayRange() {
    const now = new Date()
    const indiaNow = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
    const start = new Date(indiaNow)
    start.setHours(0, 0, 0, 0)
    const end = new Date(indiaNow)
    end.setHours(23, 59, 59, 999)

    const offsetMs = 5.5 * 60 * 60 * 1000

    return {
      start: new Date(start.getTime() - offsetMs),
      end: new Date(end.getTime() - offsetMs),
    }
  }

  private readonly directAddedCandidateEmails = new Set([
    'aakash.sharma91@gmail.com',
    'priyanka.desai24@gmail.com',
    'rohan.kulkarni.dev@gmail.com',
    'sneha.patil.work@gmail.com',
    'aditya.verma98@gmail.com',
    'kavya.nair.hr@gmail.com',
    'rahul.mehta.tech@gmail.com',
    'neha.joshi21@gmail.com',
    'arjunrao.jobs@gmail.com',
    'pooja.singh.resume@gmail.com',
    'vivek.agarwal89@gmail.com',
    'isha.kapoor11@gmail.com',
    'manish.yadav.cse@gmail.com',
    'ritika.shah22@gmail.com',
    'karan.malhotra.dev@gmail.com',
    'simran.kaur.hr@gmail.com',
    'tushar.jain.work@gmail.com',
    'aditi.mishra.jobs@gmail.com',
    'mohit.sinha.tech@gmail.com',
    'ananya.iyer24@gmail.com',
    'saurabh.patankar@gmail.com',
    'nikhil.bansal.resume@gmail.com',
    'sakshi.verma.work@gmail.com',
    'deepak.chavan91@gmail.com',
    'meera.nambiar.hr@gmail.com',
    'yash.thakur.dev@gmail.com',
    'bhavna.gupta.jobs@gmail.com',
    'harsh.vora.tech@gmail.com',
    'nikita.reddy11@gmail.com',
    'aman.arora24@gmail.com',
    'shruti.kulshrestha@gmail.com',
    'gaurav.naik.resume@gmail.com',
    'tanvi.bhatt.work@gmail.com',
    'ritesh.pawar.cse@gmail.com',
    'muskaan.arif.hr@gmail.com',
    'ayush.saxena.jobs@gmail.com',
    'varsha.menon.tech@gmail.com',
    'kunal.shetty.dev@gmail.com',
    'saloni.choudhary@gmail.com',
    'nishant.dubey91@gmail.com',
    'akanksha.more.work@gmail.com',
    'dhruv.patel.resume@gmail.com',
    'riya.fernandes.hr@gmail.com',
    'shubham.jadhav24@gmail.com',
    'palak.arvind.jobs@gmail.com',
    'chirag.doshi.tech@gmail.com',
    'devika.pillai11@gmail.com',
    'omkar.sawant.dev@gmail.com',
    'prachi.tiwari.resume@gmail.com',
    'aniket.roy.work@gmail.com',
    'saket.tripathi.jobs@gmail.com',
    'radhika.sen.hr@gmail.com',
    'mayank.bedi.tech@gmail.com',
    'nupur.ghosh24@gmail.com',
    'abhishek.parmar.dev@gmail.com',
    'sonal.wagh.resume@gmail.com',
    'kartik.narayan91@gmail.com',
    'preeti.kale.hr@gmail.com',
    'faizan.ali.work@gmail.com',
    'ishita.talwar.jobs@gmail.com',
  ])

  private normalizeSearchText(value: string) {
    return String(value ?? '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  }

  private compactSearchText(value: string) {
    return this.normalizeSearchText(value).replace(/\s+/g, '')
  }

  private hasEmployerPurchasedPlan(user: any) {
    const metadata =
      user?.metadata && typeof user.metadata === 'object' && !Array.isArray(user.metadata)
        ? (user.metadata as Record<string, unknown>)
        : {}
    const subscription =
      metadata.employerSubscription &&
      typeof metadata.employerSubscription === 'object' &&
      !Array.isArray(metadata.employerSubscription)
        ? (metadata.employerSubscription as Record<string, unknown>)
        : {}

    return Boolean(String(subscription.planId ?? '').trim())
  }

  private matchesSearchText(values: Array<string | null | undefined>, query?: string) {
    const normalizedQuery = this.normalizeSearchText(query ?? '')
    if (!normalizedQuery) return true

    const compactQuery = this.compactSearchText(query ?? '')

    return values.some((value) => {
      const source = this.normalizeSearchText(value ?? '')
      if (source.includes(normalizedQuery)) return true
      return compactQuery.length > 0 && this.compactSearchText(value ?? '').includes(compactQuery)
    })
  }

  private readonly defaultPlatformSettings = {
    general: {
      platformName: 'Interview Axis',
      supportEmail: 'support@interviewaxis.com',
      platformUrl: 'https://interviewaxis.com',
      contactPhone: '+91 98765 43210',
      maintenanceMode: false,
    },
    email: {
      email_from_name: 'Interview Axis',
      email_from_address: 'noreply@interviewaxis.com',
      email_reply_to: 'support@interviewaxis.com',
      invite_enabled: true,
      confirmation_enabled: true,
      reminder_enabled: true,
      reminder_hours_before: 24,
      report_ready_enabled: true,
    },
    security: {
      jwtRotation: true,
      emailVerification: true,
      rateLimiting: true,
      twoFactor: false,
      ipAllowlist: false,
    },
    notifications: {
      newUser: true,
      verifications: true,
      supportTickets: true,
      systemErrors: true,
      dailyReports: false,
    },
    branding: {
      primaryColor: '#C41E3A',
    },
  }

  async getPlatformStats() {
    const [
      totalUsers,
      totalCompanies,
      totalInstitutes,
      totalOpportunities,
      pendingUsers,
      pendingCompanies,
      pendingInstitutes,
      pendingOpportunities,
      pendingCampusDrives,
      pendingApplications,
      totalApplications,
      activeOpportunities,
      activeApplicationStatusCounts,
    ] = await Promise.all([
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.company.count({ where: { deletedAt: null } }),
      this.prisma.institute.count({ where: { deletedAt: null } }),
      this.prisma.opportunity.count({ where: { deletedAt: null } }),
      this.prisma.user.count({
        where: {
          deletedAt: null,
          status: { not: 'ACTIVE' as any },
        },
      }),
      this.prisma.company.count({
        where: {
          deletedAt: null,
          verificationStatus: { in: ['PENDING', 'UNVERIFIED'] as any },
        },
      }),
      this.prisma.institute.count({
        where: {
          deletedAt: null,
          verificationStatus: { in: ['PENDING', 'UNVERIFIED'] as any },
        },
      }),
      this.prisma.opportunity.count({ where: { status: 'PENDING_APPROVAL', deletedAt: null } }),
      this.prisma.campusDrive.findMany({
        select: { metadata: true },
      }).then((drives) =>
        drives.filter((drive) => {
          const metadata =
            drive?.metadata && typeof drive.metadata === 'object' && !Array.isArray(drive.metadata)
              ? (drive.metadata as Record<string, unknown>)
              : {}
          const approval =
            metadata.approval && typeof metadata.approval === 'object' && !Array.isArray(metadata.approval)
              ? (metadata.approval as Record<string, unknown>)
              : {}
          return String(approval.status ?? 'PENDING').toUpperCase() === 'PENDING'
        }).length
      ),
      this.prisma.application.count({
        where: {
          status: {
            notIn: ['REJECTED', 'WITHDRAWN', 'OFFER_ACCEPTED', 'OFFER_DECLINED', 'HIRED'] as any,
          },
        },
      }),
      this.prisma.application.count({}),
      this.prisma.opportunity.count({ where: { status: 'ACTIVE', deletedAt: null } }),
      this.prisma.application.groupBy({
        by: ['status'],
        where: {
          status: {
            notIn: ['REJECTED', 'WITHDRAWN', 'OFFER_ACCEPTED', 'OFFER_DECLINED', 'HIRED'] as any,
          },
        },
        _count: { status: true },
      }),
    ])

    const applicationStatusCounts = Object.fromEntries(
      activeApplicationStatusCounts.map((entry) => [entry.status, entry._count.status]),
    )

    return {
      totalUsers,
      totalCompanies,
      totalInstitutes,
      totalOpportunities,
      totalApplications,
      activeOpportunities,
      pendingVerifications: pendingCompanies + pendingInstitutes,
      pendingOpportunities,
      pendingApplications,
      pendingUsers,
      pendingCompanies,
      pendingInstitutes,
      applicationStatusCounts,
      pendingCampusDrives,
    }
  }

  async listUsers(filters: {
    page?: number
    limit?: number
    role?: string
    status?: string
    search?: string
    category?: string
    company?: string
    institute?: string
  }) {
    const page = Math.max(1, Number(filters.page) || 1)
    const limit = Math.min(200, Math.max(1, Number(filters.limit) || 20))
    const { role, status, search, category, company, institute } = filters

    const where: any = { deletedAt: null }
    if (role) where.role = role
    if (status) where.status = status
    const users = await this.prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        metadata: true,
        emailVerified: true,
        firstName: true,
        lastName: true,
        avatarUrl: true,
        createdAt: true,
        lastLoginAt: true,
        candidateProfile: {
          select: {
            firstName: true,
            lastName: true,
            displayName: true,
            avatarUrl: true,
            institute: { select: { id: true, name: true } },
          },
        },
        employerProfile: {
          select: {
            company: { select: { id: true, name: true } },
          },
        },
        recruiterProfile: {
          select: {
            agencyName: true,
            companyId: true,
          },
        },
        instituteProfile: {
          select: {
            institute: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    const matchedUsers = users.filter((user) =>
      this.matchesSearchText(
        [
          user.email,
          user.firstName,
          user.lastName,
          user.candidateProfile?.firstName,
          user.candidateProfile?.lastName,
          (user.candidateProfile as any)?.displayName,
          `${user.firstName ?? ''} ${user.lastName ?? ''}`,
          `${user.candidateProfile?.firstName ?? ''} ${user.candidateProfile?.lastName ?? ''}`,
          user.employerProfile?.company?.name,
          user.recruiterProfile?.agencyName,
          user.candidateProfile?.institute?.name,
          user.instituteProfile?.institute?.name,
        ],
        search,
      ),
    )

    const organizationFilteredUsers = matchedUsers.filter((user) => {
      const companyMatches = this.matchesSearchText(
        [
          user.employerProfile?.company?.name,
          user.recruiterProfile?.agencyName,
        ],
        company,
      )
      const instituteMatches = this.matchesSearchText(
        [
          user.candidateProfile?.institute?.name,
          user.instituteProfile?.institute?.name,
        ],
        institute,
      )
      return companyMatches && instituteMatches
    })

    const directAddedCandidates = organizationFilteredUsers.filter((user) =>
      ['CANDIDATE', 'STUDENT'].includes(String(user.role)) &&
      this.directAddedCandidateEmails.has(String(user.email ?? '').toLowerCase()),
    )

    const todayRange = this.getIndiaTodayRange()
    const todayUsers = organizationFilteredUsers.filter((user) => {
      const createdAt = user.createdAt ? new Date(user.createdAt) : null
      if (!createdAt) return false
      return createdAt >= todayRange.start && createdAt <= todayRange.end
    })

    const employerPurchasedPlanUsers = organizationFilteredUsers.filter((user) =>
      ['EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER', 'RECRUITER'].includes(String(user.role)) &&
      this.hasEmployerPurchasedPlan(user),
    )

    const filteredUsers = category === 'DIRECT_ADDED_CANDIDATES'
      ? directAddedCandidates
      : category === 'TODAY'
        ? todayUsers
        : category === 'EMPLOYER_PURCHASED_PLAN'
          ? employerPurchasedPlanUsers
        : organizationFilteredUsers

    const total = filteredUsers.length
    const data = filteredUsers.slice((page - 1) * limit, page * limit)

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        categoryCounts: {
          directAddedCandidates: directAddedCandidates.length,
          todayUsers: todayUsers.length,
          employerPurchasedPlanUsers: employerPurchasedPlanUsers.length,
        },
      },
    }
  }

  async updateUserStatus(userId: string, status: string, adminId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } })
    if (!user) throw new NotFoundException('User not found')

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: userId },
        data: { status: status as any },
        select: { id: true, email: true, role: true, status: true },
      })
      await tx.auditLog.create({
        data: {
          userId: adminId,
          action: 'UPDATE',
          module: 'users',
          entityType: 'USER',
          entityId: userId,
          before: { status: user.status },
          after: { status },
        },
      })
      return updated
    })
  }

  async deleteUser(userId: string, adminId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } })
    if (!user) throw new NotFoundException('User not found')

    return this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          deletedAt: new Date(),
          status: 'BANNED',
          email: `deleted_${userId}@interviewaxis.com`,
        },
      })
      await tx.auditLog.create({
        data: {
          userId: adminId,
          action: 'DELETE',
          module: 'users',
          entityType: 'USER',
          entityId: userId,
          before: { email: user.email },
        },
      })
    })
  }

  async getPendingVerifications(filters: { status?: string; page?: number; limit?: number }) {
    const page = Math.max(1, Number(filters.page) || 1)
    const limit = Math.min(200, Math.max(1, Number(filters.limit) || 20))
    const statusFilter = filters.status
    const where: any = { deletedAt: null }
    if (statusFilter && statusFilter !== 'ALL') {
      where.verificationStatus = statusFilter
    } else {
      where.verificationStatus = { in: ['PENDING', 'VERIFIED', 'REJECTED', 'UNVERIFIED'] }
    }

    const [companies, institutes] = await Promise.all([
      this.prisma.company.findMany({
        where,
        select: {
          id: true,
          name: true,
          verificationStatus: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.institute.findMany({
        where,
        select: {
          id: true,
          name: true,
          verificationStatus: true,
          instituteType: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
    ])

    const rows = [
      ...companies.map((c) => ({ ...c, entityType: 'Company' as const })),
      ...institutes.map((i) => ({ ...i, entityType: 'Institute' as const })),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    const total = rows.length
    const data = rows.slice((page - 1) * limit, page * limit)

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    }
  }

  async verifyCompany(
    companyId: string,
    approved: boolean,
    reason: string | undefined,
    adminId: string,
  ) {
    const company = await this.prisma.company.findUnique({ where: { id: companyId } })
    if (!company) throw new NotFoundException('Company not found')

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.company.update({
        where: { id: companyId },
        data: {
          verificationStatus: (approved ? 'VERIFIED' : 'REJECTED') as any,
          metadata: approved
            ? { verifiedAt: new Date().toISOString(), verifiedById: adminId }
            : { rejectedAt: new Date().toISOString(), rejectionReason: reason },
        },
      })
      await tx.auditLog.create({
        data: {
          userId: adminId,
          action: approved ? 'APPROVE' : 'REJECT',
          module: 'companies',
          entityType: 'COMPANY',
          entityId: companyId,
          after: { reason },
        },
      })
      return updated
    })
  }

  async getAuditLogs(filters: { page?: number; limit?: number; action?: string }) {
    const page = Math.max(1, Number(filters.page) || 1)
    const limit = Math.min(200, Math.max(1, Number(filters.limit) || 50))
    const { action } = filters
    const where: any = {}
    if (action) where.action = action

    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        include: {
          user: { select: { email: true, role: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.auditLog.count({ where }),
    ])

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async moderateOpportunity(
    opportunityId: string,
    status: 'ACTIVE' | 'REJECTED',
    reason: string | undefined,
    adminId: string
  ) {
    const opp = await this.prisma.opportunity.findUnique({ where: { id: opportunityId } })
    if (!opp) throw new NotFoundException('Opportunity not found')

    const updated = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.opportunity.update({
        where: { id: opportunityId },
        data: { status, publishedAt: status === 'ACTIVE' ? new Date() : undefined },
      })
      await tx.auditLog.create({
        data: {
          userId: adminId,
          action: status === 'ACTIVE' ? 'APPROVE' : 'REJECT',
          module: 'opportunities',
          entityType: 'OPPORTUNITY',
          entityId: opportunityId,
          after: { reason },
        },
      })
      return updated
    })

    if (updated.status === 'ACTIVE') {
      await this.opportunitiesService.sendJobActivationAlerts(updated.id)
    }

    return updated
  }

  async listCompanies(filters: {
    page?: number
    limit?: number
    search?: string
    status?: string
  }) {
    const page = Math.max(1, Number(filters.page) || 1)
    const limit = Math.min(200, Math.max(1, Number(filters.limit) || 20))
    const where: any = { deletedAt: null }
    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { legalName: { contains: filters.search, mode: 'insensitive' } },
        { slug: { contains: filters.search, mode: 'insensitive' } },
        { websiteUrl: { contains: filters.search, mode: 'insensitive' } },
        { headquarters: { contains: filters.search, mode: 'insensitive' } },
      ]
    }
    if (filters.status) where.verificationStatus = filters.status

    const [data, total] = await Promise.all([
      this.prisma.company.findMany({
        where,
        select: {
          id: true,
          name: true,
          slug: true,
          logoUrl: true,
          verificationStatus: true,
          companySize: true,
          createdAt: true,
          _count: { select: { employerProfiles: true, opportunities: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.company.count({ where }),
    ])

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async listOpportunities(filters: {
    page?: number
    limit?: number
    search?: string
    status?: string
    type?: string
  }) {
    const page = Math.max(1, Number(filters.page) || 1)
    const limit = Math.min(200, Math.max(1, Number(filters.limit) || 20))
    const where: any = { deletedAt: null }
    if (filters.search) where.title = { contains: filters.search, mode: 'insensitive' }
    if (filters.status) where.status = filters.status
    if (filters.type) where.type = filters.type

    const [data, total] = await Promise.all([
      this.prisma.opportunity.findMany({
        where,
        select: {
          id: true,
          title: true,
          type: true,
          status: true,
          applicationCount: true,
          createdAt: true,
          metadata: true,
          company: { select: { name: true, logoUrl: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.opportunity.count({ where }),
    ])

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async getGrowthMetrics(days?: number) {
    const numDays = Math.max(1, Number(days) || 30)
    const since = new Date(Date.now() - numDays * 24 * 60 * 60 * 1000)

    const [newUsers, newOpportunities, newApplications, newCompanies] = await Promise.all([
      this.prisma.user.count({ where: { createdAt: { gte: since } } }),
      this.prisma.opportunity.count({ where: { createdAt: { gte: since }, deletedAt: null } }),
      this.prisma.application.count({ where: { createdAt: { gte: since } } }),
      this.prisma.company.count({ where: { createdAt: { gte: since }, deletedAt: null } }),
    ])

    return {
      period: numDays,
      since: since.toISOString(),
      newUsers,
      newOpportunities,
      newApplications,
      newCompanies,
    }
  }

  async getPlatformSettings() {
    const settings = await this.prisma.systemSetting.findUnique({ where: { id: 'platform' } })
    return { data: { ...(this.defaultPlatformSettings as any), ...(settings?.data as any) } }
  }

  async updatePlatformSettings(payload: any) {
    const current = await this.prisma.systemSetting.findUnique({ where: { id: 'platform' } })
    const merged = {
      ...(this.defaultPlatformSettings as any),
      ...(current?.data as any),
      ...(payload || {}),
    }

    const updated = await this.prisma.systemSetting.upsert({
      where: { id: 'platform' },
      create: { id: 'platform', data: merged },
      update: { data: merged },
    })

    return { data: updated.data }
  }

  async listInstitutes(filters: {
    page?: number
    limit?: number
    search?: string
    status?: string
  }) {
    const page = Math.max(1, Number(filters.page) || 1)
    const limit = Math.min(200, Math.max(1, Number(filters.limit) || 20))
    const where: any = { deletedAt: null }
    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { slug: { contains: filters.search, mode: 'insensitive' } },
        { city: { contains: filters.search, mode: 'insensitive' } },
        { contactEmail: { contains: filters.search, mode: 'insensitive' } },
      ]
    }
    if (filters.status) where.verificationStatus = filters.status

    const [data, total] = await Promise.all([
      this.prisma.institute.findMany({
        where,
        select: {
          id: true,
          name: true,
          slug: true,
          instituteType: true,
          city: true,
          contactEmail: true,
          verificationStatus: true,
          totalStudents: true,
          placementRate: true,
          createdAt: true,
          instituteProfile: {
            select: {
              designation: true,
              user: {
                select: {
                  email: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
          _count: { select: { students: true, departments: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.institute.count({ where }),
    ])

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async getInstituteDetails(instituteId: string) {
    const institute = await this.prisma.institute.findUnique({
      where: { id: instituteId },
      select: {
        id: true,
        name: true,
        slug: true,
        instituteType: true,
        city: true,
        state: true,
        contactEmail: true,
        verificationStatus: true,
        totalStudents: true,
        placementRate: true,
        createdAt: true,
        instituteProfile: {
          select: {
            designation: true,
            user: {
              select: {
                email: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        _count: { select: { students: true, departments: true, instituteDrives: true } },
      },
    })
    if (!institute) throw new NotFoundException('Institute not found')

    const placedStatuses = ['OFFER_ACCEPTED', 'HIRED']
    const students = await this.prisma.candidateProfile.findMany({
      where: { instituteId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        displayName: true,
        studentId: true,
        batchYear: true,
        graduationYear: true,
        isOpenToWork: true,
        user: { select: { email: true, lastLoginAt: true } },
        education: {
          orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
          take: 1,
          select: {
            degree: true,
            fieldOfStudy: true,
            grade: true,
          },
        },
        applications: {
          orderBy: { updatedAt: 'desc' },
          select: {
            status: true,
            opportunity: {
              select: {
                title: true,
                company: { select: { name: true } },
              },
            },
            offers: {
              orderBy: { createdAt: 'desc' },
              take: 1,
              select: {
                ctc: true,
                acceptedAt: true,
                createdAt: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    const records = students.map((student) => {
      const latestEducation = student.education[0]
      const placedApplication = student.applications.find((application) =>
        placedStatuses.includes(application.status),
      )
      const latestOffer = placedApplication?.offers?.[0]
      const ctcValue = latestOffer?.ctc ? Number(latestOffer.ctc) : null
      const status = placedApplication
        ? 'PLACED'
        : student.user.lastLoginAt
          ? 'ACTIVE'
          : 'SEEKING'

      return {
        id: student.id,
        name:
          student.displayName ||
          [student.firstName, student.lastName].filter(Boolean).join(' ') ||
          student.user.email,
        email: student.user.email,
        rollNo: student.studentId || '-',
        dept: latestEducation?.fieldOfStudy || latestEducation?.degree || 'Unassigned',
        year: this.deriveStudentYear(student.graduationYear, student.batchYear),
        cgpa: latestEducation?.grade || '-',
        status,
        company: placedApplication?.opportunity.company?.name || '-',
        role: placedApplication?.opportunity.title || '-',
        package: this.formatLpa(ctcValue) || '-',
        offerDate:
          latestOffer?.acceptedAt?.toISOString() ||
          latestOffer?.createdAt?.toISOString() ||
          null,
      }
    })

    return {
      ...institute,
      students: records,
    }
  }

  async verifyInstitute(
    instituteId: string,
    approved: boolean,
    reason: string | undefined,
    adminId: string,
  ) {
    const institute = await this.prisma.institute.findUnique({ where: { id: instituteId } })
    if (!institute) throw new NotFoundException('Institute not found')

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.institute.update({
        where: { id: instituteId },
        data: { verificationStatus: (approved ? 'VERIFIED' : 'REJECTED') as any },
      })
      await tx.auditLog.create({
        data: {
          userId: adminId,
          action: (approved ? 'APPROVE' : 'REJECT') as any,
          module: 'institutes',
          entityType: 'INSTITUTE',
          entityId: instituteId,
          after: { reason },
        },
      })
      return updated
    })
  }

  async listAllApplications(filters: {
    page?: number
    limit?: number
    search?: string
    status?: string
  }) {
    const page = Math.max(1, Number(filters.page) || 1)
    const limit = Math.min(200, Math.max(1, Number(filters.limit) || 20))
    const where: any = {}
    if (filters.status) where.status = filters.status
    if (filters.search) {
      where.OR = [
        { opportunity: { title: { contains: filters.search, mode: 'insensitive' } } },
        { opportunity: { company: { name: { contains: filters.search, mode: 'insensitive' } } } },
      ]
    }

    const [data, total] = await Promise.all([
      this.prisma.application.findMany({
        where,
        select: {
          id: true,
          status: true,
          aiScore: true,
          createdAt: true,
          candidate: {
            select: {
              firstName: true,
              lastName: true,
              avatarUrl: true,
              currentLocation: true,
              headline: true,
              resumes: {
                where: { pdfUrl: { not: null } },
                orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
                take: 3,
                select: {
                  id: true,
                  title: true,
                  shareCode: true,
                  pdfUrl: true,
                  isDefault: true,
                },
              },
            },
          },
          opportunity: {
            select: {
              id: true,
              title: true,
              type: true,
              company: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.application.count({ where }),
    ])

    const normalizedData = data.map((application) => {
      const primaryResume =
        application.candidate?.resumes.find((resume) => resume.isDefault) ??
        application.candidate?.resumes[0] ??
        null

      return {
        ...application,
        candidateProfile: application.candidate
          ? {
              ...application.candidate,
              primaryResume,
            }
          : null,
      }
    })

    return { data: normalizedData, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async updateApplicationStatus(applicationId: string, status: string, adminId: string) {
    const app = await this.prisma.application.findUnique({ where: { id: applicationId } })
    if (!app) throw new NotFoundException('Application not found')

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.application.update({
        where: { id: applicationId },
        data: { status: status as any },
      })
      await tx.auditLog.create({
        data: {
          userId: adminId,
          action: 'UPDATE' as any,
          module: 'applications',
          entityType: 'APPLICATION',
          entityId: applicationId,
          before: { status: app.status },
          after: { status },
        },
      })
      return updated
    })
  }

  async updateOpportunityStatus(opportunityId: string, status: string, adminId: string) {
    const opp = await this.prisma.opportunity.findUnique({ where: { id: opportunityId } })
    if (!opp) throw new NotFoundException('Opportunity not found')

    const updated = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.opportunity.update({
        where: { id: opportunityId },
        data: {
          status: status as any,
          ...(status === 'ACTIVE'
            ? {
                approvedAt: opp.approvedAt ?? new Date(),
                approvedById: opp.approvedById ?? adminId,
                publishedAt: opp.publishedAt ?? new Date(),
              }
            : {}),
        },
      })
      await tx.auditLog.create({
        data: {
          userId: adminId,
          action: 'UPDATE' as any,
          module: 'opportunities',
          entityType: 'OPPORTUNITY',
          entityId: opportunityId,
          before: { status: opp.status },
          after: { status },
        },
      })
      return updated
    })

    if (updated.status === 'ACTIVE') {
      await this.opportunitiesService.sendJobActivationAlerts(updated.id)
    }

    return updated
  }

  async reviewOpportunityDeleteRequest(
    opportunityId: string,
    action: 'APPROVE' | 'DECLINE',
    adminId: string,
  ) {
    const opportunity = await this.prisma.opportunity.findUnique({
      where: { id: opportunityId },
      select: {
        id: true,
        title: true,
        status: true,
        postedById: true,
        deletedAt: true,
        metadata: true,
      },
    })
    if (!opportunity) throw new NotFoundException('Opportunity not found')

    const deleteRequest = ((opportunity.metadata as Record<string, any> | null) ?? {})?.deleteRequest
    if (deleteRequest?.status !== 'PENDING') {
      throw new BadRequestException('No pending delete request found for this opportunity')
    }

    return this.prisma.$transaction(async (tx) => {
      if (action === 'APPROVE') {
        await tx.opportunity.update({
          where: { id: opportunityId },
          data: {
            deletedAt: new Date(),
            status: 'CLOSED' as any,
            metadata: {
              ...((opportunity.metadata as Record<string, unknown> | null) ?? {}),
              deleteRequest: {
                ...deleteRequest,
                status: 'APPROVED',
                approvedAt: new Date().toISOString(),
                approvedById: adminId,
              },
            },
          },
        })

        await tx.auditLog.create({
          data: {
            userId: adminId,
            action: 'DELETE' as any,
            module: 'opportunities',
            entityType: 'OPPORTUNITY',
            entityId: opportunityId,
            before: { status: opportunity.status, source: 'delete_request' },
            after: { status: 'CLOSED' },
          },
        })

        if (opportunity.postedById) {
          await tx.notification.create({
            data: {
              recipientId: opportunity.postedById,
              senderId: adminId,
              type: 'ADMIN_NOTICE' as any,
              channel: 'IN_APP' as any,
              title: 'Job deletion approved',
              body: `Your request to delete "${opportunity.title}" was approved by admin.`,
              data: { category: 'OPPORTUNITY_DELETION', opportunityId: opportunity.id },
            },
          })
        }

        return { success: true, message: 'Delete request approved and opportunity removed' }
      }

      await tx.opportunity.update({
        where: { id: opportunityId },
        data: {
          metadata: {
            ...((opportunity.metadata as Record<string, unknown> | null) ?? {}),
            deleteRequest: {
              ...deleteRequest,
              status: 'DECLINED',
              declinedAt: new Date().toISOString(),
              declinedById: adminId,
            },
          },
        },
      })

      if (opportunity.postedById) {
        await tx.notification.create({
          data: {
            recipientId: opportunity.postedById,
            senderId: adminId,
            type: 'ADMIN_NOTICE' as any,
            channel: 'IN_APP' as any,
            title: 'Job deletion declined',
            body: `Your request to delete "${opportunity.title}" was declined by admin.`,
            data: { category: 'OPPORTUNITY_DELETION', opportunityId: opportunity.id },
          },
        })
      }

      return { success: true, message: 'Delete request declined' }
    })
  }

  async removeOpportunity(opportunityId: string, adminId: string) {
    const opp = await this.prisma.opportunity.findUnique({ where: { id: opportunityId } })
    if (!opp) throw new NotFoundException('Opportunity not found')

    return this.prisma.$transaction(async (tx) => {
      await tx.opportunity.update({
        where: { id: opportunityId },
        data: { deletedAt: new Date(), status: 'CLOSED' as any },
      })
      await tx.auditLog.create({
        data: {
          userId: adminId,
          action: 'DELETE' as any,
          module: 'opportunities',
          entityType: 'OPPORTUNITY',
          entityId: opportunityId,
        },
      })
    })
  }

  async listSupportTickets(filters: {
    page?: number
    limit?: number
    status?: string
    search?: string
  }) {
    const page = Math.max(1, Number(filters.page) || 1)
    const limit = Math.min(200, Math.max(1, Number(filters.limit) || 20))
    const where: any = {}
    if (filters.status && filters.status !== 'ALL') where.status = filters.status
    if (filters.search) {
      where.OR = [
        { subject: { contains: filters.search, mode: 'insensitive' } },
        { ticketNo: { contains: filters.search, mode: 'insensitive' } },
      ]
    }

    const [data, total] = await Promise.all([
      this.prisma.supportTicket.findMany({
        where,
        include: {
          creator: { select: { email: true } },
          assignee: { select: { email: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.supportTicket.count({ where }),
    ])

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async updateSupportTicketStatus(ticketId: string, status: string, adminId: string) {
    const ticket = await this.prisma.supportTicket.findUnique({ where: { id: ticketId } })
    if (!ticket) throw new NotFoundException('Ticket not found')

    const updateData: any = { status: status as any }
    if (status === 'IN_PROGRESS' || status === 'ASSIGN') {
      updateData.status = 'IN_PROGRESS'
      updateData.assignedTo = adminId
    }
    if (status === 'RESOLVED') updateData.resolvedAt = new Date()
    if (status === 'CLOSED') updateData.closedAt = new Date()

    return this.prisma.$transaction(async (tx) => {
      const updatedTicket = await tx.supportTicket.update({
        where: { id: ticketId },
        data: updateData,
        include: {
          creator: { select: { id: true, email: true } },
          assignee: { select: { email: true } },
        },
      })

      if (
        ticket.category === 'ACCOUNT_DELETION' &&
        updateData.status === 'RESOLVED' &&
        updatedTicket.creator?.id
      ) {
        const targetUser = await tx.user.findUnique({
          where: { id: updatedTicket.creator.id },
          select: { id: true, email: true, deletedAt: true, status: true },
        })

        if (targetUser && !targetUser.deletedAt) {
          await tx.user.update({
            where: { id: targetUser.id },
            data: {
              deletedAt: new Date(),
              status: 'DEACTIVATED' as any,
              email: `deleted_${targetUser.id}@interviewaxis.com`,
            },
          })

          await tx.auditLog.create({
            data: {
              userId: adminId,
              action: 'DELETE' as any,
              module: 'users',
              entityType: 'USER',
              entityId: targetUser.id,
              before: { email: targetUser.email, source: 'support_ticket', ticketId },
              after: { status: 'DEACTIVATED' },
            },
          })

          await tx.notification.create({
            data: {
              recipientId: targetUser.id,
              senderId: adminId,
              type: 'ADMIN_NOTICE' as any,
              channel: 'IN_APP' as any,
              title: 'Account deletion approved',
              body: 'Your employer account deletion request was approved by admin.',
              data: { category: 'ACCOUNT_DELETION', ticketId },
            },
          })
        }
      }

      if (
        ticket.category === 'ACCOUNT_DELETION' &&
        updateData.status === 'CLOSED' &&
        updatedTicket.creator?.id
      ) {
        await tx.notification.create({
          data: {
            recipientId: updatedTicket.creator.id,
            senderId: adminId,
            type: 'ADMIN_NOTICE' as any,
            channel: 'IN_APP' as any,
            title: 'Account deletion declined',
            body: 'Your employer account deletion request was declined by admin.',
            data: { category: 'ACCOUNT_DELETION', ticketId },
          },
        })
      }

      const ticketAttachments = (ticket.attachments as Record<string, unknown> | null) ?? {}
      const deleteOpportunityId = typeof ticketAttachments.opportunityId === 'string'
        ? ticketAttachments.opportunityId
        : null

      if (
        ticket.category === 'OPPORTUNITY_DELETION' &&
        deleteOpportunityId &&
        updateData.status === 'RESOLVED'
      ) {
        const targetOpportunity = await tx.opportunity.findUnique({
          where: { id: deleteOpportunityId },
          select: {
            id: true,
            title: true,
            status: true,
            deletedAt: true,
            postedById: true,
            metadata: true,
          },
        })

        if (targetOpportunity && !targetOpportunity.deletedAt) {
          await tx.opportunity.update({
            where: { id: targetOpportunity.id },
            data: {
              deletedAt: new Date(),
              status: 'CLOSED' as any,
              metadata: {
                ...((targetOpportunity.metadata as Record<string, unknown> | null) ?? {}),
                deleteRequest: {
                  status: 'APPROVED',
                  ticketId,
                  approvedAt: new Date().toISOString(),
                  approvedById: adminId,
                },
              },
            },
          })

          await tx.auditLog.create({
            data: {
              userId: adminId,
              action: 'DELETE' as any,
              module: 'opportunities',
              entityType: 'OPPORTUNITY',
              entityId: targetOpportunity.id,
              before: { status: targetOpportunity.status, source: 'support_ticket', ticketId },
              after: { status: 'CLOSED' },
            },
          })

          const recipientId = targetOpportunity.postedById || updatedTicket.creator?.id
          if (recipientId) {
            await tx.notification.create({
              data: {
                recipientId,
                senderId: adminId,
                type: 'ADMIN_NOTICE' as any,
                channel: 'IN_APP' as any,
                title: 'Job deletion approved',
                body: `Your request to delete "${targetOpportunity.title}" was approved by admin.`,
                data: { category: 'OPPORTUNITY_DELETION', ticketId, opportunityId: targetOpportunity.id },
              },
            })
          }
        }
      }

      if (
        ticket.category === 'OPPORTUNITY_DELETION' &&
        deleteOpportunityId &&
        updateData.status === 'CLOSED'
      ) {
        const targetOpportunity = await tx.opportunity.findUnique({
          where: { id: deleteOpportunityId },
          select: { id: true, title: true, metadata: true, postedById: true },
        })

        if (targetOpportunity) {
          await tx.opportunity.update({
            where: { id: targetOpportunity.id },
            data: {
              metadata: {
                ...((targetOpportunity.metadata as Record<string, unknown> | null) ?? {}),
                deleteRequest: {
                  status: 'DECLINED',
                  ticketId,
                  declinedAt: new Date().toISOString(),
                  declinedById: adminId,
                },
              },
            },
          })

          const recipientId = targetOpportunity.postedById || updatedTicket.creator?.id
          if (recipientId) {
            await tx.notification.create({
              data: {
                recipientId,
                senderId: adminId,
                type: 'ADMIN_NOTICE' as any,
                channel: 'IN_APP' as any,
                title: 'Job deletion declined',
                body: `Your request to delete "${targetOpportunity.title}" was declined by admin.`,
                data: { category: 'OPPORTUNITY_DELETION', ticketId, opportunityId: targetOpportunity.id },
              },
            })
          }
        }
      }

      return updatedTicket
    })
  }
}
