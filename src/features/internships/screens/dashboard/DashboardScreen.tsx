import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { internAssessmentsService } from '../../services/api/assessments.service';
import { internCampusDrivesService } from '../../services/api/campus-drives.service';
import { internChatService } from '../../services/api/chat.service';
import { internInterviewsService } from '../../services/api/interviews.service';
import { internOpportunitiesService } from '../../services/api/opportunities.service';
import { internResumesService } from '../../services/api/resumes.service';
import { internUserService } from '../../services/api/user.service';
import { useInternAuthStore } from '../../store/auth.store';
import { useInternActivityCountsStore } from '../../store/activity-counts.store';
import { useInternUIStore } from '../../store/ui.store';
import { normalizeProfileImageUrl } from '../../utils/profile-image';
import {
  extractCandidateSignals,
  getOpportunityMatchScore,
  mergeRecommendedIntoLatest,
} from '../../utils/opportunity-match';
import {
  InternAvatar,
  InternEmptyState,
  InternOpportunityCard,
  InternSkeletonOpportunityCard,
  type OpportunityItem,
} from '../../components/ui';
import {
  INTERN_COLORS,
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_RADIUS,
  INTERN_SEMANTIC,
  INTERN_SHADOW,
  INTERN_SPACING,
} from '../../constants/ui.constants';
import type { InternTabScreenProps } from '../../navigation/types';

type Props = InternTabScreenProps<'InternHome'>;

function buildDisplayName(user: any, candidateProfile: any) {
  const profileFirstName = candidateProfile?.firstName ?? candidateProfile?.first_name ?? '';
  const profileLastName = candidateProfile?.lastName ?? candidateProfile?.last_name ?? '';
  const combinedProfileName = [profileFirstName, profileLastName].filter(Boolean).join(' ').trim();

  if (combinedProfileName) return combinedProfileName;

  const directProfileName = String(
    candidateProfile?.name ??
    candidateProfile?.full_name ??
    user?.name ??
    '',
  ).trim();
  if (directProfileName) return directProfileName;

  const combinedUserName = [user?.firstName ?? '', user?.lastName ?? ''].filter(Boolean).join(' ').trim();
  if (combinedUserName) return combinedUserName;

  return user?.email?.split('@')[0] || 'there';
}

function buildAvatarUri(user: any, candidateProfile: any) {
  return normalizeProfileImageUrl(
    candidateProfile?.avatarUrl ??
    candidateProfile?.avatar_url ??
    candidateProfile?.profileImage ??
    candidateProfile?.profile_image ??
    candidateProfile?.image ??
    user?.avatarUrl ??
    user?.avatar_url ??
    user?.profileImage ??
    user?.profile_image ??
    user?.image,
  );
}

