import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common'
import { PrismaService } from '@/database/prisma.service'

const DRIVE_INCLUDE = {
  company: { select: { id: true, name: true, logoUrl: true, industry: { select: { name: true } } } },
  institutes: {
    include: {
      institute: { select: { id: true, name: true, logoUrl: true, city: true, state: true } },
    },
  },
  opportunities: {
    include: {
      opportunity: { select: { id: true, title: true, type: true, status: true, applicationCount: true } },
    },
  },
  _count: { select: { registrations: true } },
}

type DriveApprovalStatus = 'PENDING' | 'APPROVED' | 'DECLINED'

@Injectable()
export class CampusDrivesService {
  constructor(private readonly prisma: PrismaService) {}

  private getDriveApprovalMetadata(drive: any): {
    approvalStatus: DriveApprovalStatus
    approvalReason: string | null
    approvedAt: string | null
    approvedById: string | null
  } {
    const metadata =
      drive?.metadata && typeof drive.metadata === 'object' && !Array.isArray(drive.metadata)
        ? (drive.metadata as Record<string, unknown>)
        : {}

    const approval =
      metadata.approval && typeof metadata.approval === 'object' && !Array.isArray(metadata.approval)
        ? (metadata.approval as Record<string, unknown>)
        : {}

    const rawStatus = String(approval.status ?? '').toUpperCase()
    const approvalStatus: DriveApprovalStatus =
      rawStatus === 'APPROVED' || rawStatus === 'DECLINED' ? (rawStatus as DriveApprovalStatus) : 'PENDING'

    return {
      approvalStatus,
      approvalReason: approval.reason ? String(approval.reason) : null,
      approvedAt: approval.approvedAt ? String(approval.approvedAt) : null,
      approvedById: approval.approvedById ? String(approval.approvedById) : null,
    }
  }

  private normalizeDrive(drive: any) {
    const approval = this.getDriveApprovalMetadata(drive)
    return {
      ...drive,
      approvalStatus: approval.approvalStatus,
      approvalReason: approval.approvalReason,
      approvedAt: approval.approvedAt,
      approvedById: approval.approvedById,
      isPublished: approval.approvalStatus === 'APPROVED',
    }
  }

