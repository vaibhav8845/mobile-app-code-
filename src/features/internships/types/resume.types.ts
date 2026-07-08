export enum InternResumeTemplate {
  CLASSIC = 'CLASSIC',
  MODERN = 'MODERN',
  SIMPLE = 'SIMPLE',
  PROFESSIONAL = 'PROFESSIONAL',
  CREATIVE = 'CREATIVE',
}

export interface InternResume {
  id: string;
  candidateId: string;
  title: string;
  template: InternResumeTemplate;
  content: InternResumeContent;
  atsScore?: number;
  pdfUrl?: string;
  isDefault: boolean;
  isPublic: boolean;
  views?: number;
  downloads?: number;
  createdAt: string;
  updatedAt: string;
}

export interface InternResumeContent {
  personalInfo: {
    fullName: string;
    email: string;
    phone: string;
    location?: string;
    headline?: string;
    summary?: string;
    profileImage?: string;
  };
  education: InternEducationItem[];
  experience: InternExperienceItem[];
  skills: InternSkillItem[];
  certifications?: InternCertificationItem[];
  projects?: InternProjectItem[];
  languages?: InternLanguageItem[];
  socialLinks?: { platform: string; url: string }[];
}

export interface InternEducationItem {
  id: string;
  instituteName: string;
  degree: string;
  fieldOfStudy: string;
  startDate: string;
  endDate?: string;
  grade?: string;
  description?: string;
}

export interface InternExperienceItem {
  id: string;
  companyName: string;
  jobTitle: string;
  startDate: string;
  endDate?: string;
  isCurrentlyWorking?: boolean;
  description?: string;
  skills?: string[];
}

export interface InternSkillItem {
  id: string;
  name: string;
  level?: string;
  endorsements?: number;
}

export interface InternCertificationItem {
  id: string;
  title: string;
  issuer: string;
  issueDate: string;
  expirationDate?: string;
  credentialUrl?: string;
}

export interface InternProjectItem {
  id: string;
  title: string;
  description: string;
  link?: string;
  technologies: string[];
}

export interface InternLanguageItem {
  id: string;
  language: string;
  proficiency: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'FLUENT' | 'NATIVE';
}

export interface CreateInternResumeRequest {
  title: string;
  template: InternResumeTemplate;
  content: InternResumeContent;
}

export interface UpdateInternResumeRequest {
  title?: string;
  template?: InternResumeTemplate;
  content?: Partial<InternResumeContent>;
  isDefault?: boolean;
  isPublic?: boolean;
}

export interface InternResumesResponse {
  data: InternResume[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