export default function DashboardScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const user = useInternAuthStore(state => state.user);
  const refreshUser = useInternAuthStore(state => state.refreshUser);
  const ensureBackendSession = useInternAuthStore(state => state.ensureBackendSession);
  const refreshCounts = useInternActivityCountsStore(state => state.refreshCounts);
  const setSavedJobs = useInternActivityCountsStore(state => state.setSavedJobs);
  const addToast = useInternUIStore(state => state.addToast);
  const candidateProfile = user?.candidateProfile;

  const [recommended, setRecommended] = useState<OpportunityItem[]>([]);
  const [latest, setLatest] = useState<OpportunityItem[]>([]);
  const [appCount, setAppCount] = useState<number | null>(null);
  const [interviewCount, setInterviewCount] = useState<number | null>(null);
  const [assessmentCount, setAssessmentCount] = useState<number | null>(null);
  const [campusDriveCount, setCampusDriveCount] = useState<number | null>(null);
  const [chatCount, setChatCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const [recRes, latestRes, resumesRes, profileRes, statsRes, interviewsRes, assessmentRes, campusRes, chatRes] = await Promise.allSettled([
        internOpportunitiesService.getRecommendedOpportunities(6),
        internOpportunitiesService.getOpportunities(1, 8),
        internResumesService.getMyResumes(1, 20),
        internUserService.getProfile(),
        internUserService.getStats(),
        internInterviewsService.getMyInterviews(1, 100),
        internAssessmentsService.getAssessments(1, 1),
        internCampusDrivesService.getCampusDrives(1, 1, { upcoming: true }),
        internChatService.getChats(1, 1),
      ]);
      const recommendedItems = recRes.status === 'fulfilled' ? ((recRes.value as any)?.data ?? []) : [];
      const latestItems = latestRes.status === 'fulfilled' ? ((latestRes.value as any)?.data ?? []) : [];
      const resumeItems = resumesRes.status === 'fulfilled' ? ((resumesRes.value as any)?.data ?? []) : [];
      const latestProfile = profileRes.status === 'fulfilled'
        ? ((profileRes.value as any)?.data ?? profileRes.value)
        : useInternAuthStore.getState().user?.candidateProfile;
      const candidateSignals = extractCandidateSignals(latestProfile, resumeItems);
      const mergedLatest = mergeRecommendedIntoLatest(
        latestItems,
        recommendedItems,
        candidateSignals.skills,
        candidateSignals.resumeText,
      );
      const rankedRecommended = mergeRecommendedIntoLatest(
        recommendedItems,
        recommendedItems,
        candidateSignals.skills,
        candidateSignals.resumeText,
      ).slice(0, 6);
      const fallbackRecommended = rankedRecommended.length > 0
        ? rankedRecommended
        : mergedLatest.filter(item => getOpportunityMatchScore(item, candidateSignals.skills, candidateSignals.resumeText, new Set()) > 0).slice(0, 6);

      setRecommended(fallbackRecommended);
      setLatest(mergedLatest);

      if (statsRes.status === 'fulfilled') {
        const value = statsRes.value as any;
        setAppCount(Number(value?.applications ?? 0));
      } else {
        setAppCount(0);
      }
      if (interviewsRes.status === 'fulfilled') {
        const value = interviewsRes.value as any;
        setInterviewCount(value?.total ?? value?.meta?.total ?? value?.data?.length ?? 0);
      } else {
        setInterviewCount(0);
      }
      if (assessmentRes.status === 'fulfilled') {
        const value = assessmentRes.value as any;
        setAssessmentCount(value?.total ?? value?.meta?.total ?? value?.data?.length ?? 0);
      } else {
        setAssessmentCount(0);
      }
      if (campusRes.status === 'fulfilled') {
        const value = campusRes.value as any;
        setCampusDriveCount(value?.total ?? value?.meta?.total ?? value?.data?.length ?? 0);
      } else {
        setCampusDriveCount(0);
      }
      if (chatRes.status === 'fulfilled') {
        const value = chatRes.value as any;
        setChatCount(value?.total ?? value?.meta?.total ?? value?.data?.length ?? 0);
      } else {
        setChatCount(0);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useFocusEffect(
    useCallback(() => {
      refreshUser().catch(() => {});
      fetchAll();
    }, [fetchAll, refreshUser]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchAll();
  };

  const toggleSaveOpportunity = async (item: OpportunityItem) => {
    try {
      const canProceed = await ensureBackendSession();
      if (!canProceed) {
        addToast('Please sign in to save jobs.', 'warning');
        return;
      }

      if (item.isSaved) {
        await internOpportunitiesService.unsaveOpportunity(item.id);
        setSavedJobs(useInternActivityCountsStore.getState().savedJobs - 1);
        addToast('Job removed from your saved list.', 'info');
      } else {
        await internOpportunitiesService.saveOpportunity(item.id);
        setSavedJobs(useInternActivityCountsStore.getState().savedJobs + 1);
        addToast('Job saved to your shortlist.', 'success');
      }

      const nextSaved = !item.isSaved;
      setRecommended(prev => prev.map(current => (
        current.id === item.id ? { ...current, isSaved: nextSaved } : current
      )));
      setLatest(prev => prev.map(current => (
        current.id === item.id ? { ...current, isSaved: nextSaved } : current
      )));
      refreshCounts().catch(() => {});
    } catch {
      addToast('Could not update saved jobs.', 'error');
    }
  };

  const goToDetail = (opportunityId: string) => {
    navigation.navigate('InternOpportunityDetail', { opportunityId });
  };

  const dashboardUser = {
    ...(user ?? {}),
    name: (user as any)?.name,
    email: user?.email,
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
  };
  const dashboardCandidateProfile = {
    ...(candidateProfile ?? {}),
    name: (candidateProfile as any)?.name,
    full_name: (candidateProfile as any)?.full_name,
    avatarUrl: candidateProfile?.avatarUrl,
    profileImage: candidateProfile?.profileImage,
    avatar_url: (candidateProfile as any)?.avatar_url,
  };
  const fullName = buildDisplayName(dashboardUser, dashboardCandidateProfile);
  const profileAvatarUri = buildAvatarUri(dashboardUser, dashboardCandidateProfile);
  const profileCompletePct = candidateProfile?.careerScore ?? user?.profileCompletePct ?? 0;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={INTERN_SEMANTIC.surface} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={INTERN_SEMANTIC.primary} />
        }
        stickyHeaderIndices={[0]}>
        <View style={[styles.hero, { paddingTop: insets.top + INTERN_SPACING.md }]}>
          <View style={styles.heroRow}>
            <View style={styles.heroBrandBlock}>
              <Image
                source={require('../../../../assets/logo_inter.png')}
                style={styles.headerLogo}
                resizeMode="contain"
              />
              <Text style={styles.greeting}>Welcome back, {fullName}</Text>
            </View>
            <View style={styles.heroActions}>
              <TouchableOpacity style={styles.profileButton} onPress={() => navigation.navigate('InternProfile')} activeOpacity={0.85}>
                <View style={styles.profileAvatarWrap}>
                  <InternAvatar
                    uri={profileAvatarUri}
                    name={fullName}
                    size="md"
                  />
                </View>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity style={styles.searchBar} onPress={() => navigation.navigate('InternExplore')} activeOpacity={0.85}>
            <View style={styles.searchIconWrap}>
              <Ionicons name="search-outline" size={18} color={INTERN_SEMANTIC.primary} />
            </View>
            <View style={styles.searchTextWrap}>
              <Text style={styles.searchPlaceholder}>Search internships, companies, skills</Text>
              <Text style={styles.searchHint}>Tap to explore candidate opportunities</Text>
            </View>
            <Ionicons name="arrow-forward-outline" size={18} color={INTERN_SEMANTIC.textTertiary} />
          </TouchableOpacity>
        </View>

        <View style={styles.statsRow}>
          <StatCard
            icon="document-text-outline"
            label="Applied"
            value={appCount !== null ? String(appCount) : '-'}
            color={INTERN_COLORS.navy[700]}
            bg={INTERN_COLORS.navy[50]}
            loading={loading}
            onPress={() => navigation.navigate('InternApplications')}
          />
          <StatCard
            icon="calendar-outline"
            label="Interviews"
            value={interviewCount !== null ? String(interviewCount) : '-'}
            color={INTERN_COLORS.success[600]}
            bg={INTERN_COLORS.success[50]}
            loading={loading}
            onPress={() => navigation.navigate('InternInterviews')}
          />
          <StatCard
            icon="person-circle-outline"
            label="Profile"
            value={profileCompletePct != null ? `${profileCompletePct}%` : '-'}
            color={INTERN_COLORS.warning[600]}
            bg={INTERN_COLORS.warning[50]}
            loading={loading}
            onPress={() => navigation.navigate('InternProfile')}
          />
        </View>

        <View style={styles.quickSection}>
          <SectionHeader title="Candidate tools" onSeeAll={() => navigation.navigate('InternProfile')} />
          <View style={styles.quickGrid}>
            <QuickActionCard
              icon="document-text-outline"
              title="Assessments"
              subtitle={assessmentCount !== null ? `${assessmentCount} recommendations` : 'Open assessments'}
              onPress={() => navigation.navigate('InternAssessments')}
            />
            <QuickActionCard
              icon="school-outline"
              title="Campus Drives"
              subtitle={campusDriveCount !== null ? `${campusDriveCount} live drives` : 'Explore drives'}
              onPress={() => navigation.navigate('InternCampusDrives')}
            />
            <QuickActionCard
              icon="chatbubble-ellipses-outline"
              title="Messages"
              subtitle={chatCount !== null ? `${chatCount} conversations` : 'Open support chat'}
              onPress={() => navigation.navigate('InternChats')}
            />
          </View>
        </View>

        {(loading || recommended.length > 0) && (
          <>
            <SectionHeader title="Recommended for you" onSeeAll={() => navigation.navigate('InternExplore')} />
            {loading ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.hScroll}
                contentContainerStyle={styles.hScrollContent}>
                {[1, 2, 3].map(item => (
                  <View key={item} style={styles.hCard}>
                    <InternSkeletonOpportunityCard />
                  </View>
                ))}
              </ScrollView>
            ) : (
              <FlatList
                data={recommended}
                keyExtractor={item => item.id}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hScrollContent}
                renderItem={({ item }) => (
                  <View style={styles.hCard}>
                    <InternOpportunityCard
                      item={item}
                      onPress={() => goToDetail(item.id)}
                      onSave={() => toggleSaveOpportunity(item)}
                      compact
                    />
                  </View>
                )}
              />
            )}
          </>
        )}

        <SectionHeader title="Latest opportunities" onSeeAll={() => navigation.navigate('InternExplore')} />
        <View style={styles.latestList}>
          {loading ? (
            [1, 2, 3].map(item => <InternSkeletonOpportunityCard key={item} />)
          ) : latest.length === 0 ? (
            <InternEmptyState icon="search-outline" title="No opportunities found" />
          ) : (
            latest.map(item => (
              <InternOpportunityCard
                key={item.id}
                item={item}
                onPress={() => goToDetail(item.id)}
                onSave={() => toggleSaveOpportunity(item)}
              />
            ))
          )}
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>
    </View>
  );
}

