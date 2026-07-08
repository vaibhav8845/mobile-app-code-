import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { internAssessmentsService } from '../../services/api/assessments.service';
import { InternPageLoader, InternScreenHeader } from '../../components/layout';
import { InternBadge, InternButton } from '../../components/ui';
import {
  INTERN_COLORS,
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_RADIUS,
  INTERN_SEMANTIC,
  INTERN_SHADOW,
  INTERN_SPACING,
} from '../../constants/ui.constants';
import type { InternAppScreenProps } from '../../navigation/types';
import { internUserService } from '../../services/api/user.service';
import { useInternUIStore } from '../../store/ui.store';
import { useFocusEffect } from '@react-navigation/native';

type Props = InternAppScreenProps<'InternAssessmentDetail'>;

export default function AssessmentDetailScreen({ navigation, route }: Props) {
  const { assessmentId } = route.params;
  const addToast = useInternUIStore(state => state.addToast);
  const [assessment, setAssessment] = useState<any>(null);
  const [learningItems, setLearningItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [details, recommendations] = await Promise.all([
        internAssessmentsService.getAssessmentDetails(assessmentId),
        internUserService.getRecommendations(),
      ]);
      setAssessment(details);
      setLearningItems(Array.isArray(recommendations.learning) ? recommendations.learning : []);
    } catch {
      setAssessment(null);
    } finally {
      setLoading(false);
    }
  }, [assessmentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const questions = Array.isArray(assessment?.questions) ? assessment.questions : [];
  const matchedSkills = Array.isArray(assessment?.matchedSkills) ? assessment.matchedSkills : [];
  const relatedLearning = useMemo(() => {
    return learningItems.filter((course: any) => {
      const courseSkills = Array.isArray(course?.matchedSkills) ? course.matchedSkills : [];
      if (courseSkills.some((skill: string) => matchedSkills.includes(skill))) return true;
      const courseCategory = String(course?.category ?? '').toLowerCase();
      const assessmentCategory = String(assessment?.category ?? assessment?.type ?? '').toLowerCase();
      return Boolean(courseCategory) && Boolean(assessmentCategory) && courseCategory.includes(assessmentCategory);
    });
  }, [assessment?.category, assessment?.type, learningItems, matchedSkills]);

  if (loading) {
    return (
      <InternPageLoader
        title="Loading assessment"
        subtitle="Preparing assessment details and matched learning content."
      />
    );
  }

  if (!assessment) {
    return (
      <SafeAreaView style={styles.container}>
        <InternScreenHeader
          title="Assessment"
          subtitle="Details could not be loaded"
          leftAction={{ icon: 'chevron-back', label: 'Back', onPress: () => navigation.goBack() }}
        />
        <View style={styles.center}>
          <Text style={styles.emptyText}>Assessment details could not be loaded.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const openLesson = (course: any, lesson: any) => {
    if (!lesson?.videoUrl) {
      addToast('Video link is not available for this lesson yet.', 'warning');
      return;
    }

    navigation.navigate('InternLearningVideo', {
      courseId: String(course.id),
      courseTitle: String(course.title ?? 'Learning path'),
      provider: course.provider ? String(course.provider) : undefined,
      category: course.category ? String(course.category) : undefined,
      lessonTitle: String(lesson.title ?? 'Lesson'),
      videoUrl: String(lesson.videoUrl),
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <InternScreenHeader
        title="Assessment Detail"
        subtitle="Assessment info and separate learning flow"
        leftAction={{ icon: 'chevron-back', label: 'Back', onPress: () => navigation.goBack() }}
      />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={styles.title}>{assessment.title}</Text>
          <Text style={styles.subtitle}>
            {assessment.reason || assessment.description || 'This assessment is generated from your internship candidate profile.'}
          </Text>
          <View style={styles.badgeRow}>
            <InternBadge label={String(assessment.status ?? 'NOT_STARTED').replace(/_/g, ' ')} variant="info" />
            {assessment.difficulty ? (
              <InternBadge label={String(assessment.difficulty).replace(/_/g, ' ')} variant="warning" />
            ) : null}
          </View>
        </View>

        <View style={styles.card}>
          <InfoRow label="Type" value={String(assessment.category ?? assessment.type ?? 'Assessment').replace(/_/g, ' ')} />
          <InfoRow label="Duration" value={`${assessment.duration ?? 0} minutes`} />
          <InfoRow label="Questions" value={String(assessment.questionsCount ?? questions.length ?? 0)} />
          <InfoRow label="Difficulty" value={String(assessment.difficulty ?? 'Recommended')} />
        </View>

        {matchedSkills.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Matched Skills</Text>
            <View style={styles.skillWrap}>
              {matchedSkills.map((skill: string, index: number) => (
                <View key={`${skill}-${index}`} style={styles.skillChip}>
                  <Text style={styles.skillChipText}>{skill}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Question Preview</Text>
          {questions.map((question: any, index: number) => (
            <View key={question.id ?? index} style={[styles.questionRow, index > 0 && styles.questionDivider]}>
              <Text style={styles.questionTitle}>{index + 1}. {question.text}</Text>
              <Text style={styles.questionMeta}>{question.marks} marks</Text>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Learning</Text>
          {relatedLearning.length > 0 ? (
            relatedLearning.map((course: any, courseIndex: number) => (
              <View key={course.id ?? courseIndex} style={courseIndex > 0 ? styles.courseDivider : undefined}>
                <Text style={styles.courseTitle}>{course.title}</Text>
                <Text style={styles.courseMeta}>
                  {[course.provider, course.level, course.duration].filter(Boolean).join(' | ')}
                </Text>
                {Array.isArray(course.lessons) ? course.lessons.slice(0, 5).map((lesson: any, lessonIndex: number) => (
                  <TouchableOpacity
                    key={`${course.id}-${lesson.title}-${lessonIndex}`}
                    style={styles.lessonRow}
                    activeOpacity={0.82}
                    onPress={() => openLesson(course, lesson)}>
                    <View style={styles.lessonCopy}>
                      <Text style={styles.lessonTitle}>{lesson.title}</Text>
                      <Text style={styles.lessonMeta}>{lesson.duration ?? 'Video lesson'}</Text>
                    </View>
                    <Text style={styles.lessonAction}>Play</Text>
                  </TouchableOpacity>
                )) : null}
              </View>
            ))
          ) : (
            <Text style={styles.feedback}>No separate learning course is available for this assessment yet.</Text>
          )}
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <InternButton
          title="Start Assessment"
          onPress={() => navigation.navigate('InternAssessmentSession', { assessmentId })}
          fullWidth
          size="lg"
        />
      </View>
    </SafeAreaView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  scroll: { flex: 1 },
  content: { padding: INTERN_SPACING.base, paddingBottom: INTERN_SPACING.base },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: INTERN_SEMANTIC.background },
  emptyText: { color: INTERN_SEMANTIC.textSecondary, fontSize: INTERN_FONT_SIZE.sm },
  hero: {
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.xl,
    padding: INTERN_SPACING.lg,
    marginBottom: INTERN_SPACING.md,
    ...INTERN_SHADOW.sm,
  },
  title: { fontSize: INTERN_FONT_SIZE.xl, fontWeight: INTERN_FONT_WEIGHT.extrabold, color: INTERN_SEMANTIC.textPrimary },
  subtitle: {
    marginTop: INTERN_SPACING.xs,
    marginBottom: INTERN_SPACING.md,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textSecondary,
    lineHeight: INTERN_FONT_SIZE.sm * 1.5,
  },
  badgeRow: { flexDirection: 'row', gap: INTERN_SPACING.sm, flexWrap: 'wrap' },
  card: {
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.lg,
    padding: INTERN_SPACING.base,
    marginBottom: INTERN_SPACING.md,
    ...INTERN_SHADOW.sm,
  },
  sectionTitle: {
    fontSize: INTERN_FONT_SIZE.base,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.textPrimary,
    marginBottom: INTERN_SPACING.sm,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: INTERN_SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: INTERN_SEMANTIC.divider,
  },
  infoLabel: { flex: 1, paddingRight: INTERN_SPACING.sm, fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary },
  infoValue: { flex: 1, textAlign: 'right', fontSize: INTERN_FONT_SIZE.sm, fontWeight: INTERN_FONT_WEIGHT.semibold, color: INTERN_SEMANTIC.textPrimary },
  skillWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: INTERN_SPACING.sm },
  skillChip: {
    paddingHorizontal: INTERN_SPACING.md,
    paddingVertical: INTERN_SPACING.xs,
    borderRadius: INTERN_RADIUS.full,
    backgroundColor: INTERN_COLORS.navy[50],
  },
  skillChipText: {
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.primary,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
  },
  questionRow: { paddingVertical: INTERN_SPACING.sm },
  questionDivider: { borderTopWidth: 1, borderTopColor: INTERN_SEMANTIC.divider },
  questionTitle: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textPrimary, lineHeight: INTERN_FONT_SIZE.sm * 1.5 },
  questionMeta: { marginTop: 4, fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.textTertiary },
  courseDivider: {
    marginTop: INTERN_SPACING.base,
    paddingTop: INTERN_SPACING.base,
    borderTopWidth: 1,
    borderTopColor: INTERN_SEMANTIC.divider,
  },
  courseTitle: {
    fontSize: INTERN_FONT_SIZE.sm,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.textPrimary,
  },
  courseMeta: {
    marginTop: 4,
    marginBottom: INTERN_SPACING.sm,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textTertiary,
  },
  lessonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: INTERN_SPACING.base,
    paddingVertical: INTERN_SPACING.sm,
  },
  lessonCopy: { flex: 1 },
  lessonTitle: {
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textPrimary,
    fontWeight: INTERN_FONT_WEIGHT.medium,
  },
  lessonMeta: {
    marginTop: 2,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textTertiary,
  },
  lessonAction: {
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.primary,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
  },
  feedback: {
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textSecondary,
    lineHeight: INTERN_FONT_SIZE.sm * 1.6,
  },
  footer: {
    padding: INTERN_SPACING.base,
    paddingTop: INTERN_SPACING.sm,
    backgroundColor: INTERN_SEMANTIC.surface,
    borderTopWidth: 1,
    borderTopColor: INTERN_SEMANTIC.border,
  },
});
