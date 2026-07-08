import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE } from './config';

const getAuthHeaders = async () => {
  const token = await AsyncStorage.getItem('token');
  if (!token) {
    throw new Error('No authentication token found');
  }
  return { 
    'Accept': 'application/json',
    'Authorization': `Bearer ${token}`
  };
};

export const multiplayerApi = {
  joinMatchmaking: async (category: string, type: string) => {
    const headers = await getAuthHeaders();
    const formData = new FormData();
    formData.append('category', category);
    formData.append('type', type);
    
    const response = await fetch(`${API_BASE}/matchmaking/join`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Authorization': headers.Authorization
      },
      body: formData
    });
    
    const text = await response.text();
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${text}`);
    }
    
    try {
      return JSON.parse(text);
    } catch (e) {
      throw new Error(`Invalid JSON response: ${text}`);
    }
  },

  startGame: async (gameId: number) => {
    const headers = await getAuthHeaders();
    
    const response = await fetch(`${API_BASE}/game/start/${gameId}`, {
      method: 'POST',
      headers
    });
    
    const text = await response.text();
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${text}`);
    }
    
    try {
      return JSON.parse(text);
    } catch (e) {
      throw new Error(`Invalid JSON response: ${text}`);
    }
  },

  submitAnswer: async (gameId: number, questionId: number, selectedOption: number) => {
    const headers = await getAuthHeaders();
    const formData = new FormData();
    formData.append('game_id', gameId.toString());
    formData.append('question_id', questionId.toString());
    formData.append('selected_option', selectedOption.toString());
    
    const response = await fetch(`${API_BASE}/game/answer`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Authorization': headers.Authorization
      },
      body: formData
    });
    
    const text = await response.text();
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${text}`);
    }
    
    try {
      return JSON.parse(text);
    } catch (e) {
      throw new Error(`Invalid JSON response: ${text}`);
    }
  },

  getGameState: async (gameId: number) => {
    const headers = await getAuthHeaders();
    const response = await fetch(`${API_BASE}/game/state/${gameId}`, {
      headers
    });
    return response.json();
  },

  finishGame: async (gameId: number) => {
    const headers = await getAuthHeaders();
    
    const response = await fetch(`${API_BASE}/game/finish/${gameId}`, {
      method: 'POST',
      headers
    });
    
    const text = await response.text();
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${text}`);
    }
    
    try {
      return JSON.parse(text);
    } catch (e) {
      throw new Error(`Invalid JSON response: ${text}`);
    }
  }
};
