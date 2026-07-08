import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Linking,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { internInterviewsService } from '../../services/api/interviews.service';
import { internOffersService } from '../../services/api/offers.service';
import { InternBadge, InternEmptyState, InternSkeletonOpportunityCard } from '../../components/ui';
import {
  INTERN_COLORS,
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_RADIUS,
  INTERN_SEMANTIC,
  INTERN_SHADOW,
  INTERN_SPACING,
} from '../../constants/ui.constants';
import { normalizeAssetUrl } from '../../utils/asset-url';
import type { InternAppScreenProps } from '../../navigation/types';

type Props = InternAppScreenProps<'InternInterviews'>;

const TABS = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'past', label: 'Past' },
  { id: 'onboarding', label: 'Onboarding' },
];

const MODE_META: Record<string, { label: string; icon: string; color: string }> = {
  VIDEO: { label: 'Video Call', icon: 'videocam', color: INTERN_COLORS.info[600] },
  IN_PERSON: { label: 'In Person', icon: 'business', color: INTERN_COLORS.navy[600] },
  PHONE: { label: 'Phone Call', icon: 'call', color: INTERN_COLORS.success[600] },
  TECHNICAL: { label: 'Technical', icon: 'code-slash', color: INTERN_COLORS.purple[600] },
};

export default function InterviewsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState('upcoming');
  const [interviews, setInterviews] = useState<any[]>([]);
  const [onboardings, setOnboardings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [interviewsRes, onboardingsRes] = await Promise.allSettled([
        internInterviewsService.getMyInterviews(1, 50),
        internOffersService.getMyOnboardings(),
      ]);

      setInterviews(
        interviewsRes.status === 'fulfilled'
          ? ((interviewsRes.value as any)?.data ?? [])
          : [],
      );
      setOnboardings(
        onboardingsRes.status === 'fulfilled'
          ? (onboardingsRes.value as any)
          : [],
      );
    } catch {
      setInterviews([]);
      setOnboardings([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const now = Date.now();
  const filteredInterviews = useMemo(() => (
    interviews.filter(interview => {
      const isUpcoming = new Date(interview.scheduledAt ?? interview.dateTime).getTime() > now;
      return activeTab === 'upcoming' ? isUpcoming : !isUpcoming;
    })
  ), [activeTab, interviews, now]);

  const onboardingItems = useMemo(() => (
    [...onboardings].sort((first, second) => {
      const firstTime = new Date(first?.updatedAt ?? first?.createdAt ?? 0).getTime();
      const secondTime = new Date(second?.updatedAt ?? second?.createdAt ?? 0).getTime();
      return secondTime - firstTime;
    })
  ), [onboardings]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={[styles.header, { paddingTop: insets.top + INTERN_SPACING.sm }]}>
        <Text style={styles.title}>Interviews</Text>
        <View style={styles.tabRow}>
          {TABS.map(tab => (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tab, activeTab === tab.id && styles.tabActive]}
              onPress={() => setActiveTab(tab.id)}>
              <Text style={[styles.tabLabel, activeTab === tab.id && styles.tabLabelActive]}>{tab.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingList}>
          {[1, 2, 3].map(item => <InternSkeletonOpportunityCard key={item} />)}
        </View>
      ) : (
        <FlatList
          data={activeTab === 'onboarding' ? onboardingItems : filteredInterviews}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={INTERN_SEMANTIC.primary} />
          }
          ListEmptyComponent={
            <InternEmptyState
              icon={activeTab === 'onboarding' ? 'document-text-outline' : 'calendar-outline'}
              title={
                activeTab === 'onboarding'
                  ? 'No onboarding updates'
                  : activeTab === 'upcoming'
                    ? 'No upcoming interviews'
                    : 'No past interviews'
              }
              description={
                activeTab === 'onboarding'
                  ? 'Your onboarding steps will appear here after you accept an offer.'
                  : activeTab === 'upcoming'
                    ? 'When you get shortlisted, your interviews will show up here'
                    : 'Your completed interviews will appear here'
              }
            />
          }
          renderItem={({ item }) => (
            activeTab === 'onboarding' ? (
              <OnboardingCard
                onboarding={item}
                onPress={() => navigation.navigate('InternOnboardingDetail', { onboardingId: item.id })}
              />
            ) : (
              <InterviewCard
                interview={item}
                onPress={() => navigation.navigate('InternInterviewDetail', { interviewId: item.id, interview: item })}
              />
            )
          )}
        />
      )}
    </View>
  );
}

