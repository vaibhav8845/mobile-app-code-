import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE, API_BASE_URL } from './config';

const getAuthHeaders = async () => {
  const token = await AsyncStorage.getItem('token');
  return {
    'Accept': 'application/json',
    'Authorization': token ? `Bearer ${token}` : ''
  };
};

const checkAuthAndThrow = async () => {
  const token = await AsyncStorage.getItem('token');
  if (!token) throw new Error('No authentication token found');
  return token;
};

const parseJson = async (response: Response) => {
  const text = await response.text();
  try { return JSON.parse(text); } catch (_) { throw new Error('Invalid server response'); }
};

export const authApi = {
  login: async (email: string, password: string) => {
    const formData = new FormData();
    formData.append('email', email);
    formData.append('password', password);
    const response = await fetch(`${API_BASE}/login`, {
      method: 'POST',
      headers: { 'Accept': 'application/json' },
      body: formData
    });
    return response.json();
  },

  register: async (name: string, email: string, password: string) => {
    const formData = new FormData();
    formData.append('name', name);
    formData.append('email', email);
    formData.append('password', password);
    const response = await fetch(`${API_BASE}/register`, {
      method: 'POST',
      headers: { 'Accept': 'application/json' },
      body: formData
    });
    return response.json();
  },

  updateProfile: async (name: string, email: string, imageUri?: string) => {
    const token = await AsyncStorage.getItem('token');
    const formData = new FormData();
    formData.append('name', name);
    formData.append('email', email);
    formData.append('_method', 'PUT');
    if (imageUri) {
      const filename = imageUri.split('/').pop();
      const match = /\.(\w+)$/.exec(filename || '');
      const type = match ? `image/${match[1]}` : 'image/jpeg';
      formData.append('profile_image', { uri: imageUri, name: filename, type } as any);
    }
    const response = await fetch(`${API_BASE}/user/profile`, {
      method: 'POST',
      headers: { 'Accept': 'application/json', 'Authorization': `Bearer ${token}` },
      body: formData
    });
    return response.json();
  },

  changePassword: async (currentPassword: string, newPassword: string) => {
    const headers = await getAuthHeaders();
    const formData = new FormData();
    formData.append('current_password', currentPassword);
    formData.append('new_password', newPassword);
    const response = await fetch(`${API_BASE}/user/change-password`, {
      method: 'POST', headers, body: formData
    });
    return response.json();
  }
};

export const quizApi = {
  getMasterCategories: async (type: 'technical' | 'non-technical', language: string = 'english') => {
    const headers = await getAuthHeaders();
    const url = `${API_BASE}/mcategories/${type}?language=${language}`;
    const res = await parseJson(await fetch(url, { headers }));
    return res;
  },

  getCategoriesByMasterCategory: async (mcategoryId: number, language: string = 'english') => {
    const headers = await getAuthHeaders();
    return parseJson(await fetch(`${API_BASE}/categories/by-mcategory/${mcategoryId}?language=${language}`, { headers }));
  },

  getCategories: async (type?: string) => {
    const headers = await getAuthHeaders();
    const url = type ? `${API_BASE}/categories?type=${type}` : `${API_BASE}/categories`;
    return parseJson(await fetch(url, { headers }));
  },

  playQuiz: async (type: string, category: string, level?: string, language?: string) => {
    const headers = await getAuthHeaders();
    const levelParam = level ? `&level=${level}` : '';
    const langParam = language && language !== 'english' ? `&language=${language}` : '';
    const url = `${API_BASE}/quiz/play?type=${type}&category=${encodeURIComponent(category)}&limit=10${levelParam}${langParam}`;
    const data = await (await fetch(url, { headers })).json();
    if (data.status === true || data.status === 'success') return data.data || data.questions || [];
    if (Array.isArray(data)) return data;
    return data.data || [];
  },

  playJobUrlQuiz: async (jobUrl: string) => {
    const headers = await getAuthHeaders();
    const cleanUrl = jobUrl.replace(/&amp;/g, '&');
    const url = `${API_BASE}/job/questions?url=${encodeURIComponent(cleanUrl)}`;
    const res = await fetch(url, { headers });
    const data = await res.json();
    const questions = Array.isArray(data.questions) ? data.questions : (Array.isArray(data) ? data : []);
    questions._jobTitle = data.job_title || '';
    return questions;
  },

  submitQuiz: async (answers: {[key: number]: string}, type: string, category: string, timeTaken: number) => {
    const token = await AsyncStorage.getItem('token');
    const formData = new FormData();
    Object.keys(answers).forEach(questionId => {
      const numericAnswer = answers[parseInt(questionId)].charCodeAt(0) - 65;
      formData.append(`answers[${questionId}]`, numericAnswer.toString());
    });
    formData.append('type', type);
    formData.append('category', category);
    formData.append('time_taken', timeTaken.toString());
    return parseJson(await fetch(`${API_BASE}/quiz/submit`, {
      method: 'POST',
      headers: { 'Accept': 'application/json', 'Authorization': `Bearer ${token}` },
      body: formData
    }));
  },

  getHistory: async () => {
    const headers = await getAuthHeaders();
    return (await fetch(`${API_BASE}/quiz/history`, { headers })).json();
  },

  getUserStats: async () => {
    await checkAuthAndThrow();
    const headers = await getAuthHeaders();
    const response = await fetch(`${API_BASE}/user/stats`, { headers });
    if (response.status === 401) throw new Error('Authentication required.');
    return parseJson(response);
  },

  getLeaderboard: async () => {
    await checkAuthAndThrow();
    const headers = await getAuthHeaders();
    const response = await fetch(`${API_BASE}/leaderboard`, { headers });
    if (response.status === 401) throw new Error('Authentication required.');
    return parseJson(response);
  }
};
