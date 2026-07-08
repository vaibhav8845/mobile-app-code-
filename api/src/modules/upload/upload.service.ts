import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '@/database/prisma.service'
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import * as path from 'path'
import * as fs from 'fs'
import * as crypto from 'crypto'
import * as sharp from 'sharp'
import * as mammoth from 'mammoth'
import pdfParse from 'pdf-parse'

type StorageDriver = 'local' | 's3'

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
const ALLOWED_DOCUMENT_TYPES = ['application/pdf']
const MAX_IMAGE_SIZE = 5 * 1024 * 1024 // 5 MB
const MAX_DOCUMENT_SIZE = 10 * 1024 * 1024 // 10 MB
const RESUME_SHARE_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const RESUME_SHARE_CODE_LENGTH = 4

@Injectable()
export class UploadService {
  private readonly driver: StorageDriver
  private s3: S3Client | null = null

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    this.driver = (config.get<string>('STORAGE_DRIVER', 'local') as StorageDriver)

    if (this.driver === 's3') {
      this.s3 = new S3Client({
        region: config.get('AWS_REGION', 'ap-south-1'),
        credentials: {
          accessKeyId: config.get('AWS_ACCESS_KEY_ID', ''),
          secretAccessKey: config.get('AWS_SECRET_ACCESS_KEY', ''),
        },
      })
    }
  }

  private normalizeResumeText(rawText: string) {
    return String(rawText ?? '')
      .replace(/[\x00-\x08\x0B-\x1F\x7F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 25000)
  }

  private normalizePublicFileUrl(fileUrl?: string | null, publicOrigin?: string) {
    const rawUrl = String(fileUrl ?? '').trim()
    if (!rawUrl) return null

    const configuredOrigin = String(this.config.get<string>('FRONTEND_URL', 'https://internship.interviewaxis.com')).replace(/\/$/, '')
    const fallbackOrigin = String(publicOrigin ?? '').trim().replace(/\/$/, '') || configuredOrigin

    if (rawUrl.startsWith('/uploads/')) {
      return `${fallbackOrigin}${rawUrl}`
    }

    try {
      const parsedUrl = new URL(rawUrl)
      if (parsedUrl.pathname.startsWith('/uploads/')) {
        return `${fallbackOrigin}${parsedUrl.pathname}`
      }
      return rawUrl
    } catch {
      return rawUrl
    }
  }

  private formatCandidateShareName(firstName?: string | null, lastName?: string | null, fallbackName?: string | null) {
    const normalizedFirstName = String(firstName ?? '').trim()
    const normalizedLastName = String(lastName ?? '').trim()

    if (normalizedFirstName) {
      return normalizedLastName
        ? `${normalizedFirstName} ${normalizedLastName.charAt(0).toUpperCase()}`
        : normalizedFirstName
    }

    const fallback = String(fallbackName ?? '').trim().replace(/\s+/g, ' ')
    if (!fallback) return 'Candidate'

    const [fallbackFirstName = '', ...fallbackRest] = fallback.split(' ')
    const fallbackLastName = fallbackRest.join(' ').trim()

    return fallbackFirstName
      ? fallbackLastName
        ? `${fallbackFirstName} ${fallbackLastName.charAt(0).toUpperCase()}`
        : fallbackFirstName
      : 'Candidate'
  }

  private createResumeShareCode() {
    return Array.from({ length: RESUME_SHARE_CODE_LENGTH }, () => {
      const randomIndex = crypto.randomInt(0, RESUME_SHARE_CODE_ALPHABET.length)
      return RESUME_SHARE_CODE_ALPHABET[randomIndex]
    }).join('')
  }

  private async generateUniqueResumeShareCode() {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const shareCode = this.createResumeShareCode()
      const existingResume = await this.prisma.resume.findUnique({
        where: { shareCode },
        select: { id: true },
      })

      if (!existingResume) {
        return shareCode
      }
    }

    throw new InternalServerErrorException('Unable to generate a unique resume share code')
  }

  private async extractSearchableResumeText(buffer: Buffer, originalName: string, mimetype: string) {
    const extension = path.extname(originalName).toLowerCase()

    try {
      if (mimetype === 'application/pdf' || extension === '.pdf') {
        const parsed = await pdfParse(buffer)
        const normalizedPdfText = this.normalizeResumeText(parsed.text)
        if (normalizedPdfText) return normalizedPdfText
      }

      if (extension === '.docx') {
        const parsed = await mammoth.extractRawText({ buffer })
        const normalizedDocxText = this.normalizeResumeText(parsed.value)
        if (normalizedDocxText) return normalizedDocxText
      }
    } catch (_error) {
      // Fall back to a basic text normalization so uploads never fail on parser issues.
    }

    return this.normalizeResumeText(buffer.toString('utf8'))
  }

  async uploadAvatar(userId: string, buffer: Buffer, mimetype: string): Promise<string> {
    if (!ALLOWED_IMAGE_TYPES.includes(mimetype)) {
      throw new BadRequestException('Only JPEG, PNG, or WebP images allowed')
    }
    if (buffer.length > MAX_IMAGE_SIZE) {
      throw new BadRequestException('Image must be under 5 MB')
    }

    const resized = await sharp(buffer)
      .resize(400, 400, { fit: 'cover' })
      .webp({ quality: 85 })
      .toBuffer()

    const key = `avatars/${userId}/${crypto.randomUUID()}.webp`
    return this.store(key, resized, 'image/webp')
  }

  async uploadResume(
    userId: string,
    buffer: Buffer,
    mimetype: string,
    originalName: string,
    name?: string
  ) {
    const lowerOriginalName = originalName.toLowerCase()

    if (!ALLOWED_DOCUMENT_TYPES.includes(mimetype) && !lowerOriginalName.endsWith('.docx') && !lowerOriginalName.endsWith('.doc')) {
      throw new BadRequestException('Only PDF or Word documents are allowed for resumes')
    }
    if (buffer.length > MAX_DOCUMENT_SIZE) {
      throw new BadRequestException('Resume must be under 10 MB')
    }

    const ext = lowerOriginalName.split('.').pop() || 'pdf'
    const key = `resumes/${userId}/${crypto.randomUUID()}.${ext}`
    const url = await this.store(key, buffer, mimetype)

    const candidateProfile = await this.prisma.candidateProfile.findUnique({ where: { userId } })
    if (!candidateProfile) throw new BadRequestException('Candidate profile not found')
    const extractedText = await this.extractSearchableResumeText(buffer, originalName, mimetype)

    const existingCount = await this.prisma.resume.count({
      where: { candidateId: candidateProfile.id },
    })
    const shareCode = await this.generateUniqueResumeShareCode()

    const resume = await this.prisma.resume.create({
      data: {
        candidateId: candidateProfile.id,
        shareCode,
        title: name || originalName.replace(/\.[^/.]+$/, ''),
        content: {
          type: 'uploaded',
          originalName,
          extractedText,
        },
        pdfUrl: url,
        isDefault: existingCount === 0,
      },
    })

    return resume
  }

  async getPublicResumeByShareCode(shareCode: string, publicOrigin?: string) {
    const normalizedCode = String(shareCode ?? '').trim().toUpperCase()
    if (!normalizedCode) {
      throw new BadRequestException('Resume share code is required')
    }

    const resume = await this.prisma.resume.findUnique({
      where: { shareCode: normalizedCode },
      select: {
        id: true,
        shareCode: true,
        title: true,
        pdfUrl: true,
        content: true,
        createdAt: true,
        updatedAt: true,
        candidate: {
          select: {
            firstName: true,
            lastName: true,
            displayName: true,
            headline: true,
            currentLocation: true,
            user: {
              select: {
                email: true,
              },
            },
          },
        },
      },
    })

    if (!resume?.pdfUrl) {
      throw new BadRequestException('Shared resume not found')
    }

    const content = (resume.content as Record<string, unknown> | null) ?? {}
    const originalName = String(content.originalName ?? '').trim()
    const resolvedFileUrl = this.normalizePublicFileUrl(resume.pdfUrl, publicOrigin)
    const fileExtension = (originalName.split('.').pop() || resume.pdfUrl.split('.').pop() || '').toLowerCase()

    const fallbackName = String(resume.candidate.user?.email ?? '')
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .trim()

    const candidateName = this.formatCandidateShareName(
      resume.candidate.firstName,
      resume.candidate.lastName,
      resume.candidate.displayName?.trim() || fallbackName,
    )

    return {
      shareCode: resume.shareCode,
      title: resume.title,
      pdfUrl: resume.pdfUrl,
      fileUrl: resolvedFileUrl,
      originalName,
      fileType: fileExtension,
      createdAt: resume.createdAt,
      updatedAt: resume.updatedAt,
      candidate: {
        name: candidateName,
        headline: resume.candidate.headline,
        location: resume.candidate.currentLocation,
      },
    }
  }

  async deleteResume(resumeId: string, userId: string) {
    const profile = await this.prisma.candidateProfile.findUnique({ where: { userId } })
    if (!profile) throw new BadRequestException('Candidate profile not found')

    const resume = await this.prisma.resume.findFirst({
      where: { id: resumeId, candidateId: profile.id },
    })
    if (!resume) throw new BadRequestException('Resume not found')

    if (resume.pdfUrl) await this.deleteFile(resume.pdfUrl)
    await this.prisma.resume.delete({ where: { id: resumeId } })
    return { message: 'Resume deleted' }
  }

  async setPrimaryResume(resumeId: string, userId: string) {
    const profile = await this.prisma.candidateProfile.findUnique({ where: { userId } })
    if (!profile) throw new BadRequestException('Candidate profile not found')

    await this.prisma.resume.updateMany({
      where: { candidateId: profile.id },
      data: { isDefault: false },
    })
    await this.prisma.resume.update({
      where: { id: resumeId },
      data: { isDefault: true },
    })
    return { message: 'Primary resume updated' }
  }

  async uploadCompanyLogo(companyId: string, buffer: Buffer, mimetype: string): Promise<string> {
    if (!ALLOWED_IMAGE_TYPES.includes(mimetype)) {
      throw new BadRequestException('Only JPEG, PNG, or WebP images allowed')
    }

    const resized = await sharp(buffer)
      .resize(200, 200, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
      .webp({ quality: 90 })
      .toBuffer()

    const key = `logos/${companyId}/${crypto.randomUUID()}.webp`
    return this.store(key, resized, 'image/webp')
  }

  async uploadEmployerCompanyLogo(userId: string, buffer: Buffer, mimetype: string) {
    const employerProfile = await this.prisma.employerProfile.findUnique({
      where: { userId },
      select: {
        companyId: true,
        company: {
          select: {
            id: true,
            logoUrl: true,
          },
        },
      },
    })

    if (!employerProfile?.companyId) {
      throw new BadRequestException('Company profile not found')
    }

    const url = await this.uploadCompanyLogo(employerProfile.companyId, buffer, mimetype)

    if (employerProfile.company?.logoUrl) {
      await this.deleteFile(employerProfile.company.logoUrl).catch(() => undefined)
    }

    await this.prisma.company.update({
      where: { id: employerProfile.companyId },
      data: { logoUrl: url },
    })

    return { url }
  }

  private async store(key: string, buffer: Buffer, contentType: string): Promise<string> {
    if (this.driver === 's3') {
      return this.storeS3(key, buffer, contentType)
    }
    return this.storeLocal(key, buffer)
  }

  private async storeS3(key: string, buffer: Buffer, contentType: string): Promise<string> {
    const bucket = this.config.get('AWS_S3_BUCKET', 'interviewaxis-uploads')
    const cloudfrontUrl = this.config.get<string>('AWS_CLOUDFRONT_URL', '')

    await this.s3!.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: buffer,
        ContentType: contentType,
        CacheControl: 'max-age=31536000',
      })
    )

    return cloudfrontUrl
      ? `${cloudfrontUrl}/${key}`
      : `https://${bucket}.s3.${this.config.get('AWS_REGION')}.amazonaws.com/${key}`
  }

  private async storeLocal(key: string, buffer: Buffer): Promise<string> {
    const uploadsDir = path.join(process.cwd(), 'uploads')
    const filePath = path.join(uploadsDir, key)
    const dir = path.dirname(filePath)

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }

    fs.writeFileSync(filePath, buffer)

    return `/uploads/${key}`
  }

  async deleteFile(url: string) {
    if (this.driver === 's3') {
      const bucket = this.config.get('AWS_S3_BUCKET', 'interviewaxis-uploads')
      const cloudfrontUrl = this.config.get<string>('AWS_CLOUDFRONT_URL', '')
      const baseUrl = cloudfrontUrl || `https://${bucket}.s3.amazonaws.com`
      const key = url.replace(`${baseUrl}/`, '')
      await this.s3!.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }))
    } else {
      const uploadsDir = path.join(process.cwd(), 'uploads')
      const uploadsPathIndex = url.indexOf('/uploads/')
      const key = uploadsPathIndex >= 0 ? url.slice(uploadsPathIndex + '/uploads/'.length) : url
      const filePath = path.join(uploadsDir, key)
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
    }
  }
}
