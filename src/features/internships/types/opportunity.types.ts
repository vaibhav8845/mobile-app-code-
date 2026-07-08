export enum OpportunityType {
  INTERNSHIP = 'INTERNSHIP',
  FRESHER_JOB = 'FRESHER_JOB',
  FULL_TIME = 'FULL_TIME',
  PART_TIME = 'PART_TIME',
  CONTRACT = 'CONTRACT',
}

export enum WorkMode {
  REMOTE = 'REMOTE',
  HYBRID = 'HYBRID',
  ONSITE = 'ONSITE',
}

export interface Opportunity {
  id: string;
  companyId: string;
  company?: Company;
  title: string;
  type: OpportunityType;
  description: string;
  requirements: string[];
  qualifications: string[];
  responsibilities: string[];
  workMode: WorkMode;
  location?: string;
  salaryMin?: number;
  salaryMax?: number;
  stipend?: number;
  currency: string;
  duration?: number;
  durationUnit?: 'WEEKS' | 'MONTHS' | 'YEARS';
  requiredSkills: string[];
  minimumExperience?: number;
  applicationDeadline?: string;
  totalApplications?: number;
  totalHired?: number;
  isSaved?: boolean;
  hasApplied?: boolean;
  postedDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface Company {
  id: string;
  name: string;
  logo?: string;
  website?: string;
  industry?: string;
  size?: string;
  location?: string;
  description?: string;
  followersCount?: number;
  isFollowing?: boolean;
}

export interface SearchOpportunitiesRequest {
  query?: string;
  type?: OpportunityType;
  workMode?: WorkMode;
  location?: string;
  salaryMin?: number;
  salaryMax?: number;
  skills?: string[];
  experience?: number;
  page?: number;
  pageSize?: number;
  sortBy?: 'RECENT' | 'RELEVANT' | 'SALARY' | 'TRENDING';
}

export interface OpportunitiesResponse {
  data: Opportunity[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
