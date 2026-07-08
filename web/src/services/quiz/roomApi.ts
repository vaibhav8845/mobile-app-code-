import { API_BASE } from './config';

const authHeaders = () => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  return {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  };
};

const post = async (path: string, body: object) => {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body),
  });
  return res.json();
};

const get = async (path: string) => {
  const res = await fetch(`${API_BASE}${path}`, { headers: authHeaders() });
  return res.json();
};

export const roomApi = {
  create: (type: 'public' | 'private', category?: string, quizType?: string, maxPlayers = 10, language?: string) =>
    post('/room/create', { type, category, quiz_type: quizType, max_players: maxPlayers, language }),

  join: (code: string, language?: string) =>
    post('/room/join', { code, language }),

  joinPublic: (category?: string, quizType?: string, language?: string) =>
    post('/room/join-public', { category, quiz_type: quizType, language }),

  leave: (code: string) =>
    post(`/room/${code}/leave`, {}),

  state: (code: string) =>
    get(`/room/${code}/state`),

  start: (code: string) =>
    post(`/room/${code}/start`, {}),

  answer: (code: string, questionId: number, selectedOption: number) =>
    post(`/room/${code}/answer`, { question_id: questionId, selected_option: selectedOption }),

  leaderboard: (code: string) =>
    get(`/room/${code}/leaderboard`),

  reconnect: (code: string) =>
    post(`/room/${code}/reconnect`, {}),

  nextQuestion: (code: string) =>
    post(`/room/${code}/next-question`, {}),
};
