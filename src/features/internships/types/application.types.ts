export enum ApplicationStatus {
  APPLIED = 'APPLIED',
  UNDER_REVIEW = 'UNDER_REVIEW',
  SHORTLISTED = 'SHORTLISTED',
  ASSESSMENT_PENDING = 'ASSESSMENT_PENDING',
  INTERVIEW_SCHEDULED = 'INTERVIEW_SCHEDULED',
  INTERVIEW_COMPLETED = 'INTERVIEW_COMPLETED',
  INTERVIEWED = 'INTERVIEW_COMPLETED',
  OFFER_PENDING = 'OFFER_PENDING',
  OFFER_EXTENDED = 'OFFER_EXTENDED',
  OFFER_ACCEPTED = 'OFFER_ACCEPTED',
  OFFER_DECLINED = 'OFFER_DECLINED',
  HIRED = 'HIRED',
  REJECTED = 'REJECTED',
  WITHDRAWN = 'WITHDRAWN',
  ON_HOLD = 'ON_HOLD',
}

export interface Application {
  id: string;
  candidateId: string;
  opportunityId: string;
  opportunity?: any;
  status: ApplicationStatus;
  coverLetter?: string;
  resumeId?: string;
  customAnswers?: Record<string, string>;
  aiScore?: number;
  isShortlisted: boolean;
  appliedDate: string;
  lastUpdatedDate: string;
  nextSteps?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationTimeline {
  id: string;
  applicationId: string;
  status: ApplicationStatus;
  timestamp: string;
  description: string;
  metadata?: Record<string, any>;
}

export interface SubmitApplicationRequest {
  opportunityId: string;
  resumeId?: string;
  coverLetter?: string;
  customAnswers?: Record<string, string>;
}

export interface ApplicationsResponse {
  data: Application[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
