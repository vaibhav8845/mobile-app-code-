import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { internAssessmentsService } from '../../services/api/assessments.service';
import { internUserService } from '../../services/api/user.service';
import { InternBadge, InternButton, InternEmptyState, InternSkeletonOpportunityCard } from '../../components/ui';
import { InternScreenHeader } from '../../components/layout';
import {
  INTERN_COLORS,
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_RADIUS,
  INTERN_SEMANTIC,
  INTERN_SHADOW,
  INTERN_SPACING,
} from '../../constants/ui.constants';
import { AssessmentStatus, type Assessment } from '../../types/assessment.types';
import type { InternAppScreenProps } from '../../navigation/types';
import { useFocusEffect } from '@react-navigation/native';

type Props = InternAppScreenProps<'InternAssessments'>;

const STATUS_VARIANT: Record<string, 'default' | 'warning' | 'success' | 'info'> = {
  [AssessmentStatus.NOT_STARTED]: 'default',
  [AssessmentStatus.IN_PROGRESS]: 'warning',
  [AssessmentStatus.SUBMITTED]: 'info',
  [AssessmentStatus.GRADED]: 'success',
};

export default function AssessmentsScreen({ navigation }: Props) {
  const [activeTab, setActiveTab] = useState<'assessments' | 'learning'>('assessments');
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [learning, setLearning] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const [assessmentResponse, recommendations] = await Promise.all([
        internAssessmentsService.getAssessments(1, 50),
        internUserService.getRecommendations(),
      ]);
      setAssessments(assessmentResponse.data ?? []);
      setLearning(Array.isArray(recommendations.learning) ? recommendations.learning : []);
    } catch {
      setAssessments([]);
      setLearning([]);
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
      fetchAll();
    }, [fetchAll]),
  );

  const listData = useMemo(() => (
    activeTab === 'assessments' ? assessments : learning
  ), [activeTab, assessments, learning]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <InternScreenHeader
        title="Assessment Hub"
        subtitle="Practice assessments and separate learning courses for candidate prep"
      >
        <View style={styles.tabRow}>
          <TabChip
            label="Assessments"
            active={activeTab === 'assessments'}
            onPress={() => setActiveTab('assessments')}
          />
          <TabChip
            label="Learning"
            active={activeTab === 'learning'}
            onPress={() => setActiveTab('learning')}
          />
        </View>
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
          data={listData}
          keyExtractor={(item: any) => String(item.id)}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchAll();
              }}
              tintColor={INTERN_SEMANTIC.primary}
            />
          }
          ListEmptyComponent={(
            <InternEmptyState
              icon={activeTab === 'assessments' ? 'document-text-outline' : 'play-circle-outline'}
              title={activeTab === 'assessments' ? 'No assessments yet' : 'No learning courses yet'}
              description={
                activeTab === 'assessments'
                  ? 'Profile-based practice assessments will show up here.'
                  : 'Matched learning courses and video lessons will appear here.'
              }
            />
          )}
          renderItem={({ item }) => (
            activeTab === 'assessments' ? (
              <AssessmentCard
                item={item as Assessment}
                onDetails={() => navigation.navigate('InternAssessmentDetail', { assessmentId: String((item as any).id) })}
                onStart={() => navigation.navigate('InternAssessmentSession', { assessmentId: String((item as any).id) })}
              />
            ) : (
              <LearningCard
                item={item}
                onOpen={() => {
                  const firstLesson = Array.isArray((item as any)?.lessons)
                    ? (item as any).lessons.find((lesson: any) => lesson?.videoUrl)
                    : null;

                  if (!firstLesson) return;

                  navigation.navigate('InternLearningVideo', {
                    courseId: String((item as any).id),
                    courseTitle: String((item as any).title ?? 'Learning path'),
                    provider: (item as any).provider ? String((item as any).provider) : undefined,
                    category: (item as any).category ? String((item as any).category) : undefined,
                    lessonTitle: String(firstLesson.title ?? 'Lesson'),
                    videoUrl: String(firstLesson.videoUrl),
                  });
                }}
              />
            )
          )}
        />
      )}
    </View>
  );
}

function TabChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity style={[styles.tabChip, active && styles.tabChipActive]} onPress={onPress} activeOpacity={0.8}>
      <Text style={[styles.tabChipLabel, active && styles.tabChipLabelActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

function AssessmentCard({
  item,
  onDetails,
  onStart,
}: {
  item: Assessment;
  onDetails: () => void;
  onStart: () => void;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.iconWrap}>
          <Ionicons name="clipboard-outline" size={18} color={INTERN_SEMANTIC.primary} />
        </View>
        <View style={styles.textWrap}>
          <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
          <Text style={styles.subtitle}>{(item.category ?? item.type).replace(/_/g, ' ')} assessment</Text>
        </View>
        <InternBadge
          label={item.status.replace(/_/g, ' ')}
          variant={STATUS_VARIANT[item.status] ?? 'default'}
        />
      </View>
      <View style={styles.metaRow}>
        <Meta icon="time-outline" label={`${item.duration} min`} />
        <Meta icon="help-circle-outline" label={`${item.questionsCount} questions`} />
        {item.difficulty ? <Meta icon="flash-outline" label={item.difficulty} /> : null}
      </View>
      {item.reason ? <Text style={styles.reasonText}>{item.reason}</Text> : null}
      <View style={styles.actionRow}>
        <InternButton title="View Details" onPress={onDetails} size="sm" variant="secondary" style={styles.actionButton} />
        <InternButton title="Start Assessment" onPress={onStart} size="sm" style={styles.actionButton} />
      </View>
    </View>
  );
}

function LearningCard({ item, onOpen }: { item: any; onOpen: () => void }) {
  const lessonCount = Array.isArray(item?.lessons) ? item.lessons.length : 0;
  const firstLesson = Array.isArray(item?.lessons) ? item.lessons[0] : null;

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.iconWrap}>
          <Ionicons name="play-circle-outline" size={18} color={INTERN_SEMANTIC.primary} />
        </View>
        <View style={styles.textWrap}>
          <Text style={styles.title} numberOfLines={2}>{item?.title ?? 'Learning course'}</Text>
          <Text style={styles.subtitle}>{[item?.provider, item?.level].filter(Boolean).join(' | ') || 'Course'}</Text>
        </View>
      </View>
      <View style={styles.metaRow}>
        <Meta icon="library-outline" label={`${lessonCount} lessons`} />
        {item?.duration ? <Meta icon="time-outline" label={String(item.duration)} /> : null}
        {item?.rating ? <Meta icon="star-outline" label={`${item.rating}`} /> : null}
      </View>
      {firstLesson?.title ? <Text style={styles.reasonText}>Starts with: {firstLesson.title}</Text> : null}
      <InternButton title="Open Course" onPress={onOpen} size="sm" />
    </View>
  );
}

function Meta({ icon, label }: { icon: string; label: string }) {
  return (
    <View style={styles.metaItem}>
      <Ionicons name={icon} size={13} color={INTERN_SEMANTIC.textTertiary} />
      <Text style={styles.metaText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  list: { padding: INTERN_SPACING.base, paddingBottom: INTERN_SPACING['3xl'] },
  tabRow: { flexDirection: 'row', gap: INTERN_SPACING.sm },
  tabChip: {
    paddingHorizontal: INTERN_SPACING.base,
    paddingVertical: INTERN_SPACING.xs,
    borderRadius: INTERN_RADIUS.full,
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
    backgroundColor: INTERN_SEMANTIC.background,
  },
  tabChipActive: {
    backgroundColor: INTERN_SEMANTIC.primary,
    borderColor: INTERN_SEMANTIC.primary,
  },
  tabChipLabel: {
    fontSize: INTERN_FONT_SIZE.sm,
    fontWeight: INTERN_FONT_WEIGHT.medium,
    color: INTERN_SEMANTIC.textSecondary,
  },
  tabChipLabelActive: {
    color: '#fff',
    fontWeight: INTERN_FONT_WEIGHT.semibold,
  },
  card: {
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.lg,
    padding: INTERN_SPACING.base,
    marginBottom: INTERN_SPACING.md,
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
    ...INTERN_SHADOW.sm,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: INTERN_SPACING.sm },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: INTERN_COLORS.navy[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: { flex: 1 },
  title: {
    fontSize: INTERN_FONT_SIZE.base,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
    color: INTERN_SEMANTIC.textPrimary,
  },
  subtitle: {
    marginTop: 2,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textSecondary,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: INTERN_SPACING.base,
    marginTop: INTERN_SPACING.md,
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.textTertiary },
  reasonText: {
    marginTop: INTERN_SPACING.md,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textSecondary,
    lineHeight: INTERN_FONT_SIZE.xs * 1.6,
  },
  actionRow: {
    flexDirection: 'row',
    gap: INTERN_SPACING.sm,
    marginTop: INTERN_SPACING.md,
  },
  actionButton: { flex: 1 },
});
