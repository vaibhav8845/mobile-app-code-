export enum CampusDriveStatus {
  ACTIVE = 'ACTIVE',
  UPCOMING = 'UPCOMING',
  REGISTRATION_OPEN = 'REGISTRATION_OPEN',
  CLOSED = 'CLOSED',
  COMPLETED = 'COMPLETED',
}

export interface CampusDrive {
  id: string;
  companyId: string;
  company?: any;
  title: string;
  description: string;
  status: CampusDriveStatus | string;
  approvalStatus?: 'PENDING' | 'APPROVED' | 'DECLINED';
  startDate: string;
  endDate: string;
  driveDate?: string;
  registrationDeadline: string;
  totalPositions: number;
  totalRegistered?: number;
  eligibilityCriteria: EligibilityCriteria;
  opportunities: Array<string | { id: string; title?: string; type?: string; status?: string }>;
  registrationStatus?: 'NOT_REGISTERED' | 'REGISTERED' | 'ELIGIBLE' | 'INELIGIBLE';
  registeredAt?: string;
  isEligible?: boolean;
  ineligibilityReason?: string;
  venue?: string;
  institutes?: Array<{
    id: string;
    name: string;
    city?: string | null;
    state?: string | null;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface EligibilityCriteria {
  minCgpa?: number;
  maxBacklogs?: number;
  allowedBranches?: string[];
  allowedYears?: string[];
  allowedGender?: string;
  allowedCategories?: string[];
  otherCriteria?: string[];
}

export interface DriveRegistration {
  id: string;
  driveId: string;
  candidateId: string;
  isEligible: boolean;
  ineligibilityReason?: string;
  registeredAt: string;
  verifiedAt?: string;
  createdAt: string;
}

export interface CampusDrivesResponse {
  data: CampusDrive[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
