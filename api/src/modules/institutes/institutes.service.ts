import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common'
import { PrismaService } from '@/database/prisma.service'
import { UserRole, UserStatus } from '@prisma/client'
import { UploadService } from '@/modules/upload/upload.service'
import { EmailService } from '@/common/services/email.service'
import { ConfigService } from '@nestjs/config'
import * as bcrypt from 'bcryptjs'
import { randomUUID } from 'crypto'

@Injectable()
export class InstitutesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadService: UploadService,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService,
  ) {}

  private readonly instituteRoles = new Set(['TPO', 'PLACEMENT_OFFICER', 'INSTITUTE_ADMIN'])

  private normalizeText(value?: string | null) {
    return String(value ?? '').trim().toLowerCase()
  }

  private extractDomain(value?: string | null) {
    const source = String(value ?? '').trim().toLowerCase()
    if (!source) return ''

    const normalized = source.includes('://') ? source : `https://${source}`

    try {
      const host = new URL(normalized).hostname.toLowerCase()
      return host.startsWith('www.') ? host.slice(4) : host
    } catch {
      const rawDomain = source.includes('@') ? source.split('@').pop() ?? '' : source
      return rawDomain.replace(/^www\./, '').trim()
    }
  }

  private formatLpa(value?: number | null) {
    if (!value || Number.isNaN(value)) return null
    return `${(value / 100000).toFixed(value >= 1000000 ? 1 : 2).replace(/\.00$/, '')} LPA`
  }

  private generateStudentPassword(length = 10) {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#'
    return Array.from({ length }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('')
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

  private async resolveMyInstitute(userId: string) {
    const profile = await this.prisma.instituteProfile.findFirst({
      where: { userId },
      include: {
        institute: {
          include: {
            _count: { select: { students: true, instituteDrives: true } },
          },
        },
      },
    })

    if (profile) return profile.institute

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true },
    })

    if (!user?.email) {
      throw new NotFoundException('No institute associated with this user')
    }

    const emailDomain = this.extractDomain(user.email)
    const fallbackInstitute = await this.prisma.institute.findFirst({
      where: {
        deletedAt: null,
        OR: [
          {
            contactEmail: { equals: user.email, mode: 'insensitive' },
          },
          ...(emailDomain
            ? [
                {
                  contactEmail: {
                    endsWith: `@${emailDomain}`,
                    mode: 'insensitive' as const,
                  },
                },
              ]
            : []),
        ],
      },
      include: {
        _count: { select: { students: true, instituteDrives: true } },
      },
    })

    if (!fallbackInstitute) {
      const institutes = await this.prisma.institute.findMany({
        where: { deletedAt: null },
        include: {
          _count: { select: { students: true, instituteDrives: true } },
        },
      })

      const domainMatches = institutes.filter((institute) => {
        const contactDomain = this.extractDomain(institute.contactEmail)
        const websiteDomain = this.extractDomain(institute.websiteUrl)
        return Boolean(emailDomain) && (contactDomain === emailDomain || websiteDomain === emailDomain)
      })

      if (domainMatches.length !== 1) {
        throw new NotFoundException('No institute associated with this user')
      }

      if (this.instituteRoles.has(user.role)) {
        await this.prisma.instituteProfile.upsert({
          where: { userId },
          update: { instituteId: domainMatches[0].id },
          create: {
            userId,
            instituteId: domainMatches[0].id,
          },
        })
      }

      return domainMatches[0]
    }

    if (this.instituteRoles.has(user.role)) {
      await this.prisma.instituteProfile.upsert({
        where: { userId },
        update: { instituteId: fallbackInstitute.id },
        create: {
          userId,
          instituteId: fallbackInstitute.id,
        },
      })
    }

    return fallbackInstitute
  }

  private async getInstituteStudentRows(instituteId: string) {
    const placedStatuses = ['OFFER_ACCEPTED', 'HIRED']

    const profiles = await this.prisma.candidateProfile.findMany({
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
        currentLocation: true,
        user: { select: { email: true, lastLoginAt: true } },
        education: {
          orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
          take: 1,
          select: {
            instituteName: true,
            degree: true,
            fieldOfStudy: true,
            grade: true,
          },
        },
        applications: {
          orderBy: { updatedAt: 'desc' },
          select: {
            id: true,
            status: true,
            opportunity: {
              select: {
                id: true,
                title: true,
                company: { select: { id: true, name: true } },
              },
            },
            offers: {
              orderBy: { createdAt: 'desc' },
              take: 1,
              select: {
                ctc: true,
                status: true,
                acceptedAt: true,
                createdAt: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return profiles.map((profile) => {
      const latestEducation = profile.education[0]
      const placedApplication = profile.applications.find((application) =>
        placedStatuses.includes(application.status)
      )
      const latestOffer = placedApplication?.offers?.[0]
      const ctcValue = latestOffer?.ctc ? Number(latestOffer.ctc) : null
      const placementStatus = placedApplication
        ? 'PLACED'
        : profile.user.lastLoginAt
          ? 'ACTIVE'
          : 'SEEKING'
      const fullName =
        profile.displayName ||
        [profile.firstName, profile.lastName].filter(Boolean).join(' ') ||
        profile.user.email

      return {
        id: profile.id,
        name: fullName,
        email: profile.user.email,
        rollNo: profile.studentId || '-',
        dept: latestEducation?.fieldOfStudy || latestEducation?.degree || 'Unassigned',
        degree: latestEducation?.degree || '',
        year: this.deriveStudentYear(profile.graduationYear, profile.batchYear),
        graduationYear: profile.graduationYear,
        cgpa: latestEducation?.grade || '',
        status: placementStatus,
        company: placedApplication?.opportunity.company?.name || '',
        role: placedApplication?.opportunity.title || '',
        package: this.formatLpa(ctcValue) || '',
        packageValue: ctcValue,
        offerDate:
          latestOffer?.acceptedAt?.toISOString() ||
          latestOffer?.createdAt?.toISOString() ||
          null,
        location: profile.currentLocation || '',
      }
    })
  }

  async findAll(filters: { page?: number; limit?: number; search?: string }) {
    const page = Math.max(1, Number(filters.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20))
    const { search } = filters
    const where: any = { deletedAt: null, verificationStatus: 'VERIFIED' }
    if (search) where.name = { contains: search, mode: 'insensitive' }

    const [data, total] = await Promise.all([
      this.prisma.institute.findMany({
        where,
        select: {
          id: true,
          name: true,
          slug: true,
          logoUrl: true,
          city: true,
          state: true,
          instituteType: true,
          nirfRanking: true,
          verificationStatus: true,
          _count: { select: { students: true } },
        },
        orderBy: { name: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.institute.count({ where }),
    ])

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async findOne(slug: string) {
    const institute = await this.prisma.institute.findUnique({
      where: { slug },
      include: {
        instituteDrives: {
          include: {
            drive: {
              include: { company: { select: { name: true, logoUrl: true } } },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
        _count: { select: { students: true, instituteDrives: true } },
      },
    })
    if (!institute) throw new NotFoundException('Institute not found')
    return institute
  }

  async getMyInstitute(userId: string) {
    return this.resolveMyInstitute(userId)
  }

  async updateMyInstitute(userId: string, body: Record<string, unknown>) {
    const institute = await this.resolveMyInstitute(userId)

    const metadata = institute?.metadata && typeof institute.metadata === 'object'
      ? { ...(institute.metadata as Record<string, unknown>) }
      : {}

    const trim = (value: unknown) => String(value ?? '').trim()
    const toNullable = (value: unknown) => {
      const normalized = trim(value)
      return normalized || null
    }
    const toNullableInt = (value: unknown) => {
      const normalized = trim(value)
      if (!normalized) return null
      const parsed = Number.parseInt(normalized, 10)
      return Number.isNaN(parsed) ? null : parsed
    }

    const mergedMetadata = {
      ...metadata,
      ...(body.nirfRank !== undefined && { nirfRank: toNullable(body.nirfRank) }),
      ...(body.departmentCount !== undefined && { departmentCount: toNullableInt(body.departmentCount) }),
      ...(body.tpoName !== undefined && { tpoName: toNullable(body.tpoName) }),
      ...(body.tpoEmail !== undefined && { tpoEmail: toNullable(body.tpoEmail) }),
      ...(body.tpoPhone !== undefined && { tpoPhone: toNullable(body.tpoPhone) }),
    }

    return this.prisma.institute.update({
      where: { id: institute.id },
      data: {
        ...(body.name !== undefined && { name: toNullable(body.name) ?? institute.name }),
        ...(body.shortName !== undefined && { shortName: toNullable(body.shortName) }),
        ...(body.type !== undefined && { instituteType: toNullable(body.type) ?? institute.instituteType }),
        ...(body.established !== undefined && { establishedYear: toNullableInt(body.established) }),
        ...(body.naac !== undefined && { naacGrade: toNullable(body.naac) }),
        ...(body.affiliation !== undefined && { affiliatedTo: toNullable(body.affiliation) }),
        ...(body.address !== undefined && { addressLine1: toNullable(body.address) }),
        ...(body.city !== undefined && { city: toNullable(body.city) }),
        ...(body.state !== undefined && { state: toNullable(body.state) }),
        ...(body.phone !== undefined && { contactPhone: toNullable(body.phone) }),
        ...(body.email !== undefined && { contactEmail: toNullable(body.email) }),
        ...(body.website !== undefined && { websiteUrl: toNullable(body.website) }),
        ...(body.totalStudents !== undefined && { totalStudents: toNullableInt(body.totalStudents) }),
        ...(body.about !== undefined && { description: toNullable(body.about) }),
        ...(Object.keys(mergedMetadata).length > 0 && { metadata: mergedMetadata as any }),
      },
    })
  }

  async getStudents(
    instituteId: string,
    userId: string,
    filters: { page?: number; limit?: number; branch?: string; placementStatus?: string }
  ) {
    await this.verifyMembership(userId, instituteId)

    const page = Math.max(1, Number(filters.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20))
    const rows = await this.getInstituteStudentRows(instituteId)

    const filteredRows = rows.filter((row) => {
      const matchesBranch = !filters.branch || this.normalizeText(row.dept).includes(this.normalizeText(filters.branch))
      const matchesPlacementStatus = !filters.placementStatus || this.normalizeText(row.status) === this.normalizeText(filters.placementStatus)
      return matchesBranch && matchesPlacementStatus
    })

    const total = filteredRows.length
    const data = filteredRows.slice((page - 1) * limit, page * limit)

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async getPlacementStats(instituteId: string, userId: string) {
    await this.verifyMembership(userId, instituteId)

    const rows = await this.getInstituteStudentRows(instituteId)
    const total = rows.length
    const placedRows = rows.filter((row) => row.status === 'PLACED')
    const placed = placedRows.length
    const unplaced = Math.max(0, total - placed)
    const placementRate = total > 0 ? Number(((placed / total) * 100).toFixed(1)) : 0

    const byBranch = rows.reduce((acc, row) => {
      const branch = row.dept || 'Unassigned'
      const current = acc[branch] ?? { total: 0, placed: 0 }
      current.total += 1
      if (row.status === 'PLACED') current.placed += 1
      acc[branch] = current
      return acc
    }, {} as Record<string, { total: number; placed: number }>)

    const packageValues = placedRows
      .map((row) => row.packageValue)
      .filter((value): value is number => typeof value === 'number' && !Number.isNaN(value))

    const highestPackageValue = packageValues.length > 0 ? Math.max(...packageValues) : null
    const avgPackageValue = packageValues.length > 0
      ? packageValues.reduce((sum, value) => sum + value, 0) / packageValues.length
      : null

    const companiesVisited = new Set(placedRows.map((row) => row.company).filter(Boolean)).size

    return {
      total,
      placed,
      unplaced,
      placementRate,
      byBranch,
      highestPackageLPA: highestPackageValue ? Number((highestPackageValue / 100000).toFixed(1)) : null,
      avgPackageLPA: avgPackageValue ? Number((avgPackageValue / 100000).toFixed(1)) : null,
      companiesVisited,
      records: rows,
    }
  }

  async getInstituteCompanies(instituteId: string, userId: string) {
    await this.verifyMembership(userId, instituteId)

    const activeOpportunities = await this.prisma.opportunity.findMany({
      where: {
        status: 'ACTIVE',
        deletedAt: null,
        company: {
          is: {
            deletedAt: null,
            verificationStatus: 'VERIFIED',
          },
        },
      },
      select: {
        id: true,
        companyId: true,
        company: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
            websiteUrl: true,
            verificationStatus: true,
            slug: true,
            industry: { select: { name: true } },
          },
        },
      },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    })

    const companyMap = new Map<
      string,
      {
        id: string
        name: string
        slug?: string | null
        logoUrl: string | null
        websiteUrl: string | null
        verificationStatus: string | null
        industry: { name?: string | null } | null
        _count: { opportunities?: number }
      }
    >()

    for (const entry of activeOpportunities) {
      const company = entry.company
      if (!company?.id) continue

      const current = companyMap.get(company.id) ?? {
        id: company.id,
        name: company.name,
        slug: company.slug ?? null,
        logoUrl: company.logoUrl ?? null,
        websiteUrl: company.websiteUrl ?? null,
        verificationStatus: company.verificationStatus ?? null,
        industry: company.industry ?? null,
        _count: { opportunities: 0 },
      }

      current._count.opportunities = (current._count.opportunities ?? 0) + 1
      companyMap.set(company.id, current)
    }

    return Array.from(companyMap.values()).sort((a, b) => {
      const opportunitiesDiff = (b._count.opportunities ?? 0) - (a._count.opportunities ?? 0)
      if (opportunitiesDiff !== 0) return opportunitiesDiff
      return a.name.localeCompare(b.name)
    })
  }

  async getMyDepartments(userId: string) {
    const institute = await this.resolveMyInstitute(userId)
    return this.prisma.department.findMany({
      where: { instituteId: institute.id },
      orderBy: [{ isActive: 'desc' }, { createdAt: 'asc' }],
    })
  }

  async createStudent(userId: string, data: {
    name: string
    email: string
    rollNo?: string
    department?: string
    year?: string
    cgpa?: string
  }, resume?: Express.Multer.File) {
    const institute = await this.resolveMyInstitute(userId)
    const name = String(data.name ?? '').trim()
    const email = String(data.email ?? '').trim().toLowerCase()

    if (!name) throw new BadRequestException('Student name is required')
    if (!email) throw new BadRequestException('Student email is required')

    const existingUser = await this.prisma.user.findUnique({ where: { email } })
    if (existingUser) throw new BadRequestException('A user with this email already exists')

    const nameParts = name.split(/\s+/).filter(Boolean)
    const firstName = nameParts.shift() ?? name
    const lastName = nameParts.join(' ')
    const tempPassword = this.generateStudentPassword()
    const passwordHash = await bcrypt.hash(
      tempPassword,
      this.configService.get<number>('app.bcryptRounds', 12),
    )
    const currentYear = new Date().getFullYear()
    const graduationYear =
      data.year === 'Final'
        ? currentYear
        : data.year === 'Third'
          ? currentYear + 1
          : data.year === 'Second'
            ? currentYear + 2
            : data.year === 'First'
              ? currentYear + 3
              : null
    const startDate = new Date(`${currentYear}-01-01T00:00:00.000Z`)

    const result = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          role: UserRole.STUDENT,
          status: UserStatus.ACTIVE,
          emailVerified: true,
          firstName,
          lastName: lastName || null,
        },
      })

      const profile = await tx.candidateProfile.create({
        data: {
          userId: user.id,
          instituteId: institute.id,
          firstName,
          lastName: lastName || '',
          displayName: name,
          studentId: data.rollNo?.trim() || null,
          graduationYear,
          isOpenToWork: true,
        },
      })

      if (data.department?.trim() || data.cgpa?.trim()) {
        await tx.education.create({
          data: {
            candidateId: profile.id,
            instituteName: institute.name,
            degree: 'Student',
            fieldOfStudy: data.department?.trim() || 'General',
            grade: data.cgpa?.trim() || null,
            startDate,
            isCurrent: true,
          },
        })
      }

      return {
        userId: user.id,
        id: profile.id,
        name,
        email,
        rollNo: profile.studentId || '-',
        dept: data.department?.trim() || 'Unassigned',
        year: data.year?.trim() || this.deriveStudentYear(profile.graduationYear, profile.batchYear),
        cgpa: data.cgpa?.trim() || '',
        status: 'SEEKING',
        company: '',
        package: '',
      }
    })

    if (resume) {
      await this.uploadService.uploadResume(
        result.userId,
        resume.buffer,
        resume.mimetype,
        resume.originalname,
        `${name} Resume`,
      )
    }

    const setupToken = await this.prisma.passwordResetToken.create({
      data: {
        userId: result.userId,
        token: randomUUID(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
      select: { token: true },
    })

    const frontendUrl = this.configService.get('FRONTEND_URL', 'https://internship.interviewaxis.com')
    const setupUrl = `${frontendUrl}/auth/reset-password?token=${setupToken.token}&email=${encodeURIComponent(email)}`
    try {
      await this.emailService.sendStudentWelcomeEmail(email, name, setupUrl)
    } catch {}

    const { userId: _userId, ...studentRow } = result
    return studentRow
  }

  async createDepartment(userId: string, data: {
    name: string
    code?: string
    hodName?: string
    hodEmail?: string
  }) {
    const institute = await this.resolveMyInstitute(userId)
    if (!data.name?.trim()) throw new BadRequestException('Department name is required')

    return this.prisma.department.create({
      data: {
        instituteId: institute.id,
        name: data.name.trim(),
        code: data.code?.trim() || null,
        hodName: data.hodName?.trim() || null,
        hodEmail: data.hodEmail?.trim() || null,
      },
    })
  }

  async updateDepartment(userId: string, id: string, data: {
    name?: string
    code?: string
    hodName?: string
    hodEmail?: string
    isActive?: boolean
  }) {
    const institute = await this.resolveMyInstitute(userId)
    const department = await this.prisma.department.findFirst({
      where: { id, instituteId: institute.id },
    })
    if (!department) throw new NotFoundException('Department not found')

    return this.prisma.department.update({
      where: { id },
      data: {
        name: data.name?.trim() || department.name,
        code: data.code !== undefined ? (data.code?.trim() || null) : department.code,
        hodName: data.hodName !== undefined ? (data.hodName?.trim() || null) : department.hodName,
        hodEmail: data.hodEmail !== undefined ? (data.hodEmail?.trim() || null) : department.hodEmail,
        isActive: data.isActive ?? department.isActive,
      },
    })
  }

  async deleteDepartment(userId: string, id: string) {
    const institute = await this.resolveMyInstitute(userId)
    const department = await this.prisma.department.findFirst({
      where: { id, instituteId: institute.id },
    })
    if (!department) throw new NotFoundException('Department not found')

    await this.prisma.department.delete({ where: { id } })
    return { id }
  }

  private async verifyMembership(userId: string, instituteId: string) {
    const institute = await this.resolveMyInstitute(userId)
    if (institute.id !== instituteId) throw new ForbiddenException('Access denied')
  }
}
