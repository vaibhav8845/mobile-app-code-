import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { internNotificationsService } from '../../services/api/notifications.service';
import { useInternUIStore } from '../../store/ui.store';
import { useInternActivityCountsStore } from '../../store/activity-counts.store';
import { InternScreenHeader } from '../../components/layout';
import { InternEmptyState, InternSkeletonOpportunityCard } from '../../components/ui';
import {
  INTERN_COLORS,
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_RADIUS,
  INTERN_SEMANTIC,
  INTERN_SHADOW,
  INTERN_SPACING,
} from '../../constants/ui.constants';
import { InternNotificationType } from '../../types';
import type { InternTabScreenProps } from '../../navigation/types';

type Props = InternTabScreenProps<'InternNotifications'>;

const TYPE_ICON: Record<string, { icon: string; color: string; bg: string }> = {
  [InternNotificationType.APPLICATION_UPDATE]: { icon: 'document-text', color: INTERN_COLORS.info[600], bg: INTERN_COLORS.info[100] },
  [InternNotificationType.INTERVIEW_SCHEDULED]: { icon: 'videocam', color: INTERN_COLORS.purple[600], bg: INTERN_COLORS.purple[100] },
  [InternNotificationType.OFFER_RECEIVED]: { icon: 'gift', color: INTERN_COLORS.success[600], bg: INTERN_COLORS.success[100] },
  [InternNotificationType.ASSESSMENT_AVAILABLE]: { icon: 'clipboard', color: INTERN_COLORS.warning[600], bg: INTERN_COLORS.warning[100] },
  [InternNotificationType.REJECTION]: { icon: 'close-circle', color: INTERN_COLORS.crimson[600], bg: INTERN_COLORS.crimson[100] },
  [InternNotificationType.PROFILE_ALERT]: { icon: 'person-circle', color: INTERN_SEMANTIC.primary, bg: INTERN_COLORS.navy[50] },
  [InternNotificationType.JOB_RECOMMENDATION]: { icon: 'briefcase', color: INTERN_COLORS.navy[600], bg: INTERN_COLORS.navy[100] },
  [InternNotificationType.REMINDER]: { icon: 'alarm', color: INTERN_COLORS.warning[600], bg: INTERN_COLORS.warning[100] },
  [InternNotificationType.MESSAGE]: { icon: 'chatbubble', color: INTERN_COLORS.purple[600], bg: INTERN_COLORS.purple[100] },
  [InternNotificationType.SYSTEM]: { icon: 'notifications', color: INTERN_SEMANTIC.primary, bg: INTERN_COLORS.navy[50] },
  [InternNotificationType.MESSAGE_RECEIVED]: { icon: 'chatbubble', color: INTERN_COLORS.purple[600], bg: INTERN_COLORS.purple[100] },
  [InternNotificationType.PROFILE_VIEW]: { icon: 'person-circle', color: INTERN_SEMANTIC.primary, bg: INTERN_COLORS.navy[50] },
  [InternNotificationType.DEADLINE_REMINDER]: { icon: 'alarm', color: INTERN_COLORS.warning[600], bg: INTERN_COLORS.warning[100] },
  [InternNotificationType.DRIVE_INVITATION]: { icon: 'people', color: INTERN_COLORS.info[600], bg: INTERN_COLORS.info[100] },
  [InternNotificationType.VERIFICATION_UPDATE]: { icon: 'shield-checkmark', color: INTERN_COLORS.success[600], bg: INTERN_COLORS.success[100] },
  [InternNotificationType.SYSTEM_ALERT]: { icon: 'warning', color: INTERN_COLORS.crimson[600], bg: INTERN_COLORS.crimson[100] },
  [InternNotificationType.PAYMENT_UPDATE]: { icon: 'card', color: INTERN_COLORS.success[600], bg: INTERN_COLORS.success[100] },
  [InternNotificationType.ADMIN_NOTICE]: { icon: 'megaphone', color: INTERN_COLORS.info[600], bg: INTERN_COLORS.info[100] },
  GENERAL: { icon: 'notifications', color: INTERN_SEMANTIC.primary, bg: INTERN_COLORS.navy[50] },
};

