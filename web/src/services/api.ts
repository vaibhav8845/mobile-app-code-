import axios from 'axios';

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.interviewaxis.com/api';
const QUIZ_API_BASE = process.env.NEXT_PUBLIC_QUIZ_API_BASE || 'https://adminquiz.interviewaxis.com/api';
const INTERVIEW_BOT_BASE_URL = process.env.NEXT_PUBLIC_INTERVIEW_BOT_BASE_URL || 'https://api.interviewaxis.com';

// Helper to get token from localStorage
const getToken = () => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('token');
  }
  return null;
};

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Accept': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const quizApiInstance = axios.create({
  baseURL: QUIZ_API_BASE,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

quizApiInstance.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const apiService = {
  // Auth
  login: (data: any) => quizApiInstance.post('/login', data),
  register: (data: any) => quizApiInstance.post('/register', data),
  getProfile: () => api.get('/v1/user-profile'),
  getDashboard: () => api.get('/v1/dashboard'),
  
  // Quiz
  getMasterCategories: (type: string, language: string = 'english') => 
    quizApiInstance.get(`/mcategories/${type}?language=${language}`),
  
  getCategoriesByMasterCategory: (mcategoryId: number, language: string = 'english') =>
    quizApiInstance.get(`/categories/by-mcategory/${mcategoryId}?language=${language}`),
  
  getCategories: (type?: string) => 
    quizApiInstance.get(type ? `/categories?type=${type}` : '/categories'),

  playQuiz: (type: string, category: string, level?: string, language?: string) => {
    const levelParam = level ? `&level=${level}` : '';
    const langParam = language && language !== 'english' ? `&language=${language}` : '';
    return quizApiInstance.get(`/quiz/play?type=${type}&category=${encodeURIComponent(category)}&limit=10${levelParam}${langParam}`);
  },
  
  submitQuiz: (answers: any, type: string, category: string, timeTaken: number) => {
    const formData = new FormData();
    Object.keys(answers).forEach(questionId => {
      const numericAnswer = answers[questionId].charCodeAt(0) - 65;
      formData.append(`answers[${questionId}]`, numericAnswer.toString());
    });
    formData.append('type', type);
    formData.append('category', category);
    formData.append('time_taken', timeTaken.toString());
    
    // Override Content-Type for FormData
    return quizApiInstance.post('/quiz/submit', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      }
    });
  },
  
  getUserStats: () => quizApiInstance.get('/user/stats'),
  getLeaderboard: () => quizApiInstance.get('/leaderboard'),
  
  // Job URL Quiz
  playJobUrlQuiz: (jobUrl: string) => {
    const cleanUrl = jobUrl.replace(/&amp;/g, '&');
    return quizApiInstance.get(`/job/questions?url=${encodeURIComponent(cleanUrl)}`);
  },

  // Interview
  getInterviews: () => api.get('/v1/allinterviews'),
  getInterviewReport: (id: string) => api.get(`/v1/report/${id}`),
};

export default apiService;
