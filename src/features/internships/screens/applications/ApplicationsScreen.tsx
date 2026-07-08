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
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { internApplicationsService } from '../../services/api/applications.service';
import { InternScreenHeader } from '../../components/layout';
import {
  InternAvatar,
  InternBadge,
  InternEmptyState,
  InternSkeletonOpportunityCard,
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
import { ApplicationStatus } from '../../types';
import type { InternTabScreenProps } from '../../navigation/types';

type Props = InternTabScreenProps<'InternApplications'>;

const TABS = [
  { id: 'all', label: 'All' },
  { id: ApplicationStatus.APPLIED, label: 'Applied' },
  { id: ApplicationStatus.UNDER_REVIEW, label: 'Reviewing' },
  { id: ApplicationStatus.SHORTLISTED, label: 'Shortlisted' },
  { id: ApplicationStatus.INTERVIEW_SCHEDULED, label: 'Interview' },
  { id: ApplicationStatus.INTERVIEW_COMPLETED, label: 'Completed' },
  { id: ApplicationStatus.OFFER_PENDING, label: 'Review Offer' },
  { id: ApplicationStatus.ON_HOLD, label: 'On Hold' },
  { id: ApplicationStatus.OFFER_EXTENDED, label: 'Offer' },
];

const STATUS_META: Record<string, { variant: any; label: string; color: string }> = {
  [ApplicationStatus.APPLIED]: { variant: 'info', label: 'Applied', color: INTERN_COLORS.info[600] },
  [ApplicationStatus.UNDER_REVIEW]: { variant: 'warning', label: 'Reviewing', color: INTERN_COLORS.warning[600] },
  [ApplicationStatus.SHORTLISTED]: { variant: 'navy', label: 'Shortlisted', color: INTERN_COLORS.navy[600] },
  [ApplicationStatus.ASSESSMENT_PENDING]: { variant: 'warning', label: 'Assessment', color: INTERN_COLORS.warning[600] },
  [ApplicationStatus.INTERVIEW_SCHEDULED]: { variant: 'purple', label: 'Interview', color: INTERN_COLORS.purple[600] },
  [ApplicationStatus.INTERVIEW_COMPLETED]: { variant: 'purple', label: 'Interview Completed', color: INTERN_COLORS.purple[600] },
  [ApplicationStatus.OFFER_PENDING]: { variant: 'warning', label: 'Review Offer', color: INTERN_COLORS.warning[600] },
  [ApplicationStatus.OFFER_EXTENDED]: { variant: 'success', label: 'Offered', color: INTERN_COLORS.success[600] },
  [ApplicationStatus.OFFER_ACCEPTED]: { variant: 'success', label: 'Accepted', color: INTERN_COLORS.success[600] },
  [ApplicationStatus.OFFER_DECLINED]: { variant: 'error', label: 'Declined', color: INTERN_COLORS.crimson[500] },
  [ApplicationStatus.HIRED]: { variant: 'success', label: 'Hired', color: INTERN_COLORS.success[600] },
  [ApplicationStatus.REJECTED]: { variant: 'error', label: 'Rejected', color: INTERN_COLORS.crimson[500] },
  [ApplicationStatus.ON_HOLD]: { variant: 'warning', label: 'On hold', color: INTERN_COLORS.warning[600] },
  [ApplicationStatus.WITHDRAWN]: { variant: 'default', label: 'Withdrawn', color: INTERN_SEMANTIC.textTertiary },
};

export default function ApplicationsScreen({ navigation }: Props) {
  const [activeTab, setActiveTab] = useState('all');
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchApplications = useCallback(async () => {
    try {
      const res = await internApplicationsService.getMyApplications(1, 50);
      setApplications((res as any)?.data ?? []);
    } catch {
      setApplications([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  useFocusEffect(
    useCallback(() => {
      fetchApplications();

      const intervalId = setInterval(() => {
        fetchApplications();
      }, 15000);

      return () => clearInterval(intervalId);
    }, [fetchApplications]),
  );

  useEffect(() => {
    const unsubscribe = navigation.addListener('tabPress', () => {
      fetchApplications();
    });

    return unsubscribe;
  }, [fetchApplications, navigation]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchApplications();
  };

  const filtered = activeTab === 'all'
    ? applications
    : applications.filter(item => item.status === activeTab);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <InternScreenHeader
        title="My Applications"
        subtitle={`${applications.length} total applications`}
      >
        <FlatList
          data={TABS}
          keyExtractor={item => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabList}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.tab, activeTab === item.id && styles.tabActive]}
              onPress={() => setActiveTab(item.id)}
              activeOpacity={0.75}>
              <Text style={[styles.tabLabel, activeTab === item.id && styles.tabLabelActive]}>{item.label}</Text>
            </TouchableOpacity>
          )}
        />
      </InternScreenHeader>

      {loading ? (
        <FlatList
          data={[1, 2, 3]}
          keyExtractor={item => String(item)}
          contentContainerStyle={styles.list}
          renderItem={() => <InternSkeletonOpportunityCard />}
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={INTERN_SEMANTIC.primary} />
          }
          ListEmptyComponent={
            <InternEmptyState
              icon="document-text-outline"
              title="No applications yet"
              description={activeTab === 'all' ? 'Start exploring opportunities and apply.' : `No ${TABS.find(tab => tab.id === activeTab)?.label.toLowerCase()} applications`}
              action={{ label: 'Explore Internships', onPress: () => navigation.navigate('InternExplore') }}
            />
          }
          renderItem={({ item }) => (
            <ApplicationCard
              application={item}
              onPress={() => navigation.navigate('InternApplicationDetail', { applicationId: item.id })}
            />
          )}
        />
      )}
    </View>
  );
}

