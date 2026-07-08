"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var AuthService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const bcrypt = require("bcryptjs");
const uuid_1 = require("uuid");
const prisma_service_1 = require("../../database/prisma.service");
const users_service_1 = require("../users/users.service");
const email_service_1 = require("../../common/services/email.service");
const client_1 = require("@prisma/client");
let AuthService = AuthService_1 = class AuthService {
    constructor(prisma, usersService, jwtService, configService, emailService) {
        this.prisma = prisma;
        this.usersService = usersService;
        this.jwtService = jwtService;
        this.configService = configService;
        this.emailService = emailService;
        this.logger = new common_1.Logger(AuthService_1.name);
    }
    async register(dto) {
        const existing = await this.prisma.user.findUnique({
            where: { email: dto.email.toLowerCase() },
        });
        if (existing) {
            throw new common_1.ConflictException('An account with this email already exists');
        }
        const rounds = this.configService.get('app.bcryptRounds', 12);
        const passwordHash = await bcrypt.hash(dto.password, rounds);
        const referralCode = this.generateReferralCode();
        const user = await this.prisma.user.create({
            data: {
                email: dto.email.toLowerCase(),
                phone: dto.phone,
                passwordHash,
                role: dto.role || client_1.UserRole.CANDIDATE,
                status: client_1.UserStatus.PENDING_VERIFICATION,
                referralCode,
                referredById: dto.referralCode
                    ? await this.findUserByReferralCode(dto.referralCode)
                    : null,
            },
        });
        await this.createRoleProfile(user.id, dto);
        await this.sendVerificationEmail(user);
        const tokens = await this.generateTokens(user.id, user.email, user.role);
        this.logger.log(`New user registered: ${user.email} (${user.role})`);
        return {
            user: this.sanitizeUser(user),
            ...tokens,
            message: 'Account created. Please verify your email.',
        };
    }
    async login(dto, ipAddress, userAgent) {
        const user = await this.prisma.user.findUnique({
            where: { email: dto.email.toLowerCase() },
        });
        if (!user || !user.passwordHash) {
            throw new common_1.UnauthorizedException('Invalid email or password');
        }
        if (user.lockedUntil && user.lockedUntil > new Date()) {
            const minutes = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
            throw new common_1.ForbiddenException(`Account locked. Try again in ${minutes} minutes.`);
        }
        const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
        if (!passwordValid) {
            await this.handleFailedLogin(user);
            throw new common_1.UnauthorizedException('Invalid email or password');
        }
        if (user.status === client_1.UserStatus.SUSPENDED) {
            throw new common_1.ForbiddenException('Your account has been suspended. Contact support.');
        }
        if (user.status === client_1.UserStatus.BANNED) {
            throw new common_1.ForbiddenException('Your account has been permanently banned.');
        }
        await this.prisma.user.update({
            where: { id: user.id },
            data: {
                lastLoginAt: new Date(),
                lastLoginIp: ipAddress,
                loginCount: { increment: 1 },
                failedLoginCount: 0,
                lockedUntil: null,
            },
        });
        const tokens = await this.generateTokens(user.id, user.email, user.role);
        await this.prisma.session.create({
            data: {
                userId: user.id,
                token: tokens.accessToken,
                ipAddress,
                userAgent,
                expiresAt: new Date(Date.now() + 15 * 60 * 1000),
            },
        });
        this.logger.log(`User logged in: ${user.email}`);
        return {
            user: this.sanitizeUser(user),
            ...tokens,
        };
    }
    async refreshToken(refreshToken) {
        try {
            const payload = this.jwtService.verify(refreshToken, {
                secret: this.configService.get('jwt.refreshSecret'),
            });
            const storedToken = await this.prisma.refreshToken.findUnique({
                where: { token: refreshToken },
            });
            if (!storedToken || storedToken.isRevoked) {
                if (storedToken && !storedToken.isRevoked) {
                    await this.revokeTokenFamily(storedToken.family);
                }
                throw new common_1.UnauthorizedException('Invalid refresh token');
            }
            if (storedToken.expiresAt < new Date()) {
                throw new common_1.UnauthorizedException('Refresh token expired');
            }
            await this.prisma.refreshToken.update({
                where: { id: storedToken.id },
                data: { isRevoked: true },
            });
            const user = await this.prisma.user.findUnique({
                where: { id: payload.sub },
            });
            if (!user || user.status !== client_1.UserStatus.ACTIVE) {
                throw new common_1.UnauthorizedException('User not found or inactive');
            }
            return this.generateTokens(user.id, user.email, user.role, storedToken.family);
        }
        catch (error) {
            if (error instanceof common_1.UnauthorizedException)
                throw error;
            throw new common_1.UnauthorizedException('Invalid refresh token');
        }
    }
    async logout(userId, accessToken) {
        await Promise.all([
            this.prisma.session.updateMany({
                where: { userId, token: accessToken },
                data: { isActive: false },
            }),
            this.prisma.refreshToken.updateMany({
                where: { userId, isRevoked: false },
                data: { isRevoked: true },
            }),
        ]);
        this.logger.log(`User logged out: ${userId}`);
    }
    async verifyEmail(userId, code) {
        const otp = await this.prisma.otpCode.findFirst({
            where: {
                userId,
                code,
                purpose: 'EMAIL_VERIFICATION',
                isUsed: false,
                expiresAt: { gt: new Date() },
            },
        });
        if (!otp) {
            throw new common_1.BadRequestException('Invalid or expired verification code');
        }
        await Promise.all([
            this.prisma.user.update({
                where: { id: userId },
                data: {
                    emailVerified: true,
                    status: client_1.UserStatus.ACTIVE,
                    onboardingStep: 1,
                },
            }),
            this.prisma.otpCode.update({
                where: { id: otp.id },
                data: { isUsed: true },
            }),
        ]);
        return { message: 'Email verified successfully' };
    }
    async requestPasswordReset(email) {
        const user = await this.prisma.user.findUnique({
            where: { email: email.toLowerCase() },
        });
        if (!user) {
            return { message: 'If this email exists, a reset link has been sent.' };
        }
        const token = (0, uuid_1.v4)();
        await this.prisma.passwordResetToken.create({
            data: {
                userId: user.id,
                token,
                expiresAt: new Date(Date.now() + 60 * 60 * 1000),
            },
        });
        const frontendUrl = this.configService.get('FRONTEND_URL', 'https://internship.interviewaxis.com');
        const resetUrl = `${frontendUrl}/auth/reset-password?token=${token}`;
        const firstName = user.candidateProfile?.firstName || '';
        try {
            await this.emailService.sendPasswordResetEmail(user.email, firstName, resetUrl);
        }
        catch (err) {
            this.logger.error(`Failed to send password reset email to ${email}: ${err.message}`);
        }
        this.logger.log(`Password reset requested for: ${email}`);
        return { message: 'If this email exists, a reset link has been sent.' };
    }
    async resetPassword(token, newPassword) {
        const resetToken = await this.prisma.passwordResetToken.findUnique({
            where: { token },
        });
        if (!resetToken || resetToken.isUsed || resetToken.expiresAt < new Date()) {
            throw new common_1.BadRequestException('Invalid or expired reset token');
        }
        const rounds = this.configService.get('app.bcryptRounds', 12);
        const passwordHash = await bcrypt.hash(newPassword, rounds);
        await Promise.all([
            this.prisma.user.update({
                where: { id: resetToken.userId },
                data: { passwordHash },
            }),
            this.prisma.passwordResetToken.update({
                where: { id: resetToken.id },
                data: { isUsed: true },
            }),
            this.prisma.refreshToken.updateMany({
                where: { userId: resetToken.userId },
                data: { isRevoked: true },
            }),
        ]);
        return { message: 'Password reset successfully' };
    }
    async validateUser(email, password) {
        const user = await this.prisma.user.findUnique({
            where: { email: email.toLowerCase() },
        });
        if (user && user.passwordHash && await bcrypt.compare(password, user.passwordHash)) {
            return user;
        }
        return null;
    }
    async getProfile(userId) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            include: {
                candidateProfile: true,
                employerProfile: { include: { company: true } },
                instituteProfile: { include: { institute: true } },
            },
        });
        if (!user)
            throw new common_1.UnauthorizedException();
        return this.sanitizeUser(user);
    }
    async generateTokens(userId, email, role, family) {
        const tokenFamily = family || (0, uuid_1.v4)();
        const payload = { sub: userId, email, role };
        const [accessToken, refreshToken] = await Promise.all([
            this.jwtService.signAsync(payload),
            this.jwtService.signAsync(payload, {
                secret: this.configService.get('jwt.refreshSecret'),
                expiresIn: this.configService.get('jwt.refreshExpiresIn'),
            }),
        ]);
        await this.prisma.refreshToken.create({
            data: {
                userId,
                token: refreshToken,
                family: tokenFamily,
                expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            },
        });
        return { accessToken, refreshToken };
    }
    async handleFailedLogin(user) {
        const failedCount = user.failedLoginCount + 1;
        const lockUntil = failedCount >= 5
            ? new Date(Date.now() + 15 * 60 * 1000)
            : null;
        await this.prisma.user.update({
            where: { id: user.id },
            data: { failedLoginCount: failedCount, lockedUntil: lockUntil },
        });
    }
    async revokeTokenFamily(family) {
        await this.prisma.refreshToken.updateMany({
            where: { family },
            data: { isRevoked: true },
        });
    }
    async createRoleProfile(userId, dto) {
        if (!dto.role || dto.role === client_1.UserRole.CANDIDATE || dto.role === client_1.UserRole.STUDENT) {
            await this.prisma.candidateProfile.create({
                data: {
                    userId,
                    firstName: dto.firstName || '',
                    lastName: dto.lastName || '',
                },
            });
        }
    }
    async findUserByReferralCode(code) {
        const user = await this.prisma.user.findUnique({
            where: { referralCode: code },
            select: { id: true },
        });
        return user?.id || null;
    }
    async resendVerificationEmail(email) {
        const user = await this.prisma.user.findUnique({
            where: { email: email.toLowerCase() },
            include: { candidateProfile: true },
        });
        if (!user)
            throw new common_1.NotFoundException('User not found');
        if (user.emailVerified)
            throw new common_1.BadRequestException('Email already verified');
        await this.prisma.otpCode.updateMany({
            where: { userId: user.id, purpose: 'EMAIL_VERIFICATION', isUsed: false },
            data: { isUsed: true },
        });
        await this.sendVerificationEmail(user);
        return { message: 'Verification code resent' };
    }
    async sendVerificationEmail(user) {
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        await this.prisma.otpCode.create({
            data: {
                userId: user.id,
                email: user.email,
                code,
                purpose: 'EMAIL_VERIFICATION',
                expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
            },
        });
        const firstName = user.candidateProfile?.firstName || user.firstName || '';
        try {
            await this.emailService.sendVerificationEmail(user.email, firstName, code);
        }
        catch (err) {
            this.logger.error(`Failed to send verification email to ${user.email}: ${err.message}`);
        }
    }
    async ssoLogin(token) {
        const crypto = require('crypto');
        const SSO_SECRET = 'ia_sso_ia_internship_2024';
        if (!token || typeof token !== 'string') {
            throw new common_1.UnauthorizedException('Invalid SSO token');
        }
        const parts = token.split('.');
        if (parts.length !== 2) {
            throw new common_1.UnauthorizedException('Invalid SSO token format');
        }
        const [payloadB64, sig] = parts;
        const expectedSig = crypto.createHmac('sha256', SSO_SECRET).update(payloadB64).digest('base64url');
        if (sig !== expectedSig) {
            throw new common_1.UnauthorizedException('Invalid SSO token signature');
        }
        let data;
        try {
            data = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
        } catch (e) {
            throw new common_1.UnauthorizedException('Invalid SSO token payload');
        }
        if (!data.exp || data.exp < Math.floor(Date.now() / 1000)) {
            throw new common_1.UnauthorizedException('SSO token expired');
        }
        const email = data.email?.toLowerCase();
        if (!email) {
            throw new common_1.UnauthorizedException('Missing email in SSO token');
        }
        let user = await this.prisma.user.findUnique({ where: { email } });
        if (!user) {
            const nameParts = (data.name || email.split('@')[0]).split(' ');
            user = await this.prisma.user.create({
                data: {
                    email,
                    role: client_1.UserRole.CANDIDATE,
                    status: client_1.UserStatus.ACTIVE,
                    emailVerified: true,
                    referralCode: this.generateReferralCode(),
                    onboardingDone: false,
                    onboardingStep: 0,
                }
            });
            await this.prisma.candidateProfile.create({
                data: {
                    userId: user.id,
                    firstName: nameParts[0] || '',
                    lastName: nameParts.slice(1).join(' ') || '',
                }
            });
            this.logger.log(`SSO: created user ${email}`);
        } else if (user.status === client_1.UserStatus.PENDING_VERIFICATION) {
            user = await this.prisma.user.update({
                where: { id: user.id },
                data: { status: client_1.UserStatus.ACTIVE, emailVerified: true }
            });
            this.logger.log(`SSO: activated user ${email}`);
        }
        if (user.status === client_1.UserStatus.SUSPENDED || user.status === client_1.UserStatus.BANNED) {
            throw new common_1.ForbiddenException('Account suspended');
        }
        const tokens = await this.generateTokens(user.id, user.email, user.role);
        this.logger.log(`SSO login: ${email}`);
        return { user: this.sanitizeUser(user), ...tokens };
    }
    generateReferralCode() {
        return Math.random().toString(36).substring(2, 10).toUpperCase();
    }
    sanitizeUser(user) {
        const { passwordHash, twoFactorSecret, ...safe } = user;
        return safe;
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = AuthService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        users_service_1.UsersService,
        jwt_1.JwtService,
        config_1.ConfigService,
        email_service_1.EmailService])
], AuthService);
