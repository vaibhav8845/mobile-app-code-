import { internApiClient } from './api-client';
import { INTERN_API_ENDPOINTS } from '../../constants/api.constants';
import {
  Assessment,
  AssessmentsResponse,
  AssessmentAttempt,
  AssessmentAnswer,
  AssessmentQuestion,
  AssessmentStatus,
  AssessmentType,
} from '../../types/assessment.types';

const assessmentProgressStore = new Map<string, {
  status: AssessmentStatus;
  startedAt?: string;
  submittedAt?: string;
  completedAt?: string;
  score?: number;
  percentile?: number;
  feedback?: string;
}>();

function unwrapPayload(response: any): any {
  if (response?.data?.data !== undefined) return response.data.data;
  if (response?.data !== undefined) return response.data;
  return response;
}

function mapAssessmentType(value: any): AssessmentType {
  const normalized = String(value ?? '').toUpperCase();
  if (normalized.includes('TECH')) return AssessmentType.TECHNICAL;
  if (normalized.includes('CODE')) return AssessmentType.CODING;
  if (normalized.includes('PERSON')) return AssessmentType.PERSONALITY;
  if (normalized.includes('PSYCHO')) return AssessmentType.PSYCHOMETRIC;
  if (normalized.includes('APTITUDE') || normalized.includes('COMMUNICATION')) return AssessmentType.APTITUDE;
  return AssessmentType.MCQ;
}

