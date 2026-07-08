export const API_BASE_URL = process.env.NEXT_PUBLIC_QUIZ_API_BASE_URL || 'https://adminquiz.interviewaxis.com';
export const API_BASE = `${API_BASE_URL}/api`;
// Primary WS is the IP, fallback could be the domain if IP fails or requires SSL
export const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://154.210.207.35:8080/app/mydycrdbgg2pvpe9hfaf';
export const WS_URL_FALLBACK = 'wss://adminquiz.interviewaxis.com:8080/app/mydycrdbgg2pvpe9hfaf';
