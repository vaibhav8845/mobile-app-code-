export enum InternInterviewStatus {
  SCHEDULED = 'SCHEDULED',
  CONFIRMED = 'CONFIRMED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  NO_SHOW = 'NO_SHOW',
  RESCHEDULED = 'RESCHEDULED',
}

export enum InternInterviewType {
  PHONE = 'PHONE',
  VIDEO = 'VIDEO',
  IN_PERSON = 'IN_PERSON',
  TECHNICAL = 'TECHNICAL',
  HR = 'HR',
  GROUP = 'GROUP',
  ASSESSMENT = 'ASSESSMENT',
}

export interface InternInterview {
  id: string;
  applicationId: string;
  candidateId: string;
  interviewerId?: string;
  type: InternInterviewType;
  mode?: string;
  status: InternInterviewStatus;
  title?: string;
  description?: string;
  scheduledAt: string;
  proposedScheduledAt?: string;
  estimatedDuration?: number;
  meetingLink?: string;
  locationDetails?: string;
  timezone?: string;
  round?: string;
  roundNumber?: number;
  interviewerName?: string;
  recruiterName?: string;
  employerNote?: string;
  candidateResponseNote?: string;
  latestAction?: string;
  isResponsePending?: boolean;
  feedback?: string;
  rating?: number;
  notes?: string;
  recordingUrl?: string;
  application?: any;
  opportunity?: any;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleInternInterviewRequest {
  applicationId: string;
  type: InternInterviewType;
  scheduledAt: string;
  estimatedDuration?: number;
  meetingLink?: string;
  locationDetails?: string;
  timezone?: string;
  title?: string;
  description?: string;
}

export interface InternInterviewFeedback {
  rating: number;
  feedback: string;
  notes?: string;
}

export interface InternInterviewsResponse {
  data: InternInterview[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
