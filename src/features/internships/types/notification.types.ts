export enum InternNotificationType {
  APPLICATION_UPDATE = 'APPLICATION_UPDATE',
  INTERVIEW_SCHEDULED = 'INTERVIEW_SCHEDULED',
  ASSESSMENT_AVAILABLE = 'ASSESSMENT_AVAILABLE',
  OFFER_RECEIVED = 'OFFER_RECEIVED',
  REJECTION = 'REJECTION',
  PROFILE_ALERT = 'PROFILE_ALERT',
  JOB_RECOMMENDATION = 'JOB_RECOMMENDATION',
  REMINDER = 'REMINDER',
  MESSAGE = 'MESSAGE',
  SYSTEM = 'SYSTEM',
  MESSAGE_RECEIVED = 'MESSAGE_RECEIVED',
  PROFILE_VIEW = 'PROFILE_VIEW',
  DEADLINE_REMINDER = 'DEADLINE_REMINDER',
  DRIVE_INVITATION = 'DRIVE_INVITATION',
  VERIFICATION_UPDATE = 'VERIFICATION_UPDATE',
  SYSTEM_ALERT = 'SYSTEM_ALERT',
  PAYMENT_UPDATE = 'PAYMENT_UPDATE',
  ADMIN_NOTICE = 'ADMIN_NOTICE',
}

export enum InternNotificationChannel {
  IN_APP = 'IN_APP',
  EMAIL = 'EMAIL',
  SMS = 'SMS',
  PUSH = 'PUSH',
  WHATSAPP = 'WHATSAPP',
}

export interface InternNotification {
  id: string;
  recipientId: string;
  title: string;
  body: string;
  message?: string;
  type: InternNotificationType;
  channel: InternNotificationChannel;
  actionUrl?: string;
  actionData?: Record<string, any>;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
  expiredAt?: string;
}

export interface InternNotificationPreferences {
  applicationUpdates: boolean;
  interviewReminders: boolean;
  assessmentNotifications: boolean;
  jobRecommendations: boolean;
  generalUpdates: boolean;
  marketingEmails: boolean;
  channels: {
    inApp: boolean;
    email: boolean;
    sms: boolean;
    push: boolean;
    whatsapp: boolean;
  };
}

export interface InternNotificationsResponse {
  data: InternNotification[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
