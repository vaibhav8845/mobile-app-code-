import { internApiClient } from './api-client';
import { INTERN_API_ENDPOINTS } from '../../constants/api.constants';
import {
  InternNotification,
  InternNotificationsResponse,
} from '../../types/notification.types';

function unwrapPayload(response: any): any {
  if (response?.data?.data !== undefined) return response.data.data;
  if (response?.data !== undefined) return response.data;
  return response;
}

function normalizeNotificationsResponse(response: any, fallbackPage = 1, fallbackPageSize = 20): InternNotificationsResponse {
  const payload = unwrapPayload(response) ?? {};
  const data = Array.isArray(payload) ? payload : payload.data ?? payload.items ?? [];
  const meta = payload.meta ?? {};
  const total = meta.total ?? payload.total ?? data.length;
  const page = meta.page ?? payload.page ?? fallbackPage;
  const pageSize = meta.limit ?? meta.pageSize ?? payload.pageSize ?? fallbackPageSize;
  const totalPages = meta.totalPages ?? payload.totalPages ?? Math.max(1, Math.ceil(total / pageSize));

  return {
    data,
    total,
    page,
    pageSize,
    totalPages,
    meta: {
      total,
      page,
      limit: pageSize,
      totalPages,
      unreadCount: meta.unreadCount ?? payload.unreadCount ?? data.filter((item: any) => !item?.isRead).length,
    } as any,
  } as InternNotificationsResponse;
}

class InternNotificationsService {
  async getNotifications(page = 1, pageSize = 20): Promise<InternNotificationsResponse> {
    const response = await internApiClient.get<InternNotificationsResponse>(
      INTERN_API_ENDPOINTS.NOTIFICATIONS.LIST,
      { params: { page, limit: pageSize } },
    );
    return normalizeNotificationsResponse(response, page, pageSize);
  }

  async markAsRead(id: string): Promise<InternNotification> {
    const response = await internApiClient.patch<InternNotification>(
      INTERN_API_ENDPOINTS.NOTIFICATIONS.MARK_READ(id),
    );
    return unwrapPayload(response);
  }

  async markAllAsRead(): Promise<{ success: boolean }> {
    const response = await internApiClient.patch(INTERN_API_ENDPOINTS.NOTIFICATIONS.MARK_ALL_READ);
    return unwrapPayload(response);
  }
}

export const internNotificationsService = new InternNotificationsService();
export default internNotificationsService;
