import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { internOpportunitiesService } from '../../services/api/opportunities.service';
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
  INTERN_SEMANTIC,
  INTERN_SPACING,
} from '../../constants/ui.constants';
import type { InternAppScreenProps } from '../../navigation/types';

type Props = InternAppScreenProps<'InternSavedJobs'>;

export default function SavedJobsScreen({ navigation }: Props) {
  const ensureBackendSession = useInternAuthStore(state => state.ensureBackendSession);
  const refreshCounts = useInternActivityCountsStore(state => state.refreshCounts);
  const setSavedJobs = useInternActivityCountsStore(state => state.setSavedJobs);
  const addToast = useInternUIStore(state => state.addToast);
  const [items, setItems] = useState<OpportunityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [authRequired, setAuthRequired] = useState(false);

  const fetchSaved = useCallback(async () => {
    try {
      const canProceed = await ensureBackendSession();
      if (!canProceed) {
        setAuthRequired(true);
        setItems([]);
        return;
      }

      setAuthRequired(false);
      const res = await internOpportunitiesService.getSavedOpportunities();
      const nextItems = (res as any)?.data ?? [];
      setItems(nextItems);
      setSavedJobs(nextItems.length);
    } catch {
      setItems([]);
      setSavedJobs(0);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchSaved();
  }, [fetchSaved]);

  useFocusEffect(
    useCallback(() => {
      fetchSaved();
    }, [fetchSaved]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchSaved();
  };

  const unsave = async (id: string) => {
    try {
      const canProceed = await ensureBackendSession();
      if (!canProceed) {
        setAuthRequired(true);
        return;
      }

      await internOpportunitiesService.unsaveOpportunity(id);
      setItems(prev => {
        const next = prev.filter(item => item.id !== id);
        setSavedJobs(next.length);
        return next;
      });
      addToast('Job removed from your saved list.', 'success');
      refreshCounts().catch(() => {});
    } catch {
      addToast('Could not update saved jobs.', 'error');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        {[1, 2, 3].map(item => <InternSkeletonOpportunityCard key={item} />)}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <InternScreenHeader
        title="Saved Jobs"
        subtitle={items.length > 0 ? `${items.length} bookmarked opportunities` : 'Keep your shortlist organized'}
      />
      <FlatList
        data={items}
        keyExtractor={item => item.id}
        contentContainerStyle={[styles.contentContainer, items.length === 0 && styles.emptyContainer]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={INTERN_SEMANTIC.primary} />
        }
        ListEmptyComponent={
          <InternEmptyState
            icon="bookmark-outline"
            title={authRequired ? 'Sign in required' : 'No saved jobs'}
            description={authRequired
              ? 'Please sign in to your internship candidate account to view saved jobs.'
              : 'Bookmark opportunities you are interested in and they will appear here'}
            action={{ label: 'Explore Internships', onPress: () => navigation.navigate('InternTabs', { screen: 'InternExplore' }) }}
          />
        }
        ListHeaderComponent={items.length > 0 ? (
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Your shortlist is ready</Text>
            <Text style={styles.summaryText}>Open any saved role to review details or remove it when you're done.</Text>
          </View>
        ) : null}
        renderItem={({ item }) => (
          <InternOpportunityCard
            item={{ ...item, isSaved: true }}
            onPress={() => navigation.navigate('InternOpportunityDetail', { opportunityId: item.id })}
            onSave={() => unsave(item.id)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  loadingWrap: {
    flex: 1,
    backgroundColor: INTERN_SEMANTIC.background,
    padding: INTERN_SPACING.base,
  },
  contentContainer: {
    padding: INTERN_SPACING.base,
    paddingBottom: INTERN_SPACING['3xl'],
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  summaryCard: {
    marginBottom: INTERN_SPACING.md,
  },
  summaryTitle: {
    fontSize: INTERN_FONT_SIZE.lg,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.textPrimary,
  },
  summaryText: {
    marginTop: 4,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textSecondary,
    lineHeight: INTERN_FONT_SIZE.sm * 1.5,
  },
});
