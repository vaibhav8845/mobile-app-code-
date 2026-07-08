import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { internOpportunitiesService } from '../../services/api/opportunities.service';
import { internResumesService } from '../../services/api/resumes.service';
import { internUserService } from '../../services/api/user.service';
import { useInternAuthStore } from '../../store/auth.store';
import { useInternActivityCountsStore } from '../../store/activity-counts.store';
import { useInternUIStore } from '../../store/ui.store';
import { InternScreenHeader } from '../../components/layout';
import {
  InternEmptyState,
  InternOpportunityCard,
  InternSkeletonOpportunityCard,
  type OpportunityItem,
} from '../../components/ui';
import {
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_RADIUS,
  INTERN_SEMANTIC,
  INTERN_SPACING,
} from '../../constants/ui.constants';
import {
  extractCandidateSignals,
  prioritizeMatchedOpportunities,
} from '../../utils/opportunity-match';
import type { InternTabScreenProps } from '../../navigation/types';

type Props = InternTabScreenProps<'InternExplore'>;

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'INTERNSHIP', label: 'Internship' },
  { id: 'FRESHER_JOB', label: 'Fresher' },
  { id: 'remote', label: 'Remote' },
  { id: 'FULL_TIME', label: 'Full-time' },
];

export default function ExploreScreen({ navigation }: Props) {
  const ensureBackendSession = useInternAuthStore(state => state.ensureBackendSession);
  const refreshCounts = useInternActivityCountsStore(state => state.refreshCounts);
  const setSavedJobs = useInternActivityCountsStore(state => state.setSavedJobs);
  const addToast = useInternUIStore(state => state.addToast);
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [items, setItems] = useState<OpportunityItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const requestIdRef = useRef(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pageRef = useRef(1);
  const itemsRef = useRef<OpportunityItem[]>([]);

  const buildSearchParams = (q: string, filter: string, pageToLoad: number) => {
    const params: Record<string, any> = {
      page: pageToLoad,
      limit: 15,
    };

    if (q.trim()) params.search = q.trim();

    if (filter !== 'all') {
      if (filter === 'remote') params.workMode = 'REMOTE';
      else params.type = filter;
    }

    return params;
  };

  const loadPage = useCallback(async ({
    reset,
    nextQuery,
    nextFilter,
    pageToLoad,
    showRefresh,
  }: {
    reset: boolean;
    nextQuery: string;
    nextFilter: string;
    pageToLoad: number;
    showRefresh?: boolean;
  }) => {
    if (loadingMore && !reset) return;

    const requestId = ++requestIdRef.current;
    if (reset) {
      if (showRefresh) setRefreshing(true);
      else if (itemsRef.current.length === 0) setLoading(true);
    } else {
      setLoadingMore(true);
    }

    try {
      const shouldFilter = nextQuery.trim().length > 0 || nextFilter !== 'all';
      const [opportunitiesRes, resumesRes, profileRes] = await Promise.allSettled([
        shouldFilter
          ? internOpportunitiesService.searchOpportunities(buildSearchParams(nextQuery, nextFilter, pageToLoad) as any)
          : internOpportunitiesService.getOpportunities(pageToLoad, 15),
        internResumesService.getMyResumes(1, 20),
        internUserService.getProfile(),
      ]);

      if (requestId !== requestIdRef.current) return;

      const response = opportunitiesRes.status === 'fulfilled'
        ? opportunitiesRes.value
        : ({ data: [], total: 0, meta: { total: 0 } } as any);
      const resumeItems = resumesRes.status === 'fulfilled' ? ((resumesRes.value as any)?.data ?? []) : [];
      const latestProfile = profileRes.status === 'fulfilled'
        ? ((profileRes.value as any)?.data ?? profileRes.value)
        : null;
      const candidateSignals = extractCandidateSignals(latestProfile, resumeItems);
      const rawData: OpportunityItem[] = Array.isArray((response as any)?.data) ? (response as any).data : [];
      const ranked = prioritizeMatchedOpportunities(rawData, rawData, candidateSignals.skills, candidateSignals.resumeText);
      const nextTotal = Number((response as any)?.total ?? (response as any)?.meta?.total ?? ranked.length);
      const merged = reset ? ranked : [...itemsRef.current, ...ranked.filter(item => !itemsRef.current.some(existing => existing.id === item.id))];

      itemsRef.current = merged;
      pageRef.current = pageToLoad;
      setItems(merged);
      setTotal(nextTotal);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    }
  }, [loadingMore]);

  useEffect(() => {
    loadPage({ reset: true, nextQuery: query, nextFilter: activeFilter, pageToLoad: 1 });
  }, [loadPage]);

  useEffect(() => {
    loadPage({ reset: true, nextQuery: query, nextFilter: activeFilter, pageToLoad: 1 });
  }, [activeFilter, loadPage]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      loadPage({ reset: true, nextQuery: query, nextFilter: activeFilter, pageToLoad: 1 });
    }, 350);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [loadPage, query]);

  const onRefresh = () => {
    loadPage({ reset: true, nextQuery: query, nextFilter: activeFilter, pageToLoad: 1, showRefresh: true });
  };

  const onEndReached = () => {
    if (loading || loadingMore || itemsRef.current.length >= total) return;
    loadPage({
      reset: false,
      nextQuery: query,
      nextFilter: activeFilter,
      pageToLoad: pageRef.current + 1,
    });
  };

  const onSearchChange = (text: string) => {
    setQuery(text);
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

      const nextItems = itemsRef.current.map(current => (
        current.id === item.id ? { ...current, isSaved: !item.isSaved } : current
      ));
      itemsRef.current = nextItems;
      setItems(nextItems);
      refreshCounts().catch(() => {});
    } catch {
      addToast('Could not update saved jobs.', 'error');
    }
  };

  const clearSearch = () => {
    setQuery('');
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <InternScreenHeader
        title="Explore"
        subtitle="Browse live internships, fresher jobs, and remote roles"
      >
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={18} color={INTERN_SEMANTIC.textTertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search roles, companies, skills..."
            placeholderTextColor={INTERN_SEMANTIC.textTertiary}
            value={query}
            onChangeText={onSearchChange}
            returnKeyType="search"
          />
          {query.length > 0 ? (
            <TouchableOpacity onPress={clearSearch}>
              <Ionicons name="close-circle" size={18} color={INTERN_SEMANTIC.textTertiary} />
            </TouchableOpacity>
          ) : null}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {FILTERS.map(filter => (
            <TouchableOpacity
              key={filter.id}
              style={[styles.chip, activeFilter === filter.id && styles.chipActive]}
              onPress={() => setActiveFilter(filter.id)}
              activeOpacity={0.75}>
              <Text style={[styles.chipLabel, activeFilter === filter.id && styles.chipLabelActive]}>
                {filter.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </InternScreenHeader>

      {loading && items.length === 0 ? (
        <ScrollView contentContainerStyle={styles.loadingList}>
          {[1, 2, 3, 4].map(item => <InternSkeletonOpportunityCard key={item} />)}
        </ScrollView>
      ) : (
        <FlatList
          data={items}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={INTERN_SEMANTIC.primary} />
          }
          onEndReached={onEndReached}
          onEndReachedThreshold={0.35}
          ListEmptyComponent={(
            <InternEmptyState
              icon="search-outline"
              title="No results found"
              description={query ? `No opportunities match "${query}"` : 'No opportunities available right now'}
            />
          )}
          ListFooterComponent={
            loadingMore ? <ActivityIndicator color={INTERN_SEMANTIC.primary} style={styles.footerLoader} /> : null
          }
          renderItem={({ item }) => (
            <InternOpportunityCard
              item={item}
              onPress={() => navigation.navigate('InternOpportunityDetail', { opportunityId: item.id })}
              onSave={() => toggleSaveOpportunity(item)}
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: INTERN_SEMANTIC.background,
    borderRadius: INTERN_RADIUS.full,
    paddingHorizontal: INTERN_SPACING.base,
    paddingVertical: INTERN_SPACING.sm,
    gap: INTERN_SPACING.sm,
    marginBottom: INTERN_SPACING.md,
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
  },
  searchInput: { flex: 1, fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textPrimary, padding: 0 },
  filterRow: { paddingBottom: INTERN_SPACING.sm, gap: INTERN_SPACING.sm },
  chip: {
    paddingHorizontal: INTERN_SPACING.base,
    paddingVertical: INTERN_SPACING.xs,
    borderRadius: INTERN_RADIUS.full,
    backgroundColor: INTERN_SEMANTIC.background,
    borderWidth: 1.5,
    borderColor: INTERN_SEMANTIC.border,
  },
  chipActive: { backgroundColor: INTERN_SEMANTIC.primary, borderColor: INTERN_SEMANTIC.primary },
  chipLabel: { fontSize: INTERN_FONT_SIZE.sm, fontWeight: INTERN_FONT_WEIGHT.medium, color: INTERN_SEMANTIC.textSecondary },
  chipLabelActive: { color: '#fff', fontWeight: INTERN_FONT_WEIGHT.semibold },
  loadingList: { padding: INTERN_SPACING.base },
  list: { padding: INTERN_SPACING.base, paddingBottom: INTERN_SPACING['3xl'] },
  footerLoader: { marginVertical: INTERN_SPACING.xl },
});