function buildQuestionBank(item: any): AssessmentQuestion[] {
  const id = String(item?.id ?? '');
  const title = String(item?.title ?? '').toLowerCase();
  const category = String(item?.category ?? '').toLowerCase();

  const makeMcq = (
    suffix: string,
    text: string,
    options: Array<{ id: string; text: string; isCorrect?: boolean }>,
    sequence: number,
  ): AssessmentQuestion => ({
    id: `${id}-${suffix}`,
    assessmentId: id,
    text,
    type: 'MCQ',
    options,
    marks: 5,
    sequence,
  });

  if (title.includes('react') || category.includes('frontend')) {
    return [
      makeMcq('q1', 'Which hook is used to manage local component state in React?', [
        { id: 'a', text: 'useState', isCorrect: true },
        { id: 'b', text: 'useEffect' },
        { id: 'c', text: 'useRef' },
        { id: 'd', text: 'useContext' },
      ], 1),
      makeMcq('q2', 'What does JSX compile into?', [
        { id: 'a', text: 'HTML templates' },
        { id: 'b', text: 'React.createElement calls', isCorrect: true },
        { id: 'c', text: 'CSS modules' },
        { id: 'd', text: 'Browser events' },
      ], 2),
      makeMcq('q3', 'Which prop is best for rendering lists efficiently?', [
        { id: 'a', text: 'index' },
        { id: 'b', text: 'className' },
        { id: 'c', text: 'key', isCorrect: true },
        { id: 'd', text: 'label' },
      ], 3),
      makeMcq('q4', 'Which hook runs side effects after render?', [
        { id: 'a', text: 'useEffect', isCorrect: true },
        { id: 'b', text: 'useMemo' },
        { id: 'c', text: 'useId' },
        { id: 'd', text: 'useLayout' },
      ], 4),
      makeMcq('q5', 'What is the main benefit of component composition?', [
        { id: 'a', text: 'Bigger bundle size' },
        { id: 'b', text: 'Reusable UI building blocks', isCorrect: true },
        { id: 'c', text: 'Direct DOM mutation' },
        { id: 'd', text: 'Skipping props' },
      ], 5),
    ];
  }

  if (title.includes('algorithm') || title.includes('dsa') || category.includes('technical')) {
    return [
      makeMcq('q1', 'Which data structure uses FIFO ordering?', [
        { id: 'a', text: 'Stack' },
        { id: 'b', text: 'Queue', isCorrect: true },
        { id: 'c', text: 'Tree' },
        { id: 'd', text: 'Graph' },
      ], 1),
      makeMcq('q2', 'What is the time complexity of binary search?', [
        { id: 'a', text: 'O(n)' },
        { id: 'b', text: 'O(log n)', isCorrect: true },
        { id: 'c', text: 'O(n log n)' },
        { id: 'd', text: 'O(1)' },
      ], 2),
      makeMcq('q3', 'Which traversal visits left-root-right?', [
        { id: 'a', text: 'Preorder' },
        { id: 'b', text: 'Postorder' },
        { id: 'c', text: 'Inorder', isCorrect: true },
        { id: 'd', text: 'Level order' },
      ], 3),
      makeMcq('q4', 'Dynamic programming is mainly used to:', [
        { id: 'a', text: 'Avoid repeated subproblems', isCorrect: true },
        { id: 'b', text: 'Create APIs' },
        { id: 'c', text: 'Manage CSS' },
        { id: 'd', text: 'Render components' },
      ], 4),
      makeMcq('q5', 'A graph without cycles is called:', [
        { id: 'a', text: 'Heap' },
        { id: 'b', text: 'Trie' },
        { id: 'c', text: 'DAG', isCorrect: true },
        { id: 'd', text: 'Queue' },
      ], 5),
    ];
  }

  if (title.includes('machine learning') || category.includes('data')) {
    return [
      makeMcq('q1', 'Which library is commonly used for tabular data in Python?', [
        { id: 'a', text: 'Pandas', isCorrect: true },
        { id: 'b', text: 'Flask' },
        { id: 'c', text: 'Jest' },
        { id: 'd', text: 'Redux' },
      ], 1),
      makeMcq('q2', 'Overfitting means a model:', [
        { id: 'a', text: 'Generalizes very well' },
        { id: 'b', text: 'Performs well on training but poorly on new data', isCorrect: true },
        { id: 'c', text: 'Uses fewer features' },
        { id: 'd', text: 'Only predicts classes' },
      ], 2),
      makeMcq('q3', 'Which metric is often used for classification?', [
        { id: 'a', text: 'Accuracy', isCorrect: true },
        { id: 'b', text: 'RMSE' },
        { id: 'c', text: 'Latency only' },
        { id: 'd', text: 'Bandwidth' },
      ], 3),
      makeMcq('q4', 'Feature scaling is helpful because it:', [
        { id: 'a', text: 'Removes labels' },
        { id: 'b', text: 'Makes numeric features comparable', isCorrect: true },
        { id: 'c', text: 'Deletes outliers automatically' },
        { id: 'd', text: 'Avoids train-test split' },
      ], 4),
      makeMcq('q5', 'Train-test split is used to:', [
        { id: 'a', text: 'Benchmark on unseen data', isCorrect: true },
        { id: 'b', text: 'Increase file size' },
        { id: 'c', text: 'Store credentials' },
        { id: 'd', text: 'Render graphs' },
      ], 5),
    ];
  }

  return [
    makeMcq('q1', 'What helps you perform better in screening assessments?', [
      { id: 'a', text: 'Practicing structured problem solving', isCorrect: true },
      { id: 'b', text: 'Skipping instructions' },
      { id: 'c', text: 'Ignoring time limits' },
      { id: 'd', text: 'Memorizing random answers' },
    ], 1),
    makeMcq('q2', 'A good first step before answering is to:', [
      { id: 'a', text: 'Read the question carefully', isCorrect: true },
      { id: 'b', text: 'Guess immediately' },
      { id: 'c', text: 'Skip all easy questions' },
      { id: 'd', text: 'Close the test' },
    ], 2),
    makeMcq('q3', 'Time management during an assessment means:', [
      { id: 'a', text: 'Spending all time on one question' },
      { id: 'b', text: 'Balancing speed and accuracy', isCorrect: true },
      { id: 'c', text: 'Ignoring the timer' },
      { id: 'd', text: 'Answering in random order only' },
    ], 3),
    makeMcq('q4', 'When unsure between two options, you should:', [
      { id: 'a', text: 'Re-check the keywords in the question', isCorrect: true },
      { id: 'b', text: 'Pick the longest option always' },
      { id: 'c', text: 'Refresh the app' },
      { id: 'd', text: 'Leave the assessment' },
    ], 4),
    makeMcq('q5', 'Post-assessment review is useful because it:', [
      { id: 'a', text: 'Builds stronger preparation for future rounds', isCorrect: true },
      { id: 'b', text: 'Removes your answers' },
      { id: 'c', text: 'Blocks certificates' },
      { id: 'd', text: 'Skips interviews automatically' },
    ], 5),
  ];
}

function mapRecommendedAssessment(item: any): Assessment & { questions?: AssessmentQuestion[] } {
  const questions = buildQuestionBank(item);
  const savedProgress = assessmentProgressStore.get(String(item?.id ?? ''));
  return {
    id: String(item?.id ?? ''),
    applicationId: 'recommendation',
    title: String(item?.title ?? 'Assessment'),
    description: item?.reason ? String(item.reason) : undefined,
    type: mapAssessmentType(item?.category),
    status: savedProgress?.status ?? AssessmentStatus.NOT_STARTED,
    duration: Number(item?.duration ?? 0),
    totalMarks: questions.reduce((sum, question) => sum + Number(question.marks ?? 0), 0),
    questionsCount: questions.length,
    category: item?.category ? String(item.category) : undefined,
    difficulty: item?.difficulty ? String(item.difficulty) : undefined,
    matchedSkills: Array.isArray(item?.matchedSkills) ? item.matchedSkills.map((skill: any) => String(skill)).filter(Boolean) : [],
    reason: item?.reason ? String(item.reason) : undefined,
    startedAt: savedProgress?.startedAt,
    submittedAt: savedProgress?.submittedAt,
    completedAt: savedProgress?.completedAt,
    score: savedProgress?.score,
    percentile: savedProgress?.percentile,
    feedback: savedProgress?.feedback,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    questions,
  };
}

