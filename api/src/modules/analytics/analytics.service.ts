import { Injectable, ForbiddenException } from '@nestjs/common'
import { PrismaService } from '@/database/prisma.service'

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getCandidateAnalytics(userId: string) {
    const [
      totalApplications,
      byStatus,
      recentApplications,
      bookmarksCount,
    ] = await Promise.all([
      this.prisma.application.count({ where: { candidate: { userId } } }),
      this.prisma.application.groupBy({
        by: ['status'],
        where: { candidate: { userId } },
        _count: { status: true },
      }),
      this.prisma.application.findMany({
        where: { candidate: { userId } },
        include: {
          opportunity: {
            select: {
              title: true,
              type: true,
              company: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      this.prisma.savedJob.count({ where: { candidate: { userId } } }),
    ])

    return {
      totalApplications,
      applicationsByStatus: Object.fromEntries(
        byStatus.map((b) => [b.status, b._count.status])
      ),
      recentApplications,
      profileViews: 0,
      bookmarksCount,
    }
  }

  async getEmployerAnalytics(userId: string) {
    const employer = await this.prisma.employerProfile.findFirst({
      where: { userId },
      select: { companyId: true },
    })
    if (!employer) throw new ForbiddenException('No company associated with this user')

    const companyId = employer.companyId

    const [
      totalOpportunities,
      activeOpportunities,
      totalApplications,
      applicationsByStatus,
      topOpportunities,
      applicationsByDay,
    ] = await Promise.all([
      this.prisma.opportunity.count({ where: { companyId, deletedAt: null } }),
      this.prisma.opportunity.count({ where: { companyId, status: 'ACTIVE', deletedAt: null } }),
      this.prisma.application.count({
        where: { opportunity: { companyId } },
      }),
      this.prisma.application.groupBy({
        by: ['status'],
        where: { opportunity: { companyId } },
        _count: { status: true },
      }),
      this.prisma.opportunity.findMany({
        where: { companyId, deletedAt: null },
        orderBy: { applicationCount: 'desc' },
        take: 5,
        select: {
          id: true,
          slug: true,
          title: true,
          type: true,
          applicationCount: true,
          viewCount: true,
          status: true,
          applicationDeadline: true,
        },
      }),
      this.prisma.application.findMany({
        where: {
          opportunity: { companyId },
          createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
        },
        select: { createdAt: true },
        orderBy: { createdAt: 'asc' },
      }),
    ])

    return {
      totalOpportunities,
      activeOpportunities,
      totalApplications,
      applicationsByStatus: Object.fromEntries(
        applicationsByStatus.map((b) => [b.status, b._count.status])
      ),
      topOpportunities,
      applicationsByDay: this.groupByDay(applicationsByDay.map((a) => a.createdAt)),
    }
  }

  async getInstituteAnalytics(userId: string) {
    const instituteProfile = await this.prisma.instituteProfile.findFirst({
      where: { userId },
      select: { instituteId: true },
    })
    if (!instituteProfile) throw new ForbiddenException('No institute associated with this user')

    const instituteId = instituteProfile.instituteId

    const [totalStudents, campusDrivesCount, upcomingDrives] = await Promise.all([
      this.prisma.candidateProfile.count({ where: { instituteId } }),
      this.prisma.campusDrive.count({ where: { institutes: { some: { instituteId } } } }),
      this.prisma.campusDrive.findMany({
        where: {
          institutes: { some: { instituteId } },
          driveDate: { gte: new Date() },
          status: 'UPCOMING',
        },
        include: { company: { select: { name: true, logoUrl: true } } },
        orderBy: { driveDate: 'asc' },
        take: 5,
      }),
    ])

    return {
      totalStudents,
      placedStudents: 0,
      placementRate: 0,
      campusDrives: campusDrivesCount,
      upcomingDrives,
    }
  }

  private groupByDay(dates: Date[]): Record<string, number> {
    return dates.reduce(
      (acc, date) => {
        const key = date.toISOString().split('T')[0]
        acc[key] = (acc[key] ?? 0) + 1
        return acc
      },
      {} as Record<string, number>
    )
  }
}
