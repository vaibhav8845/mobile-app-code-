// Auth Form Data
export interface LoginFormData {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterFormData {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  agreeToTerms: boolean;
}

// API Request/Response Types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface AuthResponse {
  user: {
    id: string;
    name: string;
    email: string;
  };
  token: string;
}

export interface ApiResponse<T> {
  data?: T;
  message?: string;
  errors?: Record<string, string[]>;
}

// User Interface
export interface User {
  id: number;
  email: string;
  name: string;
}

// Resume Builder Types
export interface ResumeBasics {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  headline: string;
  summary: string;
  picture?: string;
  profiles?: {
    network: string;
    username: string;
    url?: string;
  }[];
}

export interface ResumeExperience {
  id: string;
  company: string;
  position: string;
  location: string;
  website?: string;
  dateRange?: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

export interface ResumeEducation {
  id: string;
  institution: string;
  degree: string;
  field: string;
  location: string;
  website?: string;
  dateRange?: string;
  startDate: string;
  endDate: string;
  current: boolean;
  gpa?: string;
  description: string;
}

export interface ResumeSkill {
  id: string;
  name: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert' | string;
  keywords?: string[];
  description?: string;
  levelValue?: number; // numeric 1-4 mapping to Beginner..Expert
}

export interface ResumeCertification {
  id: string;
  name: string;
  issuer: string;
  date?: string;
  year?: string;
  url?: string;
  summary?: string;
}

export interface ResumeAward {
  id: string;
  title: string;
  awarder?: string;
  date?: string;
  website?: string;
  summary?: string;
}

export interface ResumePublication {
  id: string;
  name: string;
  publisher?: string;
  date?: string;
  url?: string;
  summary?: string;
}

export interface ResumeVolunteer {
  id: string;
  organization: string;
  position?: string;
  date?: string;
  location?: string;
  website?: string;
  summary?: string;
}

export interface ResumeProject {
  id: string;
  name: string;
  description: string;
  role?: string;
  url?: string;
  dateRange?: string;
  keywords?: string[];
}

export interface ResumeReference {
  id: string;
  name: string;
  relationship?: string;
  phone?: string;
  email?: string;
  description?: string;
  summary?: string;
}

export interface ResumeData {
  id: string;
  templateName: string;
  basics: ResumeBasics;
  experience: ResumeExperience[];
  education: ResumeEducation[];
  skills: ResumeSkill[];
  certifications: ResumeCertification[];
  projects: ResumeProject[];
  awards?: ResumeAward[];
  publications?: ResumePublication[];
  volunteer?: ResumeVolunteer[];
  references?: ResumeReference[];
  languages: Array<string | {name: string; description?: string; level?: number}>;
  interests?: {name: string; keywords?: string[]}[];
  custom?: Record<string, any>;
  css?: { value: string; visible: boolean };
  layout?: string[][][]; // pages -> [mainColumn[], sidebarColumn[]]
  lastUpdated: string;
  // Job description matching fields
  suggestedMissions?: string[];
  currentSkills?: {id: string; name: string; level: string | number; visible: boolean}[];
  missingSkills?: {id: string; name: string; level: string | number; visible: boolean}[];
}

// API Resume Types (matching backend response)
export interface ApiResumeBasics {
  url: {
    href: string;
    label: string;
  };
  name: string;
  email: string;
  phone: string;
  picture: {
    url: string;
    size: number;
    effects: {
      border: boolean;
      hidden: boolean;
      grayscale: boolean;
    };
    aspectRatio: number;
    borderRadius: number;
  };
  headline: string;
  location: string;
  customFields: any[];
}

export interface ApiResumeMetadata {
  css: {
    value: string;
    visible: boolean;
  };
  page: {
    format: string;
    margin: number;
    options: {
      breakLine: boolean;
      pageNumbers: boolean;
    };
  };
  notes: string;
  theme: {
    text: string;
    primary: string;
    background: string;
  };
  layout: any[][];
  template: string;
  typography: {
    font: {
      size: number;
      family: string;
      subset: string;
      variants: string[];
    };
    hideIcons: boolean;
    lineHeight: number;
    underlineLinks: boolean;
  };
}

export interface ApiResumeSection {
  id: string;
  name: string;
  items?: any[];
  columns: number;
  visible: boolean;
  separateLinks: boolean;
  content?: string;
}

export interface ApiResumeSections {
  awards: ApiResumeSection;
  custom: Record<string, ApiResumeSection>;
  skills: ApiResumeSection;
  summary: ApiResumeSection;
  profiles: ApiResumeSection;
  projects: ApiResumeSection;
  education: ApiResumeSection;
  interests: ApiResumeSection;
  languages: ApiResumeSection;
  volunteer: ApiResumeSection;
  experience: ApiResumeSection;
  references: ApiResumeSection;
  publications: ApiResumeSection;
  certifications: ApiResumeSection;
}

export interface ApiResumeData {
  basics: ApiResumeBasics;
  metadata: ApiResumeMetadata;
  sections: ApiResumeSections;
}

export interface ApiResume {
  id: string;
  title: string;
  slug: string;
  data: ApiResumeData;
  visibility: 'public' | 'private';
  locked: boolean;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

// Interview API Types
export interface Category {
  id: number;
  name: string;
}

export interface Subcategory {
  id: number;
  category_id: number;
  name: string;
  subimage: string;
  created_at: string;
  updated_at: string;
}

export interface ChildCategory {
  id: number;
  category_id: number;
  subcategory_id: number;
  name: string;
  childcatimage: string;
  status: string;
  created_at: string;
  updated_at: string;
  image_url: string;
}

export interface Question {
  id: number;
  sub_category: string;
  level_type: string;
  question: string;
  questionNumber: string;
  audio: string;
}

export interface WebhookRequest {
  question: string;
  questionNumber: string;
}

export interface WebhookResponse {
  video: string;
}

// Interview Report Types
export interface InterviewReportListItem {
  interview_id: string;
  user_id: number;
  user_name: string;
  aggregate_score: string;
  created_at: string;
}

export interface InterviewReportQuestion {
  realquestion: string;
  question: string;
  userAnswer: string | null;
  similarityScore: number;
  correct_answer?: string;
  answered: boolean;
  skipped: boolean;
  unanswered?: boolean;
  timeTaken: string;
  totaltime: string;
}

export interface InterviewReportTechnology {
  id: number;
  category_id: number;
  subcategory_id: number;
  name: string;
  childcatimage: string;
  status: string;
}

export interface InterviewReportCategory {
  id: number;
  name: string;
}

export interface InterviewReportDetail {
  interview: {
    id: number;
    interview_id: string;
    user_id: number;
    user_name: string;
    email: string | null;
    experience: string;
    interview_type: string;
    industry: string;
    technologies_selected: string;
    level_selected: string;
    individual_scores: string;
    aggregate_score: string;
    questions_skipped: number;
    allquestions: string;
    time_taken_per_question: string;
    total_time_taken: string;
    previous_interviews: any;
    course_suggestion: any;
    credits_left: any;
    credits_used: any;
    user_role: string;
    created_at: string;
    updated_at: string;
  };
  technologies: InterviewReportTechnology[];
  category: InterviewReportCategory;
  scores: {
    QA: Record<string, number>;
  };
}

export interface InterviewReportsListResponse {
  status: number;
  total: number;
  data: InterviewReportListItem[];
}

export interface InterviewReportDetailResponse {
  status: number;
  data: InterviewReportDetail;
}

// Navigation Types
export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  VerifyOTP: { email: string };
  ResetPassword: { email: string; otp: string };
  Home: undefined;
  MainTabs: {
    screen?: 'Home' | 'Dashboard' | 'Interview' | 'Resume' | 'Library' | 'Subscription' | 'Profile' | 'Internship';
  } | undefined;
  Internship: undefined;
  Profile: undefined;
  EditProfile: undefined;
  ChangePassword: undefined;
  Analytics: undefined;
  Transfer: undefined;
  Library: undefined;
  ResumesList: undefined;
  ResumeBuilder: { 
    resumeId?: string; 
    templateId?: string;
    selectedTemplate?: any;
    extractedData?: Partial<ResumeData>;
    extractedText?: string;
    sourceAction?: string;
  };
  TemplateSelection: { 
    heading?: string; 
    randomName?: string;
    title?: string;
    slug?: string;
    file?: any;
    jobDescription?: string;
  } | undefined;
  ResumePreview: { 
    resumeData: ResumeData; 
    template: any; 
    customColor?: string; 
    customFont?: string; 
  };
  SelectOptions: undefined;
  ResumeActions: undefined;
  TransformResumesList: undefined;
  ModifyResume: undefined;
  ResumeModifier: {
    title: string;
    slug: string;
    file: any;
    jobDescription?: string;
    templateId: string;
  };
  InterviewCredits: undefined;
  InterviewType: undefined;
  InterviewDomain: { fromCustom?: boolean } | undefined;
  InterviewCategory: { domain?: string; categoryId?: number } | undefined;
  InterviewSubcategory: { category: string; categoryId: number; subcategoryId?: number };
  InterviewLevel: { categoryId: number; subcategoryId: number; selectedTechnologies: string[]; selectedTechnologyIds: number[] };
  InterviewInstructions: {
    categoryId: number;
    subcategoryId: number;
    selectedTechnologies: string[];
    selectedTechnologyIds: number[];
    level: string;
    customFields?: any;
  };
  InterviewVideo: { selectedFields: any };
  InterviewAudio: { selectedFields: any };
  DomainOtherForm: undefined;
  InterviewReportsList: undefined;
  InterviewReportDetail: { interviewId: string; fromInterview?: boolean };
  PrivacyPolicy: undefined;
  FAQ: undefined;
  Quiz: undefined;
};
