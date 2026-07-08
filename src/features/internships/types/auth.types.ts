export enum InternUserRole {
  CANDIDATE = 'CANDIDATE',
  STUDENT = 'STUDENT',
  EMPLOYER = 'EMPLOYER',
  RECRUITER = 'RECRUITER',
  INTERVIEWER = 'INTERVIEWER',
  ADMIN = 'ADMIN',
  MENTOR = 'MENTOR',
  TPO = 'TPO',
  PLACEMENT_OFFICER = 'PLACEMENT_OFFICER',
}

export enum InternUserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED',
  DELETED = 'DELETED',
}

export interface InternUser {
  id: string;
  email: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  role: InternUserRole;
  status: InternUserStatus;
  profileCompleteness: number;
  isOpenToWork: boolean;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InternCandidateProfile {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  headline?: string;
  bio?: string;
  avatarUrl?: string;
  profileImage?: string;
  coverImageUrl?: string;
  careerScore?: number;
  isOpenToWork: boolean;
  location?: string;
  currentLocation?: string;
  preferredLocations?: string[];
  experience?: InternExperience[];
  yearsOfExperience?: number;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  websiteUrl?: string;
  education?: InternEducation[];
  skills?: InternCandidateSkill[];
  certifications?: InternCertification[];
  projects?: InternProject[];
  socialLinks?: InternSocialLink[];
  createdAt: string;
  updatedAt: string;
}

export interface InternEducation {
  id: string;
  candidateId: string;
  instituteName: string;
  degree: string;
  fieldOfStudy: string;
  startDate: string;
  endDate?: string;
  isCurrentlyEnrolled: boolean;
  grade?: string;
  description?: string;
  createdAt: string;
}

export interface InternCandidateSkill {
  id: string;
  candidateId: string;
  skillId: string;
  skillName: string;
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
  yearsOfExperience?: number;
  endorsementCount: number;
  createdAt: string;
}

export interface InternExperience {
  id: string;
  candidateId: string;
  companyName: string;
  title: string;
  employmentType?: string;
  location?: string;
  startDate: string;
  endDate?: string;
  isCurrentRole?: boolean;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface InternCertification {
  id: string;
  candidateId: string;
  title: string;
  issuer: string;
  issueDate: string;
  expirationDate?: string;
  credentialUrl?: string;
  credentialId?: string;
  createdAt: string;
}

export interface InternProject {
  id: string;
  candidateId: string;
  title: string;
  description: string;
  link?: string;
  technologies: string[];
  startDate: string;
  endDate?: string;
  createdAt: string;
}

export interface InternSocialLink {
  id: string;
  candidateId: string;
  platform: string;
  url: string;
  createdAt: string;
}

export interface InternAuthResponse {
  accessToken: string;
  refreshToken: string;
  user: InternUser;
  expiresIn: number;
}

export interface InternLoginRequest {
  email: string;
  password: string;
}

export interface InternSignUpRequest {
  email: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
  phone?: string;
  agreeToTerms: boolean;
}

export interface InternForgotPasswordRequest {
  email: string;
}

export interface InternResetPasswordRequest {
  token: string;
  newPassword: string;
  confirmPassword: string;
}

export interface InternVerifyOTPRequest {
  email: string;
  otp: string;
}

export interface InternRefreshTokenRequest {
  refreshToken: string;
}