function QuickActionCard({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: string;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.quickCard} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.quickIconWrap}>
        <Ionicons name={icon} size={18} color={INTERN_SEMANTIC.primary} />
      </View>
      <Text style={styles.quickTitle}>{title}</Text>
      <Text style={styles.quickSubtitle}>{subtitle}</Text>
    </TouchableOpacity>
  );
}

function StatCard({
  icon,
  label,
  value,
  color,
  bg,
  loading,
  onPress,
}: {
  icon: string;
  label: string;
  value: string;
  color: string;
  bg: string;
  loading: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={[styles.statCard, { backgroundColor: bg }]} onPress={onPress} activeOpacity={0.8}>
      <View style={[styles.statIcon, { backgroundColor: `${color}22` }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      {loading ? (
        <ActivityIndicator size="small" color={color} style={styles.statLoader} />
      ) : (
        <Text style={[styles.statValue, { color }]}>{value}</Text>
      )}
      <Text style={styles.statLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

function SectionHeader({ title, onSeeAll }: { title: string; onSeeAll: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <TouchableOpacity onPress={onSeeAll}>
        <Text style={styles.seeAll}>See all</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  hero: {
    backgroundColor: INTERN_SEMANTIC.surface,
    paddingHorizontal: INTERN_SPACING.lg,
    paddingBottom: INTERN_SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: INTERN_SEMANTIC.border,
    ...INTERN_SHADOW.sm,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: INTERN_SPACING.md,
    gap: INTERN_SPACING.sm,
  },
  heroBrandBlock: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  headerLogo: {
    width: 190,
    height: 38,
    marginBottom: 2,
  },
  greeting: {
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textSecondary,
    fontWeight: INTERN_FONT_WEIGHT.medium,
    letterSpacing: 0.3,
  },
  heroActions: { flexDirection: 'row', alignItems: 'center', gap: INTERN_SPACING.sm, flexShrink: 0 },
  profileButton: {
    padding: 2,
    borderRadius: 999,
  },
  profileAvatarWrap: {
    padding: 2,
    borderRadius: 999,
    backgroundColor: INTERN_SEMANTIC.surface,
    borderWidth: 2,
    borderColor: INTERN_SEMANTIC.primary,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: INTERN_RADIUS.xl,
    paddingHorizontal: INTERN_SPACING.md,
    paddingVertical: INTERN_SPACING.md,
    gap: INTERN_SPACING.sm,
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
  },
  searchIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF5F5',
  },
  searchTextWrap: { flex: 1, minWidth: 0 },
  searchPlaceholder: {
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textPrimary,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
  },
  searchHint: {
    marginTop: 2,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textTertiary,
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: INTERN_SPACING.base,
    gap: INTERN_SPACING.sm,
    marginTop: INTERN_SPACING.lg,
    marginBottom: INTERN_SPACING.base,
    flexWrap: 'wrap',
  },
  statCard: {
    flexGrow: 1,
    flexBasis: '30%',
    minWidth: 96,
    borderRadius: INTERN_RADIUS.lg,
    padding: INTERN_SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
    ...INTERN_SHADOW.sm,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: INTERN_SPACING.xs,
  },
  statLoader: { marginTop: INTERN_SPACING.xs },
  statValue: { fontSize: INTERN_FONT_SIZE.lg, fontWeight: INTERN_FONT_WEIGHT.bold, marginBottom: 2 },
  statLabel: { fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.textSecondary, fontWeight: INTERN_FONT_WEIGHT.medium },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: INTERN_SPACING.base,
    marginTop: INTERN_SPACING.lg,
    marginBottom: INTERN_SPACING.md,
    gap: INTERN_SPACING.sm,
  },
  sectionTitle: { flex: 1, fontSize: INTERN_FONT_SIZE.base, fontWeight: INTERN_FONT_WEIGHT.bold, color: INTERN_SEMANTIC.textPrimary },
  seeAll: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.primary, fontWeight: INTERN_FONT_WEIGHT.semibold },
  hScroll: { marginBottom: INTERN_SPACING.sm },
  hScrollContent: { paddingHorizontal: INTERN_SPACING.base, gap: INTERN_SPACING.md },
  hCard: { width: 260 },
  emptyWrap: { marginHorizontal: INTERN_SPACING.base, marginBottom: INTERN_SPACING.xl },
  latestList: { paddingHorizontal: INTERN_SPACING.base },
  quickSection: { marginTop: INTERN_SPACING.sm },
  quickGrid: {
    paddingHorizontal: INTERN_SPACING.base,
    flexDirection: 'row',
    gap: INTERN_SPACING.sm,
    flexWrap: 'wrap',
  },
  quickCard: {
    flexBasis: '31%',
    flexGrow: 1,
    minWidth: 104,
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.lg,
    padding: INTERN_SPACING.md,
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
    ...INTERN_SHADOW.sm,
  },
  quickIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFF5F5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: INTERN_SPACING.sm,
  },
  quickTitle: {
    fontSize: INTERN_FONT_SIZE.sm,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
    color: INTERN_SEMANTIC.textPrimary,
  },
  quickSubtitle: {
    marginTop: 4,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textTertiary,
    lineHeight: INTERN_FONT_SIZE.xs * 1.5,
  },
  bottomSpace: { height: INTERN_SPACING['3xl'] },
});