async function fetchRecommendationPayload() {
  const response = await internApiClient.get(INTERN_API_ENDPOINTS.USER.RECOMMENDATIONS);
  return unwrapPayload(response) ?? {};
}

class InternAssessmentsService {
  async getAssessments(page = 1, pageSize = 20): Promise<AssessmentsResponse> {
    const payload = await fetchRecommendationPayload();
    const rawItems = Array.isArray(payload?.assessments) ? payload.assessments : [];
    const mapped = rawItems.map(mapRecommendedAssessment);
    const total = mapped.length;
    const totalPages = Math.max(1, Math.ceil(Math.max(total, 1) / pageSize));
    const startIndex = (page - 1) * pageSize;

    return {
      data: mapped.slice(startIndex, startIndex + pageSize),
      total,
      page,
      pageSize,
      totalPages,
    };
  }

  async getAssessmentDetails(id: string): Promise<Assessment & { questions: AssessmentQuestion[] }> {
    const payload = await fetchRecommendationPayload();
    const rawItems = Array.isArray(payload?.assessments) ? payload.assessments : [];
    const matched = rawItems.find((item: any) => String(item?.id ?? '') === String(id));

    if (!matched) {
      throw new Error('Assessment recommendation not found');
    }

    const assessment = mapRecommendedAssessment(matched);
    return {
      ...assessment,
      questions: Array.isArray(assessment.questions) ? assessment.questions : [],
    };
  }

  async startAssessment(id: string): Promise<AssessmentAttempt> {
    await this.getAssessmentDetails(id);
    const now = new Date().toISOString();
    const existing = assessmentProgressStore.get(id);
    if (!existing || existing.status !== AssessmentStatus.GRADED) {
      assessmentProgressStore.set(id, {
        ...existing,
        status: AssessmentStatus.IN_PROGRESS,
        startedAt: existing?.startedAt ?? now,
      });
    }
    return {
      id: `attempt-${id}-${Date.now()}`,
      assessmentId: id,
      candidateId: 'recommendation',
      startedAt: existing?.startedAt ?? now,
      answers: [],
      status: AssessmentStatus.IN_PROGRESS,
    };
  }

  async submitAssessment(
    id: string,
    answers: AssessmentAnswer[],
  ): Promise<{ score: number; percentile: number; feedback?: string }> {
    const assessment = await this.getAssessmentDetails(id);
    const answersByQuestion = new Map(answers.map((answer) => [answer.questionId, answer]));
    const totalMarks = assessment.questions.reduce((sum, question) => sum + Number(question.marks ?? 0), 0);
    const score = assessment.questions.reduce((sum, question) => {
      const answer = answersByQuestion.get(question.id);
      const selectedOption = answer?.selectedOption;
      const correctOption = Array.isArray(question.options)
        ? question.options.find(option => option.isCorrect)
        : undefined;

      if (correctOption && selectedOption === correctOption.id) {
        return sum + Number(question.marks ?? 0);
      }

      return sum;
    }, 0);

    const percentile = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;
    const feedback = percentile >= 70
      ? 'Strong attempt. Keep practicing the same track and move to the next round.'
      : 'Review the linked learning path once and retry to improve your score.';
    const now = new Date().toISOString();
    assessmentProgressStore.set(id, {
      status: AssessmentStatus.GRADED,
      startedAt: assessmentProgressStore.get(id)?.startedAt ?? now,
      submittedAt: now,
      completedAt: now,
      score,
      percentile,
      feedback,
    });
    return {
      score,
      percentile,
      feedback,
    };
  }

  async getAssessmentResults(id: string): Promise<{
    score: number;
    totalMarks: number;
    percentile: number;
    status: string;
    feedback?: string;
  }> {
    const assessment = await this.getAssessmentDetails(id);
    return {
      score: assessment.score ?? 0,
      totalMarks: assessment.totalMarks,
      percentile: assessment.percentile ?? 0,
      status: assessment.status,
      feedback: assessment.feedback ?? assessment.reason,
    };
  }
}

export const internAssessmentsService = new InternAssessmentsService();
export default internAssessmentsService;
