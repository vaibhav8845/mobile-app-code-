export enum AssessmentType {
  APTITUDE = 'APTITUDE',
  TECHNICAL = 'TECHNICAL',
  CODING = 'CODING',
  PERSONALITY = 'PERSONALITY',
  PSYCHOMETRIC = 'PSYCHOMETRIC',
  MCQ = 'MCQ',
}

export enum AssessmentStatus {
  NOT_STARTED = 'NOT_STARTED',
  IN_PROGRESS = 'IN_PROGRESS',
  SUBMITTED = 'SUBMITTED',
  GRADED = 'GRADED',
}

export interface Assessment {
  id: string;
  applicationId: string;
  title: string;
  description?: string;
  type: AssessmentType;
  status: AssessmentStatus;
  duration: number;
  totalMarks: number;
  passingMarks?: number;
  questionsCount: number;
  category?: string;
  difficulty?: string;
  matchedSkills?: string[];
  reason?: string;
  startedAt?: string;
  submittedAt?: string;
  completedAt?: string;
  score?: number;
  percentile?: number;
  feedback?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssessmentQuestion {
  id: string;
  assessmentId: string;
  text: string;
  type: 'MCQ' | 'SHORT_ANSWER' | 'LONG_ANSWER' | 'CODE' | 'ESSAY';
  options?: { id: string; text: string; isCorrect?: boolean }[];
  marks: number;
  sequence: number;
  metadata?: Record<string, any>;
}

export interface AssessmentAttempt {
  id: string;
  assessmentId: string;
  candidateId: string;
  startedAt: string;
  submittedAt?: string;
  answers: AssessmentAnswer[];
  totalScore?: number;
  status: AssessmentStatus;
}

export interface AssessmentAnswer {
  questionId: string;
  selectedOption?: string;
  text?: string;
  score?: number;
  isCorrect?: boolean;
  timeSpent?: number;
}

export interface AssessmentsResponse {
  data: Assessment[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
