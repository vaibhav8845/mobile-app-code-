export interface InternChat {
  id: string;
  participantIds: string[];
  lastMessage?: InternMessage;
  lastMessageAt?: string;
  unreadCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface InternMessage {
  id: string;
  chatId: string;
  senderId: string;
  content: string;
  attachments?: InternMessageAttachment[];
  readBy: { userId: string; readAt: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface InternMessageAttachment {
  id: string;
  type: 'IMAGE' | 'DOCUMENT' | 'AUDIO' | 'VIDEO';
  url: string;
  name: string;
  size: number;
}

export interface SendInternMessageRequest {
  chatId: string;
  content: string;
  attachments?: { type: 'IMAGE' | 'DOCUMENT' | 'AUDIO' | 'VIDEO'; url: string; name: string }[];
}

export interface InternChatsResponse {
  data: InternChat[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface InternMessagesResponse {
  data: InternMessage[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