export default function NotificationsScreen({ navigation }: Props) {
  const addToast = useInternUIStore(state => state.addToast);
  const setUnreadNotifications = useInternActivityCountsStore(state => state.setUnreadNotifications);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await internNotificationsService.getNotifications(1, 50);
      const items = (res as any)?.data ?? [];
      const unreadCount =
        (res as any)?.meta?.unreadCount ??
        items.filter((item: any) => !item?.isRead).length;
      setNotifications(items);
      setUnreadNotifications(unreadCount);
    } catch {
      setNotifications([]);
      setUnreadNotifications(0);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [setUnreadNotifications]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useFocusEffect(
    useCallback(() => {
      fetchNotifications();

      const intervalId = setInterval(() => {
        fetchNotifications();
      }, 15000);

      return () => clearInterval(intervalId);
    }, [fetchNotifications]),
  );

  useEffect(() => {
    const unsubscribe = navigation.addListener('tabPress', () => {
      fetchNotifications();
    });

    return unsubscribe;
  }, [fetchNotifications, navigation]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchNotifications();
  };

  const markRead = async (id: string) => {
    try {
      await internNotificationsService.markAsRead(id);
      setNotifications(prev => {
        const next = prev.map(item => item.id === id ? { ...item, isRead: true } : item);
        setUnreadNotifications(next.filter(item => !item.isRead).length);
        return next;
      });
    } catch {}
  };

  const handleNotificationPress = async (notification: any) => {
    await markRead(notification.id);

    const body = String(notification?.body ?? notification?.message ?? '').toLowerCase();
    const actionUrl = String(notification?.actionUrl ?? '');
    const payload = notification?.actionData ?? notification?.data ?? {};
    const offerToken = payload?.candidateToken ?? payload?.token;
    const onboardingId = payload?.onboardingId ?? payload?.id;
    const applicationId = payload?.applicationId;
    const interviewId = payload?.interviewId;
    const chatId = payload?.chatId ?? payload?.conversationId;
    const companyName = payload?.companyName ?? payload?.company ?? 'Chat';

    if (offerToken || notification.type === InternNotificationType.OFFER_RECEIVED || actionUrl.includes('/candidate/applications')) {
      if (offerToken) {
        navigation.navigate('InternOfferDetail', { offerToken, applicationId });
        return;
      }
      navigation.navigate('InternApplications');
      return;
    }

    if (onboardingId || actionUrl.includes('/candidate/onboarding')) {
      if (onboardingId) {
        navigation.navigate('InternOnboardingDetail', { onboardingId });
      } else {
        navigation.navigate('InternProfile');
      }
      return;
    }

    if (interviewId || notification.type === InternNotificationType.INTERVIEW_SCHEDULED || body.includes('interview')) {
      if (interviewId) {
        navigation.navigate('InternInterviewDetail', { interviewId });
      } else {
        navigation.navigate('InternInterviews');
      }
      return;
    }

    if (applicationId || notification.type === InternNotificationType.APPLICATION_UPDATE || body.includes('application') || body.includes('on hold')) {
      if (applicationId) {
        navigation.navigate('InternApplicationDetail', { applicationId });
      } else {
        navigation.navigate('InternApplications');
      }
      return;
    }

    if (notification.type === InternNotificationType.JOB_RECOMMENDATION || body.includes('job') || body.includes('internship') || body.includes('opportunity')) {
      navigation.navigate('InternExplore');
      return;
    }

    if (chatId || notification.type === InternNotificationType.MESSAGE || notification.type === InternNotificationType.MESSAGE_RECEIVED) {
      if (chatId) {
        navigation.navigate('InternChatDetail', { chatId, companyName });
      } else {
        navigation.navigate('InternChats');
      }
      return;
    }
  };

  const markAllRead = async () => {
    try {
      await internNotificationsService.markAllAsRead();
      setNotifications(prev => prev.map(item => ({ ...item, isRead: true })));
      setUnreadNotifications(0);
      addToast('All notifications marked as read.', 'success');
    } catch {
      addToast('Could not mark all as read.', 'error');
    }
  };

  const unreadCount = notifications.filter(item => !item.isRead).length;
  const groups = groupByDate(notifications);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <InternScreenHeader
        title="Notifications"
        subtitle={unreadCount > 0 ? `${unreadCount} unread updates` : 'You are all caught up'}
        rightAction={unreadCount > 0 ? { label: 'Mark all read', icon: 'checkmark-done-outline', onPress: markAllRead } : undefined}
      />

      {loading ? (
        <FlatList
          data={[1, 2, 3, 4]}
          keyExtractor={item => String(item)}
          contentContainerStyle={styles.loadingList}
          renderItem={() => <InternSkeletonOpportunityCard />}
        />
      ) : notifications.length === 0 ? (
        <InternEmptyState
          icon="notifications-off-outline"
          title="No notifications"
          description="You're all caught up. We'll notify you about new opportunities and updates."
        />
      ) : (
        <FlatList
          data={groups}
          keyExtractor={group => group.label}
          contentContainerStyle={styles.groupList}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={INTERN_SEMANTIC.primary} />
          }
          renderItem={({ item }) => (
            <View>
              <View style={styles.groupLabel}>
                <Text style={styles.groupText}>{item.label}</Text>
              </View>
              {item.items.map((notification: any) => (
                <NotificationRow
                  key={notification.id}
                  notification={notification}
                  onPress={() => { handleNotificationPress(notification).catch(() => {}); }}
                />
              ))}
            </View>
          )}
        />
      )}
    </View>
  );
}

