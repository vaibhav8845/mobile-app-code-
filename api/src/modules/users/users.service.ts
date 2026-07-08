import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common'
import * as bcrypt from 'bcryptjs'
import { PrismaService } from '@/database/prisma.service'
import { NotificationsService } from '../notifications/notifications.service'
import { EmailService } from '@/common/services/email.service'
import * as path from 'path'
import ExcelJS from 'exceljs'
import * as fs from 'fs'
import { normalizePhoneNumber } from '@/common/phone.util'

type LearningLesson = {
  title: string
  duration: string
  videoQuery: string
  videoUrl?: string
}

type LearningCourse = {
  id: string
  title: string
  provider: string
  category: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  rating: number
  duration: string
  keywords: string[]
  lessons: LearningLesson[]
}

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name)
  private learningCatalogCache: LearningCourse[] | null = null
  private readonly learningVideoUrlCache = new Map<string, string>()

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly emailService: EmailService,
  ) {}

  private readonly employerRoles = new Set(['EMPLOYER', 'HIRING_MANAGER', 'EMPLOYER_ADMIN'])
  private readonly instituteRoles = new Set(['TPO', 'PLACEMENT_OFFICER', 'INSTITUTE_ADMIN'])
  private readonly recruiterRoles = new Set(['RECRUITER'])
  private readonly candidateRoles = new Set(['CANDIDATE', 'STUDENT'])
  private readonly recommendationSkillStopWords = new Set([
    'and', 'the', 'with', 'for', 'from', 'your', 'have', 'this', 'that', 'into', 'using', 'used',
    'will', 'are', 'was', 'were', 'has', 'had', 'you', 'our', 'their', 'his', 'her', 'its', 'too',
    'very', 'also', 'than', 'then', 'them', 'they', 'able', 'build', 'work', 'worked', 'working',
    'student', 'candidate', 'resume', 'profile', 'project', 'projects', 'experience', 'currently',
    'completed', 'course', 'training', 'skills', 'knowledge', 'general',
  ])
  private readonly assessmentRecommendationCatalog = [
    { id: 'assessment-technical-dsa', title: 'Data Structures & Algorithms', category: 'Technical', duration: 60, questions: 20, difficulty: 'HARD', keywords: ['dsa', 'data structure', 'algorithms', 'problem solving', 'competitive programming', 'leetcode'] },
    { id: 'assessment-frontend-react', title: 'React.js Proficiency Test', category: 'Frontend', duration: 45, questions: 20, difficulty: 'HARD', keywords: ['react', 'nextjs', 'next.js', 'frontend', 'javascript', 'typescript', 'html', 'css', 'tailwind'] },
    { id: 'assessment-backend-api', title: 'Backend API & Database', category: 'Backend', duration: 50, questions: 20, difficulty: 'HARD', keywords: ['node', 'nodejs', 'express', 'nestjs', 'backend', 'api', 'sql', 'postgresql', 'mongodb', 'database', 'java', 'spring'] },
    { id: 'assessment-data-science', title: 'Python & Machine Learning', category: 'Data Science', duration: 60, questions: 20, difficulty: 'HARD', keywords: ['python', 'machine learning', 'ml', 'data science', 'pandas', 'numpy', 'analytics', 'tensorflow', 'sklearn'] },
    { id: 'assessment-aptitude', title: 'Communication & Aptitude', category: 'Aptitude', duration: 35, questions: 20, difficulty: 'MEDIUM', keywords: ['aptitude', 'communication', 'reasoning', 'verbal', 'quantitative'] },
    { id: 'assessment-interview', title: 'Interview Excellence Sprint', category: 'Interview Prep', duration: 40, questions: 20, difficulty: 'HARD', keywords: ['interview', 'system design', 'hr', 'behavioral', 'communication', 'aptitude'] },
  ] as const
  private readonly learningRecommendationCatalog = [
    {
      id: 'learning-full-stack',
      title: 'Full Stack Web Development',
      provider: 'Interview Axis',
      category: 'Development',
      level: 'Intermediate',
      rating: 4.8,
      duration: '28h',
      keywords: ['react', 'nextjs', 'next.js', 'javascript', 'typescript', 'node', 'express', 'mongodb', 'postgresql', 'html', 'css', 'frontend', 'backend', 'web development'],
      lessons: [
        { title: 'Introduction to HTML and CSS', duration: '42 min', videoQuery: 'html css full course beginners' },
        { title: 'JavaScript Fundamentals', duration: '55 min', videoQuery: 'javascript fundamentals tutorial' },
        { title: 'React Basics and JSX', duration: '38 min', videoQuery: 'react js jsx basics tutorial' },
        { title: 'React Hooks Deep Dive', duration: '50 min', videoQuery: 'react hooks tutorial useState useEffect' },
        { title: 'Node.js and Express', duration: '48 min', videoQuery: 'node js express tutorial backend' },
        { title: 'Database Integration', duration: '45 min', videoQuery: 'postgresql node js integration tutorial' },
      ],
    },
    {
      id: 'learning-data-science',
      title: 'Data Science with Python',
      provider: 'Interview Axis',
      category: 'Data Science',
      level: 'Beginner',
      rating: 4.9,
      duration: '24h',
      keywords: ['python', 'machine learning', 'ml', 'data science', 'pandas', 'numpy', 'analytics', 'statistics', 'tensorflow', 'sklearn'],
      lessons: [
        { title: 'Python Basics', duration: '40 min', videoQuery: 'python basics full tutorial' },
        { title: 'NumPy and Pandas', duration: '52 min', videoQuery: 'numpy pandas tutorial' },
        { title: 'Data Visualization', duration: '35 min', videoQuery: 'matplotlib seaborn data visualization tutorial' },
        { title: 'Machine Learning Intro', duration: '60 min', videoQuery: 'machine learning for beginners python' },
        { title: 'Model Evaluation', duration: '45 min', videoQuery: 'machine learning model evaluation tutorial' },
      ],
    },
    {
      id: 'learning-system-design',
      title: 'System Design for Interviews',
      provider: 'Interview Axis',
      category: 'Interview Prep',
      level: 'Advanced',
      rating: 4.7,
      duration: '15h',
      keywords: ['system design', 'backend', 'scalability', 'architecture', 'microservices', 'distributed systems', 'interview'],
      lessons: [
        { title: 'Scalability Basics', duration: '30 min', videoQuery: 'system design scalability basics' },
        { title: 'Load Balancing', duration: '25 min', videoQuery: 'load balancing system design tutorial' },
        { title: 'Caching Strategies', duration: '30 min', videoQuery: 'caching system design redis tutorial' },
        { title: 'Database Sharding', duration: '28 min', videoQuery: 'database sharding tutorial system design' },
      ],
    },
    {
      id: 'learning-dsa',
      title: 'DSA Mastery for Interviews',
      provider: 'Interview Axis',
      category: 'Interview Prep',
      level: 'Advanced',
      rating: 4.9,
      duration: '40h',
      keywords: ['dsa', 'data structure', 'algorithms', 'problem solving', 'competitive programming', 'leetcode'],
      lessons: [
        { title: 'Arrays and Strings', duration: '44 min', videoQuery: 'arrays and strings interview tutorial' },
        { title: 'Binary Search', duration: '28 min', videoQuery: 'binary search tutorial coding interview' },
        { title: 'Dynamic Programming', duration: '55 min', videoQuery: 'dynamic programming tutorial interview prep' },
      ],
    },
    {
      id: 'learning-product',
      title: 'Product Management Essentials',
      provider: 'Interview Axis',
      category: 'Product',
      level: 'Beginner',
      rating: 4.6,
      duration: '18h',
      keywords: ['product', 'management', 'business', 'roadmap', 'stakeholder', 'mba', 'commerce'],
      lessons: [
        { title: 'Product Thinking Basics', duration: '32 min', videoQuery: 'product management basics tutorial' },
        { title: 'User Research Fundamentals', duration: '36 min', videoQuery: 'user research tutorial product management' },
        { title: 'Roadmaps and Prioritization', duration: '40 min', videoQuery: 'product roadmap prioritization tutorial' },
      ],
    },
  ] as const

  private slugifyLearningCourseId(value: string) {
    return String(value ?? '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80)
  }

  private extractWorkbookLearningKeywords(courseTitle: string, category: string, lessons: LearningLesson[]) {
    const tokens = [
      courseTitle,
      category,
      ...lessons.flatMap((lesson) => [lesson.title, lesson.videoQuery]),
    ]
      .join(' ')
      .toLowerCase()
      .split(/[^a-z0-9+.#]+/g)
      .map((token) => token.trim())
      .filter((token) => token.length > 1 && !this.recommendationSkillStopWords.has(token))

    return Array.from(new Set(tokens))
  }

  private deriveWorkbookCourseCategory(courseTitle: string) {
    const normalized = String(courseTitle ?? '').toLowerCase()
    if (normalized.includes('data science') || normalized.includes('python')) return 'Data Science'
    if (normalized.includes('full stack') || normalized.includes('web development')) return 'Development'
    if (normalized.includes('system design')) return 'Interview Prep'
    if (normalized.includes('dsa') || normalized.includes('algorithm')) return 'Interview Prep'
    if (normalized.includes('product')) return 'Product'
    return 'Learning'
  }

  private deriveWorkbookCourseLevel(courseTitle: string) {
    const normalized = String(courseTitle ?? '').toLowerCase()
    if (normalized.includes('system design') || normalized.includes('dsa')) return 'Advanced' as const
    if (normalized.includes('full stack')) return 'Intermediate' as const
    return 'Beginner' as const
  }

  private deriveWorkbookCourseRating(lessonsCount: number) {
    if (lessonsCount >= 8) return 4.8
    if (lessonsCount >= 6) return 4.7
    if (lessonsCount >= 4) return 4.6
    return 4.5
  }

  private normalizeWorkbookVideoQuery(rawUrl: string, fallbackTitle: string) {
    const trimmed = String(rawUrl ?? '')
      .replace(/&amp;/gi, '&')
      .trim()
    if (!trimmed) return fallbackTitle

    try {
      const parsed = new URL(trimmed)
      const searchQuery = parsed.searchParams.get('search_query')
      if (searchQuery) return searchQuery.replace(/\+/g, ' ').trim()

      const watchQuery = parsed.searchParams.get('v')
      if (watchQuery) return fallbackTitle
    } catch {
      return fallbackTitle
    }

    return fallbackTitle
  }

  private extractYouTubeSearchQuery(rawUrl: string) {
    const normalizedRawUrl = String(rawUrl ?? '')
      .replace(/&amp;/gi, '&')
      .trim()
    if (!normalizedRawUrl) return ''

    const directMatch = normalizedRawUrl.match(/[?&]search_query=([^#]+)/i)
    if (directMatch?.[1]) {
      return decodeURIComponent(directMatch[1].replace(/\+/g, ' '))
        .replace(/\s+/g, ' ')
        .trim()
    }

    try {
      const parsed = new URL(normalizedRawUrl)
      const searchQuery = parsed.searchParams.get('search_query')
      return searchQuery
        ? decodeURIComponent(searchQuery.replace(/\+/g, ' '))
            .replace(/\s+/g, ' ')
            .trim()
        : ''
    } catch {
      return ''
    }
  }

  private async resolveWorkbookVideoUrl(rawUrl: string, fallbackQuery: string) {
    const normalizedRawUrl = String(rawUrl ?? '')
      .replace(/&amp;/gi, '&')
      .trim()

    if (!normalizedRawUrl) return ''

    const searchQuery = this.extractYouTubeSearchQuery(normalizedRawUrl)
    if (!searchQuery) {
      return normalizedRawUrl
    }

    const cacheKey = searchQuery.toLowerCase()
    const cached = this.learningVideoUrlCache.get(cacheKey)
    if (cached) {
      return cached
    }

    const fallbackSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
      searchQuery || fallbackQuery,
    )}`

    try {
      const response = await fetch(fallbackSearchUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      })

      if (!response.ok) {
        this.learningVideoUrlCache.set(cacheKey, fallbackSearchUrl)
        return fallbackSearchUrl
      }

      const html = await response.text()
      const videoIdMatch =
        html.match(/"videoId":"([a-zA-Z0-9_-]{11})"/) ??
        html.match(/\/watch\?v=([a-zA-Z0-9_-]{11})/)

      if (videoIdMatch?.[1]) {
        const playableUrl = `https://www.youtube.com/watch?v=${videoIdMatch[1]}`
        this.learningVideoUrlCache.set(cacheKey, playableUrl)
        return playableUrl
      }
    } catch (error: any) {
      this.logger.warn(
        `Failed to resolve workbook video URL for query "${searchQuery}": ${error?.message ?? 'Unknown error'}`,
      )
    }

    this.learningVideoUrlCache.set(cacheKey, fallbackSearchUrl)
    return fallbackSearchUrl
  }

  private async loadLearningRecommendationCatalog(): Promise<LearningCourse[]> {
    if (this.learningCatalogCache) {
      return this.learningCatalogCache
    }

    const workbookCandidates = [
      path.resolve(process.cwd(), 'Course_Video_Links_ folder', 'Course_Video_Links_45_Min.xlsx'),
      path.resolve(process.cwd(), 'apps', 'api', 'Course_Video_Links_ folder', 'Course_Video_Links_45_Min.xlsx'),
      path.resolve(__dirname, '..', '..', '..', '..', 'Course_Video_Links_ folder', 'Course_Video_Links_45_Min.xlsx'),
    ]
    const workbookPath = workbookCandidates.find((candidate) => fs.existsSync(candidate))

    try {
      if (!workbookPath) {
        throw new Error('Workbook file not found')
      }

      const workbook = new ExcelJS.Workbook()
      await workbook.xlsx.readFile(workbookPath)
      const worksheet = workbook.worksheets[0]
      if (!worksheet) {
        throw new Error('Workbook does not contain any worksheet')
      }

      const courseMap = new Map<string, { title: string; lessons: Array<LearningLesson & { order: number }> }>()

      worksheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return

        const courseTitle = String(row.getCell(1).text ?? '').trim()
        const order = Number(row.getCell(2).value ?? 0)
        const lessonTitle = String(row.getCell(3).text ?? '').trim()
        const videoUrl = String(row.getCell(4).text ?? '').trim()
        const duration = String(row.getCell(5).text ?? '').trim() || '45 Minutes'

        if (!courseTitle || !lessonTitle) return

        const existing = courseMap.get(courseTitle) ?? { title: courseTitle, lessons: [] }
        existing.lessons.push({
          order: Number.isFinite(order) && order > 0 ? order : existing.lessons.length + 1,
          title: lessonTitle,
          duration,
          videoUrl,
          videoQuery: this.normalizeWorkbookVideoQuery(videoUrl, lessonTitle),
        })
        courseMap.set(courseTitle, existing)
      })

      const parsedCourses = await Promise.all(
        Array.from(courseMap.values()).map(async (entry) => {
          const lessons = await Promise.all(
            entry.lessons
              .sort((left, right) => left.order - right.order)
              .map(async ({ order: _order, ...lesson }) => ({
                ...lesson,
                videoUrl: await this.resolveWorkbookVideoUrl(lesson.videoUrl ?? '', lesson.videoQuery || lesson.title),
              })),
          )

          const category = this.deriveWorkbookCourseCategory(entry.title)
          return {
            id: this.slugifyLearningCourseId(entry.title),
            title: entry.title,
            provider: 'Interview Axis',
            category,
            level: this.deriveWorkbookCourseLevel(entry.title),
            rating: this.deriveWorkbookCourseRating(lessons.length),
            duration: `${lessons.length * 45} min`,
            keywords: this.extractWorkbookLearningKeywords(entry.title, category, lessons),
            lessons,
          } satisfies LearningCourse
        }),
      )
        .filter((course) => course.lessons.length > 0)

      if (parsedCourses.length > 0) {
        this.learningCatalogCache = parsedCourses
        return parsedCourses
      }
    } catch (error: any) {
      this.logger.warn(`Failed to load learning workbook from ${workbookPath}: ${error?.message ?? 'Unknown error'}`)
    }

    const fallbackCourses: LearningCourse[] = this.learningRecommendationCatalog.map((course) => ({
      id: course.id,
      title: course.title,
      provider: course.provider,
      category: course.category,
      level: course.level,
      rating: course.rating,
      duration: course.duration,
      keywords: [...course.keywords],
      lessons: course.lessons.map((lesson) => ({
        title: lesson.title,
        duration: lesson.duration,
        videoQuery: lesson.videoQuery,
        videoUrl: undefined,
      })),
    }))

    this.learningCatalogCache = fallbackCourses
    return fallbackCourses
  }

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

  private deriveDisplayNameFromEmail(email?: string | null) {
    const localPart = String(email ?? '').split('@')[0]?.trim()
    if (!localPart) return ''

    return localPart
      .replace(/[._-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\b\w/g, (char) => char.toUpperCase())
  }

  private formatLearningCertificateId(courseId: string, userId: string) {
    const normalizedCourseId = String(courseId ?? '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
    const normalizedUserId = String(userId ?? '')
      .replace(/[^a-zA-Z0-9]+/g, '')
      .slice(0, 8)
      .toUpperCase()

    return `IA-LEARN-${normalizedCourseId}-${normalizedUserId || 'USER'}`
  }

  private async hasCandidateProfileViewEvent(candidateUserId: string, viewerUserId: string) {
    const existing = await this.prisma.analyticsEvent.findFirst({
      where: {
        userId: candidateUserId,
        event: 'PROFILE_VIEW',
      },
      orderBy: { createdAt: 'desc' },
    })

    if (!existing) return false

    const properties = existing.properties as Record<string, unknown> | null
    return String(properties?.viewerUserId ?? '') === viewerUserId
  }

  private async resolveOrCreateCandidateProfile(userId: string) {
    const existingProfile = await this.prisma.candidateProfile.findUnique({
      where: { userId },
    })
    if (existingProfile) return existingProfile

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, firstName: true, lastName: true },
    })
    if (!user) throw new NotFoundException('User not found')
    if (!this.candidateRoles.has(String(user.role))) {
      throw new NotFoundException('Candidate profile not found')
    }

    return this.prisma.candidateProfile.create({
      data: {
        userId,
        firstName: user.firstName ?? '',
        lastName: user.lastName ?? '',
      },
    })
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

  private normalizeOptionalDateInput(value: unknown) {
    if (value === null || value === undefined || value === '') return null
    if (value instanceof Date) return value

    const raw = String(value).trim()
    if (!raw) return null

    const isoDateOnlyMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    const normalizedValue = isoDateOnlyMatch ? `${raw}T00:00:00.000Z` : raw
    const parsed = new Date(normalizedValue)

    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException(`Invalid date value: ${raw}`)
    }

    return parsed
  }

  private normalizeEducationPayload(data: Record<string, unknown>) {
    return {
      ...(data as any),
      startDate: this.normalizeOptionalDateInput(data.startDate),
      endDate: this.normalizeOptionalDateInput(data.endDate),
    }
  }

  private normalizeExperiencePayload(data: Record<string, unknown>) {
    return {
      ...(data as any),
      startDate: this.normalizeOptionalDateInput(data.startDate),
      endDate: this.normalizeOptionalDateInput(data.endDate),
    }
  }

  private normalizeSkillSignal(value?: string | null) {
    return String(value ?? '')
      .toLowerCase()
      .replace(/[^a-z0-9+#.\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  }

  private extractResumeSignalPhrases(text?: string | null) {
    const normalized = this.normalizeSkillSignal(text)
    if (!normalized) return []

    const tokens = normalized
      .split(' ')
      .map((token) => token.trim())
      .filter((token) => token.length >= 2 && !this.recommendationSkillStopWords.has(token))

    const phrases = new Set<string>()
    for (const token of tokens) {
      phrases.add(token)
    }
    for (let index = 0; index < tokens.length - 1; index += 1) {
      phrases.add(`${tokens[index]} ${tokens[index + 1]}`)
    }

    return Array.from(phrases)
  }

  private findKeywordMatches(sourceSignals: string[], keywords: readonly string[]) {
    const normalizedSignals = sourceSignals.map((signal) => this.normalizeSkillSignal(signal)).filter(Boolean)
    const matches = new Set<string>()

    for (const keyword of keywords) {
      const normalizedKeyword = this.normalizeSkillSignal(keyword)
      if (!normalizedKeyword) continue

      const matched = normalizedSignals.some((signal) => signal.includes(normalizedKeyword) || normalizedKeyword.includes(signal))
      if (matched) {
        matches.add(keyword)
      }
    }

    return Array.from(matches)
  }

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id, deletedAt: null },
      include: {
        candidateProfile: {
          include: {
            skills: { include: { skill: true } },
            education: { orderBy: { startDate: 'desc' } },
            experience: { orderBy: { startDate: 'desc' } },
            certifications: true,
            projects: true,
            resumes: { orderBy: { isDefault: 'desc' } },
          },
        },
        employerProfile: true,
        recruiterProfile: true,
        instituteProfile: true,
      },
    })
    if (!user) throw new NotFoundException('User not found')
    const { passwordHash, twoFactorSecret, ...safe } = user as any

    if (!safe.firstName && safe.candidateProfile?.firstName) {
      safe.firstName = safe.candidateProfile.firstName
    }

    if (!safe.lastName && safe.candidateProfile?.lastName) {
      safe.lastName = safe.candidateProfile.lastName
    }

    return safe
  }

  async updateUser(userId: string, dto: { firstName?: string; lastName?: string; phone?: string; avatarUrl?: string }) {
    const normalizedPhone = dto.phone === undefined ? undefined : normalizePhoneNumber(dto.phone) ?? null
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.firstName !== undefined && { firstName: dto.firstName }),
        ...(dto.lastName !== undefined && { lastName: dto.lastName }),
        ...(dto.avatarUrl !== undefined && { avatarUrl: dto.avatarUrl }),
        ...(dto.phone !== undefined && { phone: normalizedPhone }),
      },
      select: { id: true, firstName: true, lastName: true, phone: true, email: true, avatarUrl: true },
    })
  }

  async deactivateAccount(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { deletedAt: new Date(), status: 'SUSPENDED' as any },
    })
    return { success: true, message: 'Account deactivated' }
  }

  async createAccountDeletionRequest(userId: string, note?: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        deletedAt: true,
      },
    })
    if (!user || user.deletedAt) throw new NotFoundException('User not found')

    const existingRequest = await this.prisma.supportTicket.findFirst({
      where: {
        createdById: userId,
        category: 'ACCOUNT_DELETION',
        status: { in: ['OPEN', 'IN_PROGRESS', 'WAITING_USER'] as any },
      },
      select: { id: true, ticketNo: true, status: true },
      orderBy: { createdAt: 'desc' },
    })

    if (existingRequest) {
      return {
        success: true,
        alreadyRequested: true,
        ticketNo: existingRequest.ticketNo,
        message: 'Account deletion request already sent to admin',
      }
    }

    const ticketNo = `DEL-${Date.now().toString().slice(-8)}`
    const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ').trim() || user.email

    const ticket = await this.prisma.supportTicket.create({
      data: {
        ticketNo,
        createdById: userId,
        subject: 'Account deletion request',
        description: [
          `User ${fullName} (${user.email}) requested account deletion.`,
          `Role: ${user.role}`,
          note?.trim() ? `Reason: ${note.trim()}` : null,
          'Admin approval is required before this account is deactivated.',
        ].filter(Boolean).join('\n'),
        category: 'ACCOUNT_DELETION',
        priority: 'HIGH' as any,
      },
      select: {
        id: true,
        ticketNo: true,
        status: true,
      },
    })

    const adminRecipients = await this.prisma.user.findMany({
      where: {
        deletedAt: null,
        role: { in: ['ADMIN', 'SUPER_ADMIN', 'SUPPORT'] as any },
      },
      select: { id: true },
    })

    if (adminRecipients.length > 0) {
      await this.prisma.notification.createMany({
        data: adminRecipients.map((recipient) => ({
          recipientId: recipient.id,
          senderId: userId,
          type: 'ADMIN_NOTICE' as any,
          channel: 'IN_APP' as any,
          title: 'Employer account deletion request',
          body: `${fullName} requested employer account deletion approval.`,
          data: {
            category: 'ACCOUNT_DELETION',
            ticketId: ticket.id,
            ticketNo: ticket.ticketNo,
          },
          actionUrl: '/admin/support',
        })),
      })
    }

    return {
      success: true,
      ticketNo: ticket.ticketNo,
      message: 'Account deletion request sent to admin for approval',
    }
  }

  async updateCandidateProfile(userId: string, dto: Record<string, unknown>) {
    const {
      // Strip User-level fields — they belong to the User table
      firstName, lastName, phone, avatarUrl,
      // Strip relational arrays — handled by dedicated endpoints
      skills, education, experience, certifications, projects,
      ...profileData
    } = dto as any
    const normalizedPhone = phone === undefined ? undefined : normalizePhoneNumber(phone) ?? null

    // Update User-level fields if provided
    if (firstName !== undefined || lastName !== undefined || phone !== undefined || avatarUrl !== undefined) {
      await this.prisma.user.update({
        where: { id: userId },
        data: {
          ...(firstName !== undefined && { firstName }),
          ...(lastName !== undefined && { lastName }),
          ...(phone !== undefined && { phone: normalizedPhone }),
          ...(avatarUrl !== undefined && { avatarUrl }),
        },
      })
    }

    return this.prisma.candidateProfile.update({
      where: { userId },
      data: profileData,
    })
  }

  async updateMyProfile(userId: string, dto: Record<string, unknown>) {
    const {
      firstName,
      lastName,
      email,
      phone,
      avatarUrl,
      designation,
      headline,
      currentLocation,
      additionalInfo,
      skills,
      education,
      experience,
      certifications,
      projects,
      ...profileData
    } = dto as any
    const resolvedDesignation = designation ?? headline
    const normalizedPhone = phone === undefined ? undefined : normalizePhoneNumber(phone) ?? null

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        candidateProfile: true,
        employerProfile: true,
        instituteProfile: true,
        recruiterProfile: true,
      },
    })
    if (!user) throw new NotFoundException('User not found')

    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : undefined

    if (normalizedEmail !== undefined && normalizedEmail && normalizedEmail !== user.email.toLowerCase()) {
      const existingUser = await this.prisma.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      })

      if (existingUser && existingUser.id !== userId) {
        throw new ConflictException('This email is already in use')
      }
    }

    const mergedMetadata = {
      ...((user.metadata as Record<string, unknown> | null) ?? {}),
      ...(currentLocation !== undefined ? { currentLocation: currentLocation || null } : {}),
      ...(resolvedDesignation !== undefined ? { designation: resolvedDesignation || null } : {}),
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(firstName !== undefined && { firstName }),
        ...(lastName !== undefined && { lastName }),
        ...(normalizedEmail !== undefined && normalizedEmail && { email: normalizedEmail }),
        ...(phone !== undefined && { phone: normalizedPhone }),
        ...(avatarUrl !== undefined && { avatarUrl }),
        ...(currentLocation !== undefined && { metadata: mergedMetadata }),
      },
    })

    const candidateProfileData = {
      ...(headline !== undefined && { headline: headline || null }),
      ...(currentLocation !== undefined && { currentLocation: currentLocation || null }),
      ...(additionalInfo !== undefined && { additionalInfo }),
      ...(profileData.bio !== undefined && { bio: profileData.bio || null }),
      ...(profileData.avatarUrl !== undefined && { avatarUrl: profileData.avatarUrl || null }),
      ...(profileData.coverImageUrl !== undefined && { coverImageUrl: profileData.coverImageUrl || null }),
      ...(profileData.dateOfBirth !== undefined && { dateOfBirth: profileData.dateOfBirth || null }),
      ...(profileData.gender !== undefined && { gender: profileData.gender || null }),
      ...(profileData.nationality !== undefined && { nationality: profileData.nationality || null }),
      ...(profileData.preferredLocations !== undefined && { preferredLocations: profileData.preferredLocations as any }),
      ...(profileData.linkedinUrl !== undefined && { linkedinUrl: profileData.linkedinUrl || null }),
      ...(profileData.githubUrl !== undefined && { githubUrl: profileData.githubUrl || null }),
      ...(profileData.portfolioUrl !== undefined && { portfolioUrl: profileData.portfolioUrl || null }),
      ...(profileData.websiteUrl !== undefined && { websiteUrl: profileData.websiteUrl || null }),
      ...(profileData.resumeUrl !== undefined && { resumeUrl: profileData.resumeUrl || null }),
      ...(profileData.expectedSalary !== undefined && { expectedSalary: profileData.expectedSalary as any }),
      ...(profileData.noticePeriodDays !== undefined && { noticePeriodDays: profileData.noticePeriodDays as any }),
      ...(profileData.totalExperienceMonths !== undefined && { totalExperienceMonths: profileData.totalExperienceMonths as any }),
      ...(profileData.currentCompany !== undefined && { currentCompany: profileData.currentCompany || null }),
      ...(profileData.currentDesignation !== undefined && { currentDesignation: profileData.currentDesignation || null }),
      ...(profileData.isOpenToWork !== undefined && { isOpenToWork: profileData.isOpenToWork as any }),
      ...(profileData.isPublic !== undefined && { isPublic: profileData.isPublic as any }),
    }

    if (this.employerRoles.has(String(user.role))) {
      if (user.employerProfile) {
        await this.prisma.employerProfile.update({
          where: { userId },
          data: {
            ...(resolvedDesignation !== undefined && { designation: resolvedDesignation || null }),
          },
        })

        return this.findById(userId)
      }

      if (user.candidateProfile || this.candidateRoles.has(String(user.role))) {
        await this.prisma.candidateProfile.upsert({
          where: { userId },
          update: candidateProfileData,
          create: {
            userId,
            firstName: user.firstName ?? '',
            lastName: user.lastName ?? '',
            ...candidateProfileData,
          },
        })
      }

      return this.findById(userId)
    }

    if (this.instituteRoles.has(String(user.role))) {
      if (user.instituteProfile) {
        await this.prisma.instituteProfile.update({
          where: { userId },
          data: {
            ...(resolvedDesignation !== undefined && { designation: resolvedDesignation || null }),
          },
        })

        return this.findById(userId)
      }

      if (user.candidateProfile || this.candidateRoles.has(String(user.role))) {
        await this.prisma.candidateProfile.upsert({
          where: { userId },
          update: candidateProfileData,
          create: {
            userId,
            firstName: user.firstName ?? '',
            lastName: user.lastName ?? '',
            ...candidateProfileData,
          },
        })
      }

      return this.findById(userId)
    }

    if (this.recruiterRoles.has(String(user.role))) {
      if (user.recruiterProfile) {
        await this.prisma.recruiterProfile.update({
          where: { userId },
          data: {
            ...(headline !== undefined && { bio: headline || null }),
            ...(avatarUrl !== undefined && { avatarUrl: avatarUrl || null }),
          },
        })

        return this.findById(userId)
      }

      if (user.candidateProfile || this.candidateRoles.has(String(user.role))) {
        await this.prisma.candidateProfile.upsert({
          where: { userId },
          update: candidateProfileData,
          create: {
            userId,
            firstName: user.firstName ?? '',
            lastName: user.lastName ?? '',
            ...candidateProfileData,
          },
        })
      }

      return this.findById(userId)
    }

    if (user.employerProfile) {
      await this.prisma.employerProfile.update({
        where: { userId },
        data: {
          ...(resolvedDesignation !== undefined && { designation: resolvedDesignation || null }),
        },
      })

      return this.findById(userId)
    }

    if (user.instituteProfile) {
      await this.prisma.instituteProfile.update({
        where: { userId },
        data: {
          ...(resolvedDesignation !== undefined && { designation: resolvedDesignation || null }),
        },
      })

      return this.findById(userId)
    }

    if (user.candidateProfile || this.candidateRoles.has(String(user.role))) {
      return this.prisma.candidateProfile.upsert({
        where: { userId },
        update: candidateProfileData,
        create: {
          userId,
          firstName: user.firstName ?? '',
          lastName: user.lastName ?? '',
          ...candidateProfileData,
        },
      })
    }

    return this.findById(userId)
  }

  async addEducation(userId: string, data: Record<string, unknown>) {
    const profile = await this.resolveOrCreateCandidateProfile(userId)

    return this.prisma.education.create({
      data: { candidateId: profile.id, ...this.normalizeEducationPayload(data) },
    })
  }

  async updateEducation(id: string, userId: string, data: Record<string, unknown>) {
    const edu = await this.prisma.education.findUnique({
      where: { id },
      include: { candidate: true },
    })
    if (!edu || edu.candidate.userId !== userId) {
      throw new NotFoundException('Education record not found')
    }
    return this.prisma.education.update({ where: { id }, data: this.normalizeEducationPayload(data) as any })
  }

  async deleteEducation(id: string, userId: string) {
    const edu = await this.prisma.education.findUnique({
      where: { id },
      include: { candidate: true },
    })
    if (!edu || edu.candidate.userId !== userId) {
      throw new NotFoundException('Education record not found')
    }
    return this.prisma.education.delete({ where: { id } })
  }

  async addExperience(userId: string, data: Record<string, unknown>) {
    const profile = await this.resolveOrCreateCandidateProfile(userId)

    return this.prisma.workExperience.create({
      data: { candidateId: profile.id, ...this.normalizeExperiencePayload(data) },
    })
  }

  async updateExperience(id: string, userId: string, data: Record<string, unknown>) {
    const exp = await this.prisma.workExperience.findUnique({
      where: { id },
      include: { candidate: true },
    })
    if (!exp || exp.candidate.userId !== userId) {
      throw new NotFoundException('Experience record not found')
    }
    return this.prisma.workExperience.update({ where: { id }, data: this.normalizeExperiencePayload(data) as any })
  }

  async deleteExperience(id: string, userId: string) {
    const exp = await this.prisma.workExperience.findUnique({
      where: { id },
      include: { candidate: true },
    })
    if (!exp || exp.candidate.userId !== userId) {
      throw new NotFoundException('Experience record not found')
    }
    return this.prisma.workExperience.delete({ where: { id } })
  }

  async addSkill(userId: string, skillId: string, proficiency?: string) {
    const profile = await this.resolveOrCreateCandidateProfile(userId)

    return this.prisma.candidateSkill.upsert({
      where: { candidateId_skillId: { candidateId: profile.id, skillId } },
      create: { candidateId: profile.id, skillId, level: proficiency as any },
      update: { level: proficiency as any },
    })
  }

  async removeSkill(userId: string, skillId: string) {
    const profile = await this.resolveOrCreateCandidateProfile(userId)

    return this.prisma.candidateSkill.delete({
      where: { candidateId_skillId: { candidateId: profile.id, skillId } },
    })
  }

  async getSavedOpportunities(userId: string) {
    return this.prisma.savedJob.findMany({
      where: { candidate: { userId } },
      include: {
        opportunity: {
          include: { company: { select: { name: true, logoUrl: true, slug: true } } },
        },
      },
      orderBy: { savedAt: 'desc' },
    })
  }

  async saveOpportunity(userId: string, opportunityId: string) {
    const profile = await this.resolveOrCreateCandidateProfile(userId)
    return this.prisma.savedJob.upsert({
      where: { candidateId_opportunityId: { candidateId: profile.id, opportunityId } },
      create: { candidateId: profile.id, opportunityId },
      update: {},
    })
  }

  async unsaveOpportunity(userId: string, opportunityId: string) {
    const profile = await this.resolveOrCreateCandidateProfile(userId)
    return this.prisma.savedJob.delete({
      where: { candidateId_opportunityId: { candidateId: profile.id, opportunityId } },
    })
  }

  async updateProfileCompleteness(userId: string) {
    const candidate = await this.prisma.candidateProfile.findUnique({
      where: { userId },
      include: {
        skills: true,
        education: true,
        experience: true,
        certifications: true,
        projects: true,
        resumes: true,
      },
    })
    if (!candidate) return 0

    let score = 0
    if (candidate.firstName) score += 10
    if (candidate.headline) score += 10
    if (candidate.bio) score += 10
    if (candidate.avatarUrl) score += 10
    if (candidate.skills.length > 0) score += 15
    if (candidate.education.length > 0) score += 15
    if (candidate.experience.length > 0) score += 15
    if (candidate.resumes.length > 0) score += 15

    await this.prisma.user.update({
      where: { id: userId },
      data: { profileCompletePct: Math.min(score, 100) },
    })
    return Math.min(score, 100)
  }

  async getStats(userId: string) {
    const [applications, savedJobs, profileViews] = await Promise.all([
      this.prisma.application.count({ where: { candidate: { userId } } }),
      this.prisma.savedJob.count({ where: { candidate: { userId } } }),
      this.prisma.analyticsEvent.count({ where: { userId, event: 'PROFILE_VIEW' } }),
    ])
    return { applications, savedJobs, profileViews }
  }

  async trackCandidateProfileView(candidateId: string, viewerUserId: string) {
    const candidate = await this.prisma.candidateProfile.findUnique({
      where: { id: candidateId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })
    if (!candidate) throw new NotFoundException('Candidate profile not found')

    const viewer = await this.prisma.user.findUnique({
      where: { id: viewerUserId },
      select: {
        id: true,
        role: true,
        firstName: true,
        lastName: true,
        email: true,
        employerProfile: {
          select: {
            company: { select: { name: true } },
          },
        },
        recruiterProfile: true,
      },
    })
    if (!viewer) throw new NotFoundException('Viewer not found')

    const isEmployerViewer =
      this.employerRoles.has(String(viewer.role)) || this.recruiterRoles.has(String(viewer.role))
    if (!isEmployerViewer) {
      throw new UnauthorizedException('Only employers can track candidate profile views')
    }

    const alreadyTracked = await this.hasCandidateProfileViewEvent(candidate.userId, viewerUserId)
    if (alreadyTracked) {
      return { success: true, duplicate: true }
    }

    const companyName =
      viewer.employerProfile?.company?.name ??
      (viewer.recruiterProfile?.agencyName?.trim() || null) ??
      'An employer'
    const viewerName =
      `${viewer.firstName ?? ''} ${viewer.lastName ?? ''}`.trim() ||
      this.deriveDisplayNameFromEmail(viewer.email)

    await this.prisma.analyticsEvent.create({
      data: {
        userId: candidate.userId,
        event: 'PROFILE_VIEW',
        page: '/employer/search',
        properties: {
          candidateProfileId: candidate.id,
          candidateUserId: candidate.userId,
          viewerUserId,
          companyName,
          source: 'employer-search',
        } as any,
      },
    })

    await this.notificationsService.create({
      userId: candidate.userId,
      title: 'Profile View',
      message: 'Employer viewed your profile.',
      type: 'PROFILE_VIEW',
      link: '/candidate/dashboard',
      metadata: {
        source: 'employer-search',
        viewerUserId,
        companyName,
      },
    })

    try {
      await this.emailService.sendProfileViewedEmail({
        email: candidate.user.email,
        recipientName: `${candidate.firstName ?? ''} ${candidate.lastName ?? ''}`.trim() ||
          `${candidate.user.firstName ?? ''} ${candidate.user.lastName ?? ''}`.trim(),
        companyName,
        viewerName,
      })
    } catch (error: any) {
      this.logger.error(
        `Failed to send profile view email to ${candidate.user.email}: ${error?.message ?? 'Unknown error'}`,
      )
    }

    return { success: true, duplicate: false }
  }

  async trackCandidateResumeView(candidateId: string, viewerUserId: string) {
    const candidate = await this.prisma.candidateProfile.findUnique({
      where: { id: candidateId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })
    if (!candidate) throw new NotFoundException('Candidate profile not found')

    const viewer = await this.prisma.user.findUnique({
      where: { id: viewerUserId },
      select: {
        id: true,
        role: true,
        firstName: true,
        lastName: true,
        email: true,
        employerProfile: {
          select: {
            company: { select: { name: true } },
          },
        },
        recruiterProfile: true,
      },
    })
    if (!viewer) throw new NotFoundException('Viewer not found')

    const isEmployerViewer =
      this.employerRoles.has(String(viewer.role)) || this.recruiterRoles.has(String(viewer.role))
    if (!isEmployerViewer) {
      throw new UnauthorizedException('Only employers can track candidate resume views')
    }

    const companyName =
      viewer.employerProfile?.company?.name ??
      (viewer.recruiterProfile?.agencyName?.trim() || null) ??
      'An employer'
    const viewerName =
      `${viewer.firstName ?? ''} ${viewer.lastName ?? ''}`.trim() ||
      this.deriveDisplayNameFromEmail(viewer.email)

    await this.notificationsService.create({
      userId: candidate.userId,
      title: 'Resume View',
      message: `${viewerName || companyName} viewed your resume.`,
      type: 'PROFILE_VIEW',
      link: '/candidate/resume',
      metadata: {
        source: 'employer-search-resume',
        viewerUserId,
        companyName,
      },
    })

    try {
      await this.emailService.sendResumeViewedEmail({
        email: candidate.user.email,
        recipientName: `${candidate.firstName ?? ''} ${candidate.lastName ?? ''}`.trim() ||
          `${candidate.user.firstName ?? ''} ${candidate.user.lastName ?? ''}`.trim(),
        companyName,
        viewerName,
      })
    } catch (error: any) {
      this.logger.error(
        `Failed to send resume view email to ${candidate.user.email}: ${error?.message ?? 'Unknown error'}`,
      )
    }

    return { success: true }
  }

  async issueLearningCertificate(
    userId: string,
    dto: { courseId?: string; courseTitle?: string; provider?: string; category?: string },
  ) {
    const learningCatalog = await this.loadLearningRecommendationCatalog()
    const profile = await this.resolveOrCreateCandidateProfile(userId)
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, firstName: true, lastName: true, role: true },
    })
    if (!user || !this.candidateRoles.has(String(user.role))) {
      throw new NotFoundException('Candidate profile not found')
    }

    const courseId = String(dto.courseId ?? '').trim()
    if (!courseId) {
      throw new BadRequestException('Course id is required')
    }

    const course = learningCatalog.find((entry) => entry.id === courseId)
    if (!course) {
      throw new NotFoundException('Learning course not found')
    }

    const certificateName = `${course.title} Completion Certificate`
    const existingCertificate = await this.prisma.certification.findFirst({
      where: {
        candidateId: profile.id,
        name: certificateName,
        issuingOrg: course.provider,
      },
      orderBy: { createdAt: 'desc' },
    })

    const baseUrl = String(process.env.FRONTEND_URL || 'https://internshipsa.interviewaxis.com').replace(/\/$/, '')

    const persistedCertificate = existingCertificate ?? await this.prisma.certification.create({
      data: {
        candidateId: profile.id,
        name: certificateName,
        issuingOrg: course.provider,
        issueDate: new Date(),
        credentialId: this.formatLearningCertificateId(course.id, user.id),
        credentialUrl: `${baseUrl}/candidate/learning?courseId=${encodeURIComponent(course.id)}`,
      },
    })

    await this.notificationsService.create({
      userId,
      title: 'Certificate Issued',
      message: `Your certificate for ${course.title} has been issued successfully.`,
      type: 'ALERT',
      link: '/candidate/learning',
      metadata: {
        certificateId: persistedCertificate.id,
        courseId: course.id,
      },
    })

    const recipientName =
      `${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim() ||
      `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() ||
      this.deriveDisplayNameFromEmail(user.email) ||
      'Candidate'

    try {
      await this.emailService.sendLearningCertificateEmail({
        email: user.email,
        recipientName,
        courseTitle: course.title,
        providerName: course.provider,
        category: course.category,
        issueDate: persistedCertificate.issueDate?.toLocaleDateString('en-IN') ?? new Date().toLocaleDateString('en-IN'),
        credentialId: persistedCertificate.credentialId,
        certificateUrl: persistedCertificate.credentialUrl,
      })
    } catch (error: any) {
      this.logger.error(
        `Failed to send learning certificate email to ${user.email}: ${error?.message ?? 'Unknown error'}`,
      )
    }

    return {
      success: true,
      alreadyIssued: Boolean(existingCertificate),
      certificate: persistedCertificate,
    }
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } })
    if (!user || !user.passwordHash) throw new NotFoundException('User not found')
    const valid = await bcrypt.compare(currentPassword, user.passwordHash)
    if (!valid) throw new UnauthorizedException('Current password is incorrect')
    const hash = await bcrypt.hash(newPassword, 12)
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash: hash } })
    return { message: 'Password changed successfully' }
  }

  async getMyInterviews(userId: string) {
    return this.prisma.interview.findMany({
      where: { application: { candidate: { userId } } },
      include: {
        application: {
          include: {
            opportunity: {
              select: {
                title: true,
                type: true,
                company: { select: { name: true, logoUrl: true } },
              },
            },
          },
        },
      },
      orderBy: { scheduledAt: 'desc' },
    })
  }

  async searchCandidates(filters: {
    requesterRole?: string;
    search?: string;
    location?: string;
    openToWork?: boolean;
    category?: string;
    instituteId?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(filters.limit) || 20));
    const includeInternalFlags = ['ADMIN', 'SUPER_ADMIN', 'SUPPORT'].includes(String(filters.requesterRole ?? ''));
    const where: any = { user: { role: { in: ['CANDIDATE', 'STUDENT'] }, deletedAt: null }, isPublic: true };

    if (filters.openToWork) {
      where.isOpenToWork = true;
    }

    if (filters.category === 'DIRECT') {
      where.instituteId = null
    } else if (filters.category === 'INSTITUTE') {
      where.instituteId = filters.instituteId || { not: null }
    }

    if (filters.instituteId) {
      where.instituteId = filters.instituteId
    }

    const profiles = await this.prisma.candidateProfile.findMany({
      where,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        displayName: true,
        headline: true,
        avatarUrl: true,
        currentLocation: true,
        isOpenToWork: true,
        careerScore: true,
        instituteId: true,
        institute: {
          select: {
            id: true,
            name: true,
            city: true,
            state: true,
          },
        },
        user: {
          select: {
            id: true,
            role: true,
            email: true,
            emailVerified: true,
            firstName: true,
            lastName: true,
            metadata: true,
          },
        },
        skills: { include: { skill: { select: { id: true, name: true } } }, take: 6 },
        education: {
          orderBy: { startDate: 'desc' },
          take: 1,
          select: { instituteName: true, degree: true, fieldOfStudy: true, grade: true },
        },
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
            createdAt: true,
          },
        },
      },
      orderBy: { careerScore: 'desc' },
      take: 200,
    })

    const filteredProfiles = profiles.filter((profile) => {
      const matchesKeyword = this.matchesSearchText(
        [
          profile.firstName,
          profile.lastName,
          profile.headline,
          profile.currentLocation,
          profile.education[0]?.instituteName,
          profile.education[0]?.degree,
          profile.education[0]?.fieldOfStudy,
          ...profile.skills.map((entry) => entry.skill?.name ?? ''),
        ],
        filters.search,
      )

      const matchesLocation = this.matchesSearchText([profile.currentLocation], filters.location)
      return matchesKeyword && matchesLocation
    })

    const total = filteredProfiles.length
    const data = filteredProfiles
      .slice((page - 1) * limit, page * limit)
      .map((profile) => {
        const fallbackFirstName =
          profile.firstName ||
          profile.user?.firstName ||
          profile.displayName?.split(' ')[0] ||
          this.deriveDisplayNameFromEmail(profile.user?.email).split(' ')[0] ||
          'Candidate'

        const fallbackLastName =
          profile.lastName ||
          profile.user?.lastName ||
          profile.displayName?.split(' ').slice(1).join(' ') ||
          this.deriveDisplayNameFromEmail(profile.user?.email).split(' ').slice(1).join(' ') ||
          ''

        const fallbackInstituteName =
          profile.education[0]?.instituteName ||
          profile.institute?.name ||
          ''

        const fallbackLocation =
          profile.currentLocation ||
          [profile.institute?.city, profile.institute?.state].filter(Boolean).join(', ') ||
          ((profile.user?.metadata as Record<string, unknown> | null)?.currentLocation as string | undefined) ||
          ''

        const primaryResume = profile.resumes.find((resume) => resume.isDefault) ?? profile.resumes[0] ?? null

        return {
          ...profile,
          firstName: fallbackFirstName,
          lastName: fallbackLastName,
          headline:
            profile.headline ||
            (profile.user?.role === 'STUDENT' ? 'Student Candidate' : 'Candidate Profile'),
          currentLocation: fallbackLocation,
          candidateCategory: profile.instituteId ? 'INSTITUTE' : 'DIRECT',
          sourceLabel: profile.instituteId ? 'Institute Candidate' : 'Direct Candidate',
          contactEmail: profile.user?.email ?? null,
          internalFlags: includeInternalFlags
            ? {
                needsVerificationReview: !profile.user?.emailVerified,
              }
            : undefined,
          education: profile.education.map((entry) => ({
            institution: entry.instituteName,
            degree: entry.degree,
            fieldOfStudy: entry.fieldOfStudy,
            gpa: entry.grade,
          })),
          primaryEducation: fallbackInstituteName
            ? {
                institution: fallbackInstituteName,
                degree: profile.education[0]?.degree ?? '',
                fieldOfStudy: profile.education[0]?.fieldOfStudy ?? '',
                gpa: profile.education[0]?.grade ?? '',
              }
            : null,
          primaryResume,
        }
      })

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async getCandidateDashboard(userId: string) {
    const upcomingInterviews = await this.prisma.interview.findMany({
      where: {
        application: { candidate: { userId } },
        scheduledAt: { gte: new Date() },
      },
      include: {
        application: {
          include: {
            opportunity: {
              select: {
                title: true,
                type: true,
                company: { select: { name: true, logoUrl: true } },
              },
            },
          },
        },
      },
      orderBy: { scheduledAt: 'asc' },
      take: 3,
    })
    return { upcomingInterviews }
  }

  async getCandidateRecommendations(userId: string) {
    const learningCatalog = await this.loadLearningRecommendationCatalog()
    const profile = await this.prisma.candidateProfile.findUnique({
      where: { userId },
      select: {
        id: true,
        headline: true,
        bio: true,
        currentLocation: true,
        studentId: true,
        skills: {
          include: {
            skill: {
              select: { name: true },
            },
          },
        },
        education: {
          orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
          select: {
            degree: true,
            fieldOfStudy: true,
            instituteName: true,
            grade: true,
          },
        },
        experience: {
          orderBy: { startDate: 'desc' },
          select: {
            title: true,
            companyName: true,
            description: true,
            skills: true,
            location: true,
          },
        },
        resumes: {
          orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
          select: {
            id: true,
            title: true,
            isDefault: true,
            createdAt: true,
            content: true,
          },
        },
      },
    })

    if (!profile) {
      throw new NotFoundException('Candidate profile not found')
    }

    const primaryResume = profile.resumes.find((resume) => resume.isDefault) ?? profile.resumes[0] ?? null
    const resumeContent = (primaryResume?.content as Record<string, unknown> | null) ?? {}
    const extractedResumeText = String(resumeContent.extractedText ?? '').trim()
    const profileSkillNames = profile.skills.map((entry) => entry.skill?.name ?? '').filter(Boolean)
    const educationSignals = profile.education.flatMap((entry) => [entry.degree, entry.fieldOfStudy, entry.instituteName, entry.grade])
    const experienceSignals = profile.experience.flatMap((entry) => [entry.title, entry.companyName, entry.description, entry.location, ...(entry.skills ?? [])])
    const resumeSignals = this.extractResumeSignalPhrases(extractedResumeText)
    const sourceSignals = Array.from(
      new Set(
        [
          profile.headline,
          profile.bio,
          profile.currentLocation,
          ...profileSkillNames,
          ...educationSignals,
          ...experienceSignals,
          ...resumeSignals,
        ]
          .map((value) => String(value ?? '').trim())
          .filter(Boolean),
      ),
    )

    const hasRecommendationSignals = sourceSignals.length > 0

    const recommendedAssessments = this.assessmentRecommendationCatalog
      .map((assessment) => {
        const matchedSkills = this.findKeywordMatches(sourceSignals, assessment.keywords)
        return {
          id: assessment.id,
          title: assessment.title,
          category: assessment.category,
          duration: assessment.duration,
          questions: assessment.questions,
          difficulty: assessment.difficulty,
          matchedSkills,
          matchScore: matchedSkills.length,
          reason: matchedSkills.length > 0
            ? `Recommended because your profile matches ${matchedSkills.slice(0, 3).join(', ')}`
            : 'Recommended to strengthen your profile',
        }
      })
      .filter((assessment) => assessment.matchScore > 0)
      .sort((left, right) => right.matchScore - left.matchScore || left.title.localeCompare(right.title))

    const assessments = hasRecommendationSignals ? recommendedAssessments.slice(0, 4) : []

    const recommendedLearning = learningCatalog
      .map((course) => {
        const matchedSkills = this.findKeywordMatches(sourceSignals, course.keywords)
        return {
          id: course.id,
          title: course.title,
          provider: course.provider,
          category: course.category,
          level: course.level,
          rating: course.rating,
          duration: course.duration,
          progress: 0,
          enrolled: false,
          completed: false,
          matchedSkills,
          matchScore: matchedSkills.length,
          reason: matchedSkills.length > 0
            ? `Matched from your resume/profile: ${matchedSkills.slice(0, 3).join(', ')}`
            : '',
          lessons: course.lessons.map((lesson) => ({
            ...lesson,
            done: false,
          })),
        }
      })
      .sort((left, right) => right.matchScore - left.matchScore || left.title.localeCompare(right.title))

    const learning = recommendedLearning.map((course) => ({
      ...course,
      reason: course.reason || 'Learning content available from the uploaded course workbook.',
    }))

    const matchedSkills = Array.from(
      new Set([
        ...assessments.flatMap((assessment) => assessment.matchedSkills),
        ...learning.flatMap((course) => course.matchedSkills),
      ]),
    )

    return {
      profileSignals: {
        profileSkills: profileSkillNames,
        education: profile.education.map((entry) => ({
          degree: entry.degree,
          fieldOfStudy: entry.fieldOfStudy,
          instituteName: entry.instituteName,
        })),
        hasResume: Boolean(primaryResume),
        resumeTitle: primaryResume?.title ?? null,
      },
      matchedSkills,
      assessments,
      learning,
    }
  }
}