function ApplicationCard({ application, onPress }: { application: any; onPress: () => void }) {
  const meta = STATUS_META[application.status] ?? STATUS_META.APPLIED;
  const date = application.createdAt
    ? new Date(application.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.cardHeader}>
        <InternAvatar
          uri={application.opportunity?.company?.logoUrl}
          name={application.opportunity?.company?.name ?? '?'}
          size="md"
        />
        <View style={styles.cardText}>
          <Text style={styles.cardTitle} numberOfLines={1}>{application.opportunity?.title ?? 'Internship'}</Text>
          <Text style={styles.cardCompany} numberOfLines={1}>{application.opportunity?.company?.name ?? '-'}</Text>
        </View>
        <View style={[styles.statusDot, { backgroundColor: meta.color }]} />
      </View>
      <View style={styles.cardFooter}>
        <View style={styles.metaItem}>
          <Ionicons name="calendar-outline" size={12} color={INTERN_SEMANTIC.textTertiary} />
          <Text style={styles.metaText}>Applied {date}</Text>
        </View>
        <InternBadge label={meta.label} variant={meta.variant} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  tabList: { gap: INTERN_SPACING.sm, paddingBottom: INTERN_SPACING.sm },
  tab: {
    paddingHorizontal: INTERN_SPACING.base,
    paddingVertical: INTERN_SPACING.xs,
    borderRadius: INTERN_RADIUS.full,
    borderWidth: 1.5,
    borderColor: INTERN_SEMANTIC.border,
    backgroundColor: INTERN_SEMANTIC.background,
  },
  tabActive: { backgroundColor: INTERN_SEMANTIC.primary, borderColor: INTERN_SEMANTIC.primary },
  tabLabel: { fontSize: INTERN_FONT_SIZE.sm, fontWeight: INTERN_FONT_WEIGHT.medium, color: INTERN_SEMANTIC.textSecondary },
  tabLabelActive: { color: '#fff', fontWeight: INTERN_FONT_WEIGHT.semibold },
  list: { padding: INTERN_SPACING.base, paddingBottom: INTERN_SPACING['3xl'] },
  card: {
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.lg,
    padding: INTERN_SPACING.base,
    marginBottom: INTERN_SPACING.md,
    ...INTERN_SHADOW.sm,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: INTERN_SPACING.md, marginBottom: INTERN_SPACING.sm },
  cardText: { flex: 1 },
  cardTitle: { fontSize: INTERN_FONT_SIZE.base, fontWeight: INTERN_FONT_WEIGHT.semibold, color: INTERN_SEMANTIC.textPrimary },
  cardCompany: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary, marginTop: 2 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.textTertiary },
});