function NotificationRow({ notification, onPress }: { notification: any; onPress: () => void }) {
  const meta = TYPE_ICON[notification.type] ?? TYPE_ICON.GENERAL;
  const time = notification.createdAt
    ? new Date(notification.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    : '';
  const message = notification.body ?? notification.message;

  return (
    <TouchableOpacity
      style={[styles.row, !notification.isRead && styles.rowUnread]}
      onPress={onPress}
      activeOpacity={0.75}>
      <View style={[styles.iconWrap, { backgroundColor: meta.bg }]}>
        <Ionicons name={meta.icon} size={20} color={meta.color} />
      </View>
      <View style={styles.rowText}>
        <Text style={[styles.notifTitle, !notification.isRead && styles.notifTitleUnread]} numberOfLines={1}>
          {notification.title ?? 'Notification'}
        </Text>
        {message && <Text style={styles.notifMessage} numberOfLines={2}>{message}</Text>}
        <Text style={styles.notifTime}>{time}</Text>
      </View>
      {!notification.isRead && <View style={styles.dot} />}
    </TouchableOpacity>
  );
}

function groupByDate(items: any[]) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const map = new Map<string, any[]>();

  for (const item of items) {
    const date = new Date(item.createdAt ?? Date.now());
    date.setHours(0, 0, 0, 0);
    let label = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long' });
    if (date.getTime() === today.getTime()) label = 'Today';
    if (date.getTime() === yesterday.getTime()) label = 'Yesterday';
    if (!map.has(label)) map.set(label, []);
    map.get(label)!.push(item);
  }

  return Array.from(map.entries()).map(([label, groupItems]) => ({ label, items: groupItems }));
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  loadingList: { padding: INTERN_SPACING.base },
  groupList: { paddingBottom: INTERN_SPACING['3xl'] },
  groupLabel: { paddingHorizontal: INTERN_SPACING.base, paddingVertical: INTERN_SPACING.sm, backgroundColor: INTERN_SEMANTIC.divider },
  groupText: { fontSize: INTERN_FONT_SIZE.xs, fontWeight: INTERN_FONT_WEIGHT.semibold, color: INTERN_SEMANTIC.textTertiary, textTransform: 'uppercase', letterSpacing: 0.5 },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: INTERN_SPACING.md,
    padding: INTERN_SPACING.base,
    backgroundColor: INTERN_SEMANTIC.surface,
    borderBottomWidth: 1,
    borderBottomColor: INTERN_SEMANTIC.divider,
  },
  rowUnread: { backgroundColor: INTERN_COLORS.navy[50] },
  iconWrap: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  rowText: { flex: 1 },
  notifTitle: { fontSize: INTERN_FONT_SIZE.base, fontWeight: INTERN_FONT_WEIGHT.medium, color: INTERN_SEMANTIC.textPrimary, marginBottom: 2 },
  notifTitleUnread: { fontWeight: INTERN_FONT_WEIGHT.semibold },
  notifMessage: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary, lineHeight: INTERN_FONT_SIZE.sm * 1.5, marginBottom: 4 },
  notifTime: { fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.textTertiary },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: INTERN_SEMANTIC.accent, marginTop: INTERN_SPACING.xs, flexShrink: 0 },
});
