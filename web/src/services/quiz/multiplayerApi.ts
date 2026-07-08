import axios from 'axios';
import { API_BASE } from './config';

const getAuthHeaders = () => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) {
      return { 
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      };
    }
  }
  return { 'Accept': 'application/json' };
};

const quizInstance = axios.create({
  baseURL: API_BASE,
});

quizInstance.interceptors.request.use((config) => {
  const headers = getAuthHeaders();
  config.headers = { ...config.headers, ...headers } as any;
  return config;
});

export const multiplayerApi = {
  joinMatchmaking: async (category: string, type: string) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    
    const formData = new FormData();
    formData.append('category', category);
    formData.append('type', type);

    const response = await fetch(`${API_BASE}/matchmaking/join`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: formData
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP error! status: ${response.status}. Details: ${errorText}`);
    }

    return await response.json();
  },

  startGame: async (gameId: number) => {
    const res = await quizInstance.post(`/game/start/${gameId}`);
    return res.data;
  },

  submitAnswer: async (gameId: number, questionId: number, selectedOption: number) => {
    const formData = new FormData();
    formData.append('game_id', gameId.toString());
    formData.append('question_id', questionId.toString());
    formData.append('selected_option', selectedOption.toString());
    
    const res = await quizInstance.post('/game/answer', formData);
    return res.data;
  },

  getGameState: async (gameId: number) => {
    const res = await quizInstance.get(`/game/state/${gameId}`);
    return res.data;
  },

  finishGame: async (gameId: number) => {
    const res = await quizInstance.post(`/game/finish/${gameId}`);
    return res.data;
  },
};
