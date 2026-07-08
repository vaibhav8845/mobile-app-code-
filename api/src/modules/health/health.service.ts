import { Injectable } from '@nestjs/common'
import { PrismaService } from '@/database/prisma.service'
import { InjectQueue } from '@nestjs/bull'
import { Queue } from 'bull'
import * as os from 'os'

@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue('notifications') private readonly notifQueue: Queue,
  ) {}

  async check() {
    const [dbStatus, redisStatus] = await Promise.all([
      this.checkDatabase(),
      this.checkRedis(),
    ])

    const allHealthy = dbStatus.status === 'up' && redisStatus.status === 'up'

    return {
      status: allHealthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV,
      version: process.env.npm_package_version ?? '1.0.0',
      services: {
        database: dbStatus,
        redis: redisStatus,
      },
      system: {
        platform: os.platform(),
        nodeVersion: process.version,
        memoryUsage: {
          heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
          heapTotal: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
          rss: Math.round(process.memoryUsage().rss / 1024 / 1024),
          unit: 'MB',
        },
      },
    }
  }

  private async checkDatabase(): Promise<{ status: 'up' | 'down'; latencyMs?: number; error?: string }> {
    const start = Date.now()
    try {
      await this.prisma.$queryRaw`SELECT 1`
      return { status: 'up', latencyMs: Date.now() - start }
    } catch (err: any) {
      return { status: 'down', error: err.message }
    }
  }

  private async checkRedis(): Promise<{ status: 'up' | 'down'; latencyMs?: number; error?: string }> {
    const start = Date.now()
    try {
      const clientPromise = this.notifQueue.client
      const client = await Promise.race([
        Promise.resolve(clientPromise),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Redis timeout')), 3000)),
      ])
      await (client as any).ping()
      return { status: 'up', latencyMs: Date.now() - start }
    } catch (err: any) {
      return { status: 'down', error: err.message }
    }
  }
}