  private paginate<T>(rows: T[], page?: number, limit?: number) {
    const safePage = Math.max(1, Number(page) || 1)
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20))
    const total = rows.length
    const totalPages = Math.max(1, Math.ceil(total / safeLimit))
    const data = rows.slice((safePage - 1) * safeLimit, safePage * safeLimit)

    return {
      data,
      meta: { total, page: safePage, limit: safeLimit, totalPages },
    }
  }

  private async resolveInstituteId(userId: string) {
    const profile = await this.prisma.instituteProfile.findUnique({
      where: { userId },
      select: { instituteId: true },
    })

    if (!profile?.instituteId) {
      throw new ForbiddenException('No institute associated with this user')
    }

    return profile.instituteId
  }

  private async resolveEmployerCompanyIds(userId: string) {
    const memberships = await this.prisma.employerProfile.findMany({
      where: { userId },
      select: { companyId: true },
    })

    const companyIds = memberships.map((membership) => membership.companyId).filter(Boolean)
    if (companyIds.length === 0) {
      throw new ForbiddenException('No company associated with this user')
    }

    return companyIds
  }

  private async ensureDriveViewerAccess(driveId: string, userId: string, role: string) {
    const normalizedRole = String(role ?? '').toUpperCase()
    const drive = await this.prisma.campusDrive.findUnique({
      where: { id: driveId },
      include: {
        company: { include: { employerProfiles: { where: { userId } } } },
        institutes: { where: { institute: { instituteProfiles: { some: { userId } } } } },
        opportunities: { select: { opportunityId: true } },
      },
    })

    if (!drive) throw new NotFoundException('Campus drive not found')

    if (['ADMIN', 'SUPER_ADMIN'].includes(normalizedRole)) {
      return drive
    }

    if (['EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER', 'RECRUITER'].includes(normalizedRole)) {
      if (drive.company?.employerProfiles?.length) return drive
      throw new ForbiddenException('Access denied')
    }

    if (['TPO', 'PLACEMENT_OFFICER', 'INSTITUTE_ADMIN'].includes(normalizedRole)) {
      if (drive.institutes?.length || this.normalizeDrive(drive).approvalStatus === 'APPROVED') return drive
      throw new ForbiddenException('Access denied')
    }

    throw new ForbiddenException('Access denied')
  }

  async findAllPublic(filters: {
    page?: number
    limit?: number
    instituteId?: string
    companyId?: string
    status?: string
    upcoming?: boolean
  }) {
    const { instituteId, companyId, status, upcoming } = filters
    const where: any = {}
    if (instituteId) where.institutes = { some: { instituteId } }
    if (companyId) where.companyId = companyId
    if (status) where.status = status
    if (upcoming) where.driveDate = { gte: new Date() }

    const drives = await this.prisma.campusDrive.findMany({
      where,
      include: DRIVE_INCLUDE,
      orderBy: { driveDate: 'asc' },
    })

    const published = drives
      .map((drive) => this.normalizeDrive(drive))
      .filter((drive) => drive.approvalStatus === 'APPROVED')

    return this.paginate(published, filters.page, filters.limit)
  }

  async findOnePublic(id: string) {
    const drive = await this.prisma.campusDrive.findUnique({
      where: { id },
      include: DRIVE_INCLUDE,
    })
    if (!drive) throw new NotFoundException('Campus drive not found')

    const normalized = this.normalizeDrive(drive)
    if (normalized.approvalStatus !== 'APPROVED') {
      throw new NotFoundException('Campus drive not found')
    }

    return normalized
  }

  async findEmployerDrives(
    userId: string,
    filters: {
      page?: number
      limit?: number
      approvalStatus?: string
      status?: string
    }
  ) {
    const companyIds = await this.resolveEmployerCompanyIds(userId)
    const drives = await this.prisma.campusDrive.findMany({
      where: {
        companyId: { in: companyIds },
        ...(filters.status ? { status: filters.status } : {}),
      },
      include: DRIVE_INCLUDE,
      orderBy: [{ createdAt: 'desc' }, { driveDate: 'asc' }],
    })

    const rows = drives
      .map((drive) => this.normalizeDrive(drive))
      .filter((drive) => {
        if (!filters.approvalStatus) return true
        return drive.approvalStatus === String(filters.approvalStatus).toUpperCase()
      })

    return this.paginate(rows, filters.page, filters.limit)
  }

  async findAdminRequests(filters: {
    page?: number
    limit?: number
    approvalStatus?: string
    status?: string
    companyId?: string
  }) {
    const drives = await this.prisma.campusDrive.findMany({
      where: {
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.companyId ? { companyId: filters.companyId } : {}),
      },
      include: DRIVE_INCLUDE,
      orderBy: [{ createdAt: 'desc' }, { driveDate: 'asc' }],
    })

    const rows = drives
      .map((drive) => this.normalizeDrive(drive))
      .filter((drive) => {
        if (!filters.approvalStatus) return true
        return drive.approvalStatus === String(filters.approvalStatus).toUpperCase()
      })

    return this.paginate(rows, filters.page, filters.limit)
  }

  async findInstituteApprovedDrives(
    userId: string,
    filters: {
      page?: number
      limit?: number
      status?: string
      upcoming?: boolean
    }
  ) {
    await this.resolveInstituteId(userId)
    const drives = await this.prisma.campusDrive.findMany({
      where: {
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.upcoming ? { driveDate: { gte: new Date() } } : {}),
      },
      include: DRIVE_INCLUDE,
      orderBy: { driveDate: 'asc' },
    })

    const rows = drives
      .map((drive) => this.normalizeDrive(drive))
      .filter((drive) => drive.approvalStatus === 'APPROVED')

    return this.paginate(rows, filters.page, filters.limit)
  }

  async getDriveParticipants(driveId: string, userId: string, role: string) {
    const drive = await this.ensureDriveViewerAccess(driveId, userId, role)

    const opportunityIds = drive.opportunities.map((item) => item.opportunityId)
    const registrations = await this.prisma.driveRegistration.findMany({
      where: { driveId },
      orderBy: { registeredAt: 'desc' },
      include: {
        candidate: {
          include: {
            user: { select: { email: true } },
            applications: opportunityIds.length
              ? {
                  where: { opportunityId: { in: opportunityIds } },
                  select: {
                    id: true,
                    status: true,
                    createdAt: true,
                    opportunity: { select: { id: true, title: true } },
                  },
                  orderBy: { createdAt: 'desc' },
                }
              : false,
          },
        },
      },
    })

    return {
      drive: this.normalizeDrive(drive),
      data: registrations.map((registration) => ({
        id: registration.id,
        status: registration.status,
        isEligible: registration.isEligible,
        ineligibleReason: registration.ineligibleReason,
        registeredAt: registration.registeredAt,
        updatedAt: registration.updatedAt,
        candidate: {
          id: registration.candidate.id,
          firstName: registration.candidate.firstName,
          lastName: registration.candidate.lastName,
          displayName: registration.candidate.displayName,
          email: registration.candidate.user?.email ?? null,
          phone: registration.candidate.phone ?? null,
          studentId: registration.candidate.studentId ?? null,
        },
        applications: Array.isArray(registration.candidate.applications)
          ? registration.candidate.applications
          : [],
      })),
      meta: {
        totalParticipants: registrations.length,
        totalApplications: registrations.reduce((sum, registration) => {
          const applicationCount = Array.isArray(registration.candidate.applications)
            ? registration.candidate.applications.length
            : 0
          return sum + applicationCount
        }, 0),
      },
    }
  }

  async create(
    userId: string,
    data: {
      companyId: string
      opportunityId?: string
      instituteIds?: string[]
      title: string
      driveDate: string
      registrationDeadline?: string
      eligibilityCriteria?: Record<string, unknown>
      branchesAllowed?: string[]
      passoutYears?: number[]
      venue?: string
      description?: string
    }
  ) {
    const [employer, instituteMember, company] = await Promise.all([
      this.prisma.employerProfile.findFirst({
        where: { userId, companyId: data.companyId },
      }),
      this.prisma.instituteProfile.findUnique({
        where: { userId },
        select: { instituteId: true },
      }),
      this.prisma.company.findUnique({
        where: { id: data.companyId },
        select: { id: true },
      }),
    ])

    if (!company) {
      throw new NotFoundException('Company not found')
    }

    const driveDate = new Date(data.driveDate)
    if (Number.isNaN(driveDate.getTime())) {
      throw new BadRequestException('Invalid drive date')
    }

    const registrationDeadline = data.registrationDeadline
      ? new Date(data.registrationDeadline)
      : undefined

    if (registrationDeadline && Number.isNaN(registrationDeadline.getTime())) {
      throw new BadRequestException('Invalid registration deadline')
    }

    if (registrationDeadline && registrationDeadline.getTime() > driveDate.getTime()) {
      throw new BadRequestException('Registration deadline must be on or before the drive date')
    }

    if (!employer && !instituteMember) {
      throw new ForbiddenException('You do not have access to create this campus drive')
    }

    const requestedInstituteIds = Array.from(
      new Set(
        (Array.isArray(data.instituteIds) ? data.instituteIds : [])
          .map((item) => String(item ?? '').trim())
          .filter(Boolean)
      )
    )

    const linkedInstituteIds = Array.from(
      new Set([
        ...(instituteMember?.instituteId ? [instituteMember.instituteId] : []),
        ...requestedInstituteIds,
      ])
    )

    if (employer && linkedInstituteIds.length === 0) {
      throw new BadRequestException('Please select at least one institute for this campus drive')
    }

    if (linkedInstituteIds.length > 0) {
      const institutesCount = await this.prisma.institute.count({
        where: { id: { in: linkedInstituteIds } },
      })

      if (institutesCount !== linkedInstituteIds.length) {
        throw new BadRequestException('One or more selected institutes are invalid')
      }
    }

    const created = await this.prisma.campusDrive.create({
      data: {
        companyId: data.companyId,
        title: data.title,
        driveDate,
        registrationDeadline,
        eligibilityCriteria: (data.eligibilityCriteria ?? {}) as any,
        branchesAllowed: data.branchesAllowed ?? [],
        passoutYears: data.passoutYears ?? [],
        venueDetails: data.venue ? { address: data.venue } : undefined,
        description: data.description,
        status: 'UPCOMING',
        metadata: {
          approval: {
            status: 'PENDING',
            requestedAt: new Date().toISOString(),
            requestedById: userId,
          },
        },
        institutes: linkedInstituteIds.length > 0
          ? {
              create: linkedInstituteIds.map((instituteId) => ({
                instituteId,
                isConfirmed: instituteMember?.instituteId === instituteId,
                confirmedAt: instituteMember?.instituteId === instituteId ? new Date() : undefined,
              })),
            }
          : undefined,
        opportunities: data.opportunityId
          ? {
              create: {
                opportunityId: data.opportunityId,
              },
            }
          : undefined,
      },
      include: DRIVE_INCLUDE,
    })

    return this.normalizeDrive(created)
  }

  async update(
    id: string,
    userId: string,
    data: {
      title?: string
      driveDate?: string
      registrationDeadline?: string
      instituteIds?: string[]
      venue?: string
      description?: string
    }
  ) {
    const drive = await this.prisma.campusDrive.findUnique({
      where: { id },
      include: {
        company: { include: { employerProfiles: { where: { userId } } } },
        institutes: { select: { instituteId: true } },
      },
    })

    if (!drive) throw new NotFoundException('Campus drive not found')

    const hasAccess = drive.company.employerProfiles.length > 0
    if (!hasAccess) throw new ForbiddenException('Access denied')

    const normalized = this.normalizeDrive(drive)
    if (normalized.approvalStatus === 'APPROVED') {
      throw new BadRequestException('Approved campus drives cannot be edited from this page')
    }

    const nextTitle = String(data.title ?? drive.title ?? '').trim()
    if (!nextTitle) {
      throw new BadRequestException('Drive title is required')
    }

    const driveDate = data.driveDate ? new Date(data.driveDate) : drive.driveDate
    if (Number.isNaN(driveDate.getTime())) {
      throw new BadRequestException('Invalid drive date')
    }

    const registrationDeadline = data.registrationDeadline
      ? new Date(data.registrationDeadline)
      : data.registrationDeadline === ''
        ? null
        : drive.registrationDeadline

    if (registrationDeadline && Number.isNaN(registrationDeadline.getTime())) {
      throw new BadRequestException('Invalid registration deadline')
    }

    if (registrationDeadline && registrationDeadline.getTime() > driveDate.getTime()) {
      throw new BadRequestException('Registration deadline must be on or before the drive date')
    }

    const requestedInstituteIds = Array.from(
      new Set(
        (Array.isArray(data.instituteIds) ? data.instituteIds : [])
          .map((item) => String(item ?? '').trim())
          .filter(Boolean)
      )
    )

    if (requestedInstituteIds.length === 0) {
      throw new BadRequestException('Please select at least one institute for this campus drive')
    }

    const institutesCount = await this.prisma.institute.count({
      where: { id: { in: requestedInstituteIds } },
    })

    if (institutesCount !== requestedInstituteIds.length) {
      throw new BadRequestException('One or more selected institutes are invalid')
    }

    const currentMetadata =
      drive.metadata && typeof drive.metadata === 'object' && !Array.isArray(drive.metadata)
        ? { ...(drive.metadata as Record<string, unknown>) }
        : {}

    const existingApproval =
      currentMetadata.approval &&
      typeof currentMetadata.approval === 'object' &&
      !Array.isArray(currentMetadata.approval)
        ? { ...(currentMetadata.approval as Record<string, unknown>) }
        : {}

    const updated = await this.prisma.campusDrive.update({
      where: { id },
      data: {
        title: nextTitle,
        driveDate,
        registrationDeadline,
        description: typeof data.description === 'string' ? data.description.trim() || null : drive.description,
        venueDetails:
          typeof data.venue === 'string'
            ? data.venue.trim()
              ? { address: data.venue.trim() }
              : null
            : drive.venueDetails,
        metadata: {
          ...currentMetadata,
          approval: {
            ...existingApproval,
            status: 'PENDING',
            reason: null,
            approvedAt: null,
            approvedById: null,
            requestedAt: new Date().toISOString(),
            requestedById: userId,
          },
        } as any,
        institutes: {
          deleteMany: {},
          create: requestedInstituteIds.map((instituteId) => ({
            instituteId,
            isConfirmed: false,
            confirmedAt: undefined,
          })),
        },
      },
      include: DRIVE_INCLUDE,
    })

    return this.normalizeDrive(updated)
  }

  async register(driveId: string, studentUserId: string) {
    const drive = await this.prisma.campusDrive.findUnique({ where: { id: driveId } })
    if (!drive) throw new NotFoundException('Campus drive not found')

    const normalized = this.normalizeDrive(drive)
    if (normalized.approvalStatus !== 'APPROVED') {
      throw new BadRequestException('This campus drive is not available yet')
    }

    if (drive.status !== 'UPCOMING' && drive.status !== 'REGISTRATION_OPEN') {
      throw new BadRequestException('Registration is closed for this drive')
    }
    if (drive.registrationDeadline && new Date() > drive.registrationDeadline) {
      throw new BadRequestException('Registration deadline has passed')
    }

    const candidate = await this.prisma.candidateProfile.findUnique({
      where: { userId: studentUserId },
    })
    if (!candidate) throw new NotFoundException('Candidate profile not found')

    const existing = await this.prisma.driveRegistration.findFirst({
      where: { driveId, candidateId: candidate.id },
    })
    if (existing) throw new BadRequestException('Already applied for this campus drive')

    return this.prisma.$transaction(async (tx) => {
      const reg = await tx.driveRegistration.create({
        data: { driveId, candidateId: candidate.id },
      })
      await tx.campusDrive.update({
        where: { id: driveId },
        data: { totalRegistered: { increment: 1 } },
      })
      return reg
    })
  }

  async reviewDrive(id: string, approved: boolean, reason: string | undefined, adminId: string) {
    const drive = await this.prisma.campusDrive.findUnique({ where: { id } })
    if (!drive) throw new NotFoundException('Campus drive not found')

    const currentMetadata =
      drive.metadata && typeof drive.metadata === 'object' && !Array.isArray(drive.metadata)
        ? { ...(drive.metadata as Record<string, unknown>) }
        : {}

    const existingApproval =
      currentMetadata.approval &&
      typeof currentMetadata.approval === 'object' &&
      !Array.isArray(currentMetadata.approval)
        ? { ...(currentMetadata.approval as Record<string, unknown>) }
        : {}

    const reviewed = await this.prisma.campusDrive.update({
      where: { id },
      data: {
        metadata: {
          ...currentMetadata,
          approval: {
            ...existingApproval,
            status: approved ? 'APPROVED' : 'DECLINED',
            reason: reason?.trim() || null,
            approvedAt: new Date().toISOString(),
            approvedById: adminId,
          },
        } as any,
      },
      include: DRIVE_INCLUDE,
    })

    return this.normalizeDrive(reviewed)
  }

  async updateStatus(id: string, status: string, userId: string) {
    const drive = await this.prisma.campusDrive.findUnique({
      where: { id },
      include: {
        company: { include: { employerProfiles: { where: { userId } } } },
      },
    })
    if (!drive) throw new NotFoundException('Campus drive not found')

    const hasAccess = drive.company.employerProfiles.length > 0
    if (!hasAccess) throw new ForbiddenException('Access denied')

    const normalized = this.normalizeDrive(drive)
    if (normalized.approvalStatus !== 'APPROVED') {
      throw new BadRequestException('Only approved campus drives can be updated')
    }

    const updated = await this.prisma.campusDrive.update({
      where: { id },
      data: { status: status as any },
      include: DRIVE_INCLUDE,
    })

    return this.normalizeDrive(updated)
  }
}
