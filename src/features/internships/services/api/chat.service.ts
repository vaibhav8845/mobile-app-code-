import { internApiClient } from './api-client';
import { INTERN_API_ENDPOINTS } from '../../constants/api.constants';
import {
  InternChat,
  InternMessage,
  InternChatsResponse,
  InternMessagesResponse,
  SendInternMessageRequest,
} from '../../types/chat.types';

function unwrapPayload(response: any): any {
  if (response?.data?.data !== undefined) return response.data.data;
  if (response?.data !== undefined) return response.data;
  return response;
}

class InternChatService {
  async getChats(page = 1, pageSize = 20): Promise<InternChatsResponse> {
    const response = await internApiClient.get<InternChatsResponse>(
      INTERN_API_ENDPOINTS.CHAT.LIST,
      { params: { page, limit: pageSize } },
    );
    const payload = unwrapPayload(response) ?? {};
    const data = Array.isArray(payload)
      ? payload
      : payload.data ?? payload.items ?? [];
    const meta = payload.meta ?? {};
    return {
      data,
      total: meta.total ?? payload.total ?? data.length,
      page: meta.page ?? payload.page ?? page,
      pageSize: meta.limit ?? meta.pageSize ?? payload.pageSize ?? pageSize,
      totalPages: meta.totalPages ?? payload.totalPages ?? 1,
    };
  }

  async getChatDetails(chatId: string): Promise<InternChat> {
    const response = await internApiClient.get<InternChat>(
      INTERN_API_ENDPOINTS.CHAT.DETAILS(chatId),
    );
    return unwrapPayload(response);
  }

  async getChatMessages(chatId: string, page = 1, pageSize = 50): Promise<InternMessagesResponse> {
    const response = await internApiClient.get<InternMessagesResponse>(
      INTERN_API_ENDPOINTS.CHAT.MESSAGES(chatId),
      { params: { page, limit: pageSize } },
    );
    const payload = unwrapPayload(response) ?? {};
    const data = payload.messages ?? payload.data ?? payload.items ?? [];
    const meta = payload.meta ?? {};
    return {
      data,
      total: meta.total ?? payload.total ?? data.length,
      page: meta.page ?? payload.page ?? page,
      pageSize: meta.limit ?? meta.pageSize ?? payload.pageSize ?? pageSize,
      totalPages: meta.totalPages ?? payload.totalPages ?? 1,
    };
  }

  async sendMessage(data: SendInternMessageRequest): Promise<InternMessage> {
    const response = await internApiClient.post<InternMessage>(
      INTERN_API_ENDPOINTS.CHAT.SEND_MESSAGE(data.chatId),
      { content: data.content, type: 'TEXT', attachments: data.attachments },
    );
    return unwrapPayload(response);
  }

  async getUnreadCount(): Promise<{ count: number }> {
    const response = await internApiClient.get(INTERN_API_ENDPOINTS.CHAT.UNREAD_COUNT);
    return unwrapPayload(response) ?? { count: 0 };
  }
}

export const internChatService = new InternChatService();
export default internChatService;
