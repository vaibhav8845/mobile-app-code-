import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  name: process.env.APP_NAME || 'Interviewaxis',
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 4000,
  apiPrefix: process.env.API_PREFIX || 'api',
  corsOrigins: process.env.CORS_ORIGINS || 'http://localhost:3000',
  throttleTtl: parseInt(process.env.THROTTLE_TTL, 10) || 60000,
  throttleLimit: parseInt(process.env.THROTTLE_LIMIT, 10) || 100,
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS, 10) || 12,
  emailFrom: process.env.EMAIL_FROM || 'noreply@interviewaxis.com',
  emailFromName: process.env.EMAIL_FROM_NAME || 'Interviewaxis',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@interviewaxis.com',
}));
