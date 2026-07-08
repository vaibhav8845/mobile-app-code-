import { create } from 'zustand';
import { internInterviewsService } from '../services/api/interviews.service';
import { internNotificationsService } from '../services/api/notifications.service';
import { internUserService } from '../services/api/user.service';

interface InternActivityCountsState {
  unreadNotifications: number;
  savedJobs: number;
  interviews: number;
  isRefreshing: boolean;
  refreshCounts: () => Promise<void>;
  setUnreadNotifications: (count: number) => void;
  setSavedJobs: (count: number) => void;
  setInterviews: (count: number) => void;
}

export const useInternActivityCountsStore = create<InternActivityCountsState>((set) => ({
  unreadNotifications: 0,
  savedJobs: 0,
  interviews: 0,
  isRefreshing: false,

  refreshCounts: async () => {
    set({ isRefreshing: true });
    try {
      const [notificationsRes, statsRes, interviewsRes] = await Promise.allSettled([
        internNotificationsService.getNotifications(1, 50),
        internUserService.getStats(),
        internInterviewsService.getMyInterviews(1, 100),
      ]);

      if (notificationsRes.status === 'fulfilled') {
        const unreadCount =
          (notificationsRes.value as any)?.meta?.unreadCount ??
          ((notificationsRes.value as any)?.data ?? []).filter((item: any) => !item?.isRead).length;
        set({ unreadNotifications: unreadCount });
      }

      if (statsRes.status === 'fulfilled') {
        const savedCount = Number((statsRes.value as any)?.savedJobs ?? 0);
        set({ savedJobs: savedCount });
      }

      if (interviewsRes.status === 'fulfilled') {
        const interviewsCount =
          (interviewsRes.value as any)?.meta?.total ??
          (interviewsRes.value as any)?.total ??
          ((interviewsRes.value as any)?.data ?? []).length;
        set({ interviews: interviewsCount });
      }
    } finally {
      set({ isRefreshing: false });
    }
  },

  setUnreadNotifications: (count) => set({ unreadNotifications: Math.max(0, count) }),
  setSavedJobs: (count) => set({ savedJobs: Math.max(0, count) }),
  setInterviews: (count) => set({ interviews: Math.max(0, count) }),
}));

export default useInternActivityCountsStore;