function CompanyLogo({ logoUrl, name }: { logoUrl?: string; name?: string }) {
  const normalizedLogoUrl = normalizeAssetUrl(logoUrl);

  if (normalizedLogoUrl) {
    return <Image source={{ uri: normalizedLogoUrl }} style={styles.logo} resizeMode="cover" />;
  }

  return (
    <View style={[styles.logo, styles.logoFallback]}>
      <Text style={styles.logoText}>{String(name ?? '?').charAt(0).toUpperCase()}</Text>
    </View>
  );
}

function InterviewCard({ interview, onPress }: { interview: any; onPress: () => void }) {
  const date = new Date(interview.scheduledAt ?? interview.dateTime ?? Date.now());
  const now = Date.now();
  const isUpcoming = date.getTime() > now;
  const diffMs = date.getTime() - now;
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  const meta = MODE_META[interview.mode ?? interview.type] ?? MODE_META.VIDEO;
  const countdown = isUpcoming
    ? diffDays > 0 ? `in ${diffDays}d` : diffHours > 0 ? `in ${diffHours}h` : 'Today'
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const company = interview.opportunity?.company;
  const roundLabel = interview?.round ?? (interview?.roundNumber ? `Round ${interview.roundNumber}` : null);
  const responsePending = Boolean(interview?.isResponsePending) && isUpcoming;

  return (
    <TouchableOpacity style={[styles.card, isUpcoming && styles.cardUpcoming]} onPress={onPress} activeOpacity={0.85}>
      {isUpcoming && diffDays <= 1 && (
        <View style={styles.urgentBadge}>
          <Text style={styles.urgentText}>Soon</Text>
        </View>
      )}
      <View style={styles.cardHeader}>
        <CompanyLogo logoUrl={company?.logoUrl} name={company?.name} />
        <View style={styles.cardText}>
          <Text style={styles.cardTitle} numberOfLines={1}>{interview.opportunity?.title ?? 'Interview'}</Text>
          <Text style={styles.cardCompany}>{company?.name ?? interview.company ?? '-'}</Text>
        </View>
        <Text style={[styles.countdown, !isUpcoming && styles.pastCountdown]}>{countdown}</Text>
      </View>
      <View style={styles.detailsRow}>
        <View style={styles.detailItem}>
          <Ionicons name="calendar-outline" size={13} color={INTERN_SEMANTIC.textTertiary} />
          <Text style={styles.detailText}>{date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="time-outline" size={13} color={INTERN_SEMANTIC.textTertiary} />
          <Text style={styles.detailText}>{date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</Text>
        </View>
        <InternBadge label={meta.label} variant="default" />
        {roundLabel ? <InternBadge label={roundLabel} variant="info" /> : null}
      </View>
      {responsePending ? (
        <View style={styles.pendingBanner}>
          <Ionicons name="chatbubble-ellipses-outline" size={14} color={INTERN_SEMANTIC.primary} />
          <Text style={styles.pendingBannerText}>Response pending: open this interview to accept, decline, or reschedule.</Text>
        </View>
      ) : null}
      {interview.meetingLink && isUpcoming && (
        <TouchableOpacity style={styles.joinBtn} onPress={() => Linking.openURL(interview.meetingLink)}>
          <Ionicons name="videocam-outline" size={16} color="#fff" />
          <Text style={styles.joinBtnText}>Join Meeting</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
}

function OnboardingCard({ onboarding, onPress }: { onboarding: any; onPress: () => void }) {
  const metadata = onboarding?.metadata ?? {};
  const company = onboarding?.offer?.application?.opportunity?.company;
  const companyName = metadata?.companyName ?? company?.name ?? 'Company';
  const title = metadata?.designation ?? onboarding?.offer?.application?.opportunity?.title ?? 'Onboarding';
  const tasks = Array.isArray(onboarding?.tasks) ? onboarding.tasks : [];
  const completedTasks = tasks.filter((task: any) => String(task?.status ?? '').toUpperCase() === 'COMPLETED').length;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.cardHeader}>
        <CompanyLogo logoUrl={company?.logoUrl} name={companyName} />
        <View style={styles.cardText}>
          <Text style={styles.cardTitle} numberOfLines={1}>{title}</Text>
          <Text style={styles.cardCompany}>{companyName}</Text>
        </View>
        <InternBadge
          label={String(onboarding?.status ?? 'PENDING')}
          variant={String(onboarding?.status ?? '').toUpperCase() === 'COMPLETED' ? 'success' : 'warning'}
        />
      </View>
      <View style={styles.detailsRow}>
        <View style={styles.detailItem}>
          <Ionicons name="checkmark-done-outline" size={13} color={INTERN_SEMANTIC.textTertiary} />
          <Text style={styles.detailText}>{completedTasks}/{tasks.length} tasks done</Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="document-text-outline" size={13} color={INTERN_SEMANTIC.textTertiary} />
          <Text style={styles.detailText}>Open details</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  header: {
    backgroundColor: INTERN_SEMANTIC.surface,
    paddingHorizontal: INTERN_SPACING.base,
    paddingBottom: INTERN_SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: INTERN_SEMANTIC.border,
    ...INTERN_SHADOW.sm,
  },
  title: { fontSize: INTERN_FONT_SIZE.xl, fontWeight: INTERN_FONT_WEIGHT.extrabold, color: INTERN_SEMANTIC.textPrimary, marginBottom: INTERN_SPACING.md },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: INTERN_SEMANTIC.background,
    borderRadius: INTERN_RADIUS.full,
    padding: 3,
    alignSelf: 'flex-start',
    marginBottom: INTERN_SPACING.sm,
  },
  tab: { paddingHorizontal: INTERN_SPACING.lg, paddingVertical: INTERN_SPACING.xs, borderRadius: INTERN_RADIUS.full },
  tabActive: { backgroundColor: INTERN_SEMANTIC.surface, ...INTERN_SHADOW.sm },
  tabLabel: { fontSize: INTERN_FONT_SIZE.sm, fontWeight: INTERN_FONT_WEIGHT.medium, color: INTERN_SEMANTIC.textTertiary },
  tabLabelActive: { color: INTERN_SEMANTIC.primary, fontWeight: INTERN_FONT_WEIGHT.semibold },
  loadingList: { padding: INTERN_SPACING.base },
  list: { padding: INTERN_SPACING.base, paddingBottom: INTERN_SPACING['3xl'] },
  card: { backgroundColor: INTERN_SEMANTIC.surface, borderRadius: INTERN_RADIUS.lg, padding: INTERN_SPACING.base, marginBottom: INTERN_SPACING.md, ...INTERN_SHADOW.sm },
  cardUpcoming: { borderLeftWidth: 3, borderLeftColor: INTERN_SEMANTIC.primary },
  urgentBadge: {
    position: 'absolute',
    top: INTERN_SPACING.sm,
    right: INTERN_SPACING.sm,
    backgroundColor: INTERN_SEMANTIC.accent,
    borderRadius: INTERN_RADIUS.full,
    paddingHorizontal: INTERN_SPACING.sm,
    paddingVertical: 2,
  },
  urgentText: { fontSize: INTERN_FONT_SIZE.xs, color: '#fff', fontWeight: INTERN_FONT_WEIGHT.bold },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: INTERN_SPACING.md, marginBottom: INTERN_SPACING.md },
  logo: { width: 48, height: 48, borderRadius: INTERN_RADIUS.md },
  logoFallback: { backgroundColor: INTERN_COLORS.navy[100], alignItems: 'center', justifyContent: 'center' },
  logoText: { color: INTERN_SEMANTIC.primary, fontSize: INTERN_FONT_SIZE.md, fontWeight: INTERN_FONT_WEIGHT.bold },
  cardText: { flex: 1 },
  cardTitle: { fontSize: INTERN_FONT_SIZE.base, fontWeight: INTERN_FONT_WEIGHT.semibold, color: INTERN_SEMANTIC.textPrimary },
  cardCompany: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary, marginTop: 2 },
  countdown: { fontSize: INTERN_FONT_SIZE.sm, fontWeight: INTERN_FONT_WEIGHT.bold, color: INTERN_SEMANTIC.primary },
  pastCountdown: { color: INTERN_SEMANTIC.textTertiary },
  detailsRow: { flexDirection: 'row', alignItems: 'center', gap: INTERN_SPACING.base, flexWrap: 'wrap' },
  detailItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  detailText: { fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.textSecondary },
  pendingBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: INTERN_SPACING.xs,
    marginTop: INTERN_SPACING.md,
    padding: INTERN_SPACING.sm,
    borderRadius: INTERN_RADIUS.md,
    backgroundColor: INTERN_COLORS.navy[50],
  },
  pendingBannerText: {
    flex: 1,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.primary,
    lineHeight: INTERN_FONT_SIZE.xs * 1.5,
  },
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: INTERN_SPACING.sm,
    backgroundColor: INTERN_SEMANTIC.primary,
    borderRadius: INTERN_RADIUS.md,
    padding: INTERN_SPACING.sm,
    marginTop: INTERN_SPACING.md,
  },
  joinBtnText: { color: '#fff', fontWeight: INTERN_FONT_WEIGHT.semibold, fontSize: INTERN_FONT_SIZE.sm },
});
