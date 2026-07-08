import React, { useEffect, useMemo, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { InternPageLoader, InternScreenHeader } from '../../components/layout';
import { InternButton } from '../../components/ui';
import { internAssessmentsService } from '../../services/api/assessments.service';
import { useInternUIStore } from '../../store/ui.store';
import {
  INTERN_COLORS,
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_RADIUS,
  INTERN_SEMANTIC,
  INTERN_SHADOW,
  INTERN_SPACING,
} from '../../constants/ui.constants';
import type { AssessmentAnswer } from '../../types/assessment.types';
import type { InternAppScreenProps } from '../../navigation/types';

type Props = InternAppScreenProps<'InternAssessmentSession'>;

export default function AssessmentSessionScreen({ navigation, route }: Props) {
  const { assessmentId } = route.params;
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const addToast = useInternUIStore(state => state.addToast);
  const [assessment, setAssessment] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ score: number; percentile: number; feedback?: string } | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        await internAssessmentsService.startAssessment(assessmentId);
        const details = await internAssessmentsService.getAssessmentDetails(assessmentId);
        setAssessment(details);
      } catch (error: any) {
        addToast(error?.message ?? 'Could not start assessment.', 'error');
        setAssessment(null);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [addToast, assessmentId]);

  const questions = useMemo(() => (
    Array.isArray(assessment?.questions) ? assessment.questions : []
  ), [assessment?.questions]);
  const currentQuestion = questions[currentIndex];
  const isCompact = width < 380;

  const handleSelect = (questionId: string, optionId: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: optionId }));
  };

  const handleSubmit = async () => {
    const mappedAnswers: AssessmentAnswer[] = questions.map((question: any) => ({
      questionId: question.id,
      selectedOption: answers[question.id],
    }));

    if (mappedAnswers.some(answer => !answer.selectedOption)) {
      addToast('Please answer all questions before submitting.', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const response = await internAssessmentsService.submitAssessment(assessmentId, mappedAnswers);
      setResult(response);
    } catch (error: any) {
      addToast(error?.message ?? 'Could not submit assessment.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <InternPageLoader
        title="Starting assessment"
        subtitle="Preparing your questions and assessment workspace."
      />
    );
  }

  if (!assessment || questions.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <InternScreenHeader
          title="Assessment"
          subtitle="Questions could not be prepared"
          leftAction={{ icon: 'chevron-back', label: 'Back', onPress: () => navigation.goBack() }}
        />
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyText}>No questions are available for this assessment right now.</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (result) {
    const totalMarks = Number(assessment.totalMarks ?? 0);
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <InternScreenHeader
          title="Assessment Result"
          subtitle="Your latest attempt summary"
          leftAction={{ icon: 'chevron-back', label: 'Back', onPress: () => navigation.goBack() }}
        />
        <View style={styles.resultWrap}>
          <View style={styles.resultCard}>
            <Text style={styles.resultTitle}>{assessment.title}</Text>
            <Text style={styles.resultScore}>{result.score}/{totalMarks}</Text>
            <Text style={styles.resultPercentile}>{result.percentile}% score</Text>
            {result.feedback ? <Text style={styles.resultFeedback}>{result.feedback}</Text> : null}
          </View>
          <InternButton
            title="Back to Assessment Hub"
            onPress={() => navigation.goBack()}
            fullWidth
            size="lg"
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <InternScreenHeader
        title={assessment.title}
        subtitle={`Question ${currentIndex + 1} of ${questions.length}`}
        leftAction={{ icon: 'chevron-back', label: 'Back', onPress: () => navigation.goBack() }}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.progressRow}>
          {questions.map((question: any, index: number) => (
            <View
              key={question.id ?? index}
              style={[
                styles.progressDot,
                index === currentIndex && styles.progressDotActive,
                answers[question.id] && styles.progressDotDone,
              ]}
            />
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.questionCount}>Question {currentIndex + 1}</Text>
          <Text style={styles.questionTitle}>{currentQuestion.text}</Text>
          <View style={styles.optionsWrap}>
            {(currentQuestion.options ?? []).map((option: any) => {
              const selected = answers[currentQuestion.id] === option.id;
              return (
                <TouchableOpacity
                  key={option.id}
                  style={[styles.optionCard, isCompact && styles.optionCardCompact, selected && styles.optionCardSelected]}
                  activeOpacity={0.85}
                  onPress={() => handleSelect(currentQuestion.id, option.id)}>
                  <View style={[styles.optionRadio, selected && styles.optionRadioSelected]} />
                  <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{option.text}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, INTERN_SPACING.base) }, isCompact && styles.footerCompact]}>
        <View style={[styles.footerButtonWrap, isCompact && styles.footerButtonWrapCompact]}>
          <InternButton
            title="Previous"
            onPress={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
            disabled={currentIndex === 0}
            variant="secondary"
            size="md"
            fullWidth
          />
        </View>
        {currentIndex === questions.length - 1 ? (
          <View style={[styles.footerButtonWrap, isCompact && styles.footerButtonWrapCompact]}>
            <InternButton
              title="Submit"
              onPress={handleSubmit}
              isLoading={submitting}
              size="md"
              fullWidth
            />
          </View>
        ) : (
          <View style={[styles.footerButtonWrap, isCompact && styles.footerButtonWrapCompact]}>
            <InternButton
              title="Next"
              onPress={() => setCurrentIndex(prev => Math.min(questions.length - 1, prev + 1))}
              size="md"
              fullWidth
            />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  content: { padding: INTERN_SPACING.base, paddingBottom: INTERN_SPACING.base },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: INTERN_SPACING.xl },
  emptyText: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary, textAlign: 'center' },
  progressRow: { flexDirection: 'row', gap: INTERN_SPACING.xs, marginBottom: INTERN_SPACING.base },
  progressDot: {
    flex: 1,
    height: 8,
    borderRadius: INTERN_RADIUS.full,
    backgroundColor: INTERN_SEMANTIC.border,
  },
  progressDotActive: { backgroundColor: INTERN_COLORS.warning[500] },
  progressDotDone: { backgroundColor: INTERN_SEMANTIC.primary },
  card: {
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.xl,
    padding: INTERN_SPACING.lg,
    ...INTERN_SHADOW.sm,
  },
  questionCount: {
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textTertiary,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
    textTransform: 'uppercase',
  },
  questionTitle: {
    marginTop: INTERN_SPACING.sm,
    fontSize: INTERN_FONT_SIZE.lg,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.textPrimary,
    lineHeight: INTERN_FONT_SIZE.lg * 1.45,
  },
  optionsWrap: { marginTop: INTERN_SPACING.lg, gap: INTERN_SPACING.sm },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: INTERN_SPACING.sm,
    borderRadius: INTERN_RADIUS.lg,
    borderWidth: 1.5,
    borderColor: INTERN_SEMANTIC.border,
    padding: INTERN_SPACING.base,
    backgroundColor: INTERN_SEMANTIC.background,
  },
  optionCardCompact: {
    paddingVertical: INTERN_SPACING.sm,
  },
  optionCardSelected: {
    borderColor: INTERN_SEMANTIC.primary,
    backgroundColor: INTERN_COLORS.navy[50],
  },
  optionRadio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: INTERN_SEMANTIC.border,
    marginTop: 2,
    flexShrink: 0,
  },
  optionRadioSelected: {
    borderColor: INTERN_SEMANTIC.primary,
    backgroundColor: INTERN_SEMANTIC.primary,
  },
  optionText: {
    flex: 1,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textPrimary,
    lineHeight: INTERN_FONT_SIZE.sm * 1.5,
  },
  optionTextSelected: {
    fontWeight: INTERN_FONT_WEIGHT.semibold,
  },
  footer: {
    flexDirection: 'row',
    gap: INTERN_SPACING.sm,
    padding: INTERN_SPACING.base,
    borderTopWidth: 1,
    borderTopColor: INTERN_SEMANTIC.border,
    backgroundColor: INTERN_SEMANTIC.surface,
  },
  footerCompact: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  footerButtonWrap: { flex: 1, minWidth: 0 },
  footerButtonWrapCompact: { flex: 0, width: '100%' },
  resultWrap: {
    flex: 1,
    padding: INTERN_SPACING.base,
    justifyContent: 'center',
  },
  resultCard: {
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.xl,
    padding: INTERN_SPACING.xl,
    alignItems: 'center',
    marginBottom: INTERN_SPACING.base,
    ...INTERN_SHADOW.sm,
  },
  resultTitle: {
    fontSize: INTERN_FONT_SIZE.base,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.textPrimary,
    textAlign: 'center',
  },
  resultScore: {
    marginTop: INTERN_SPACING.base,
    fontSize: 36,
    fontWeight: INTERN_FONT_WEIGHT.extrabold,
    color: INTERN_SEMANTIC.primary,
  },
  resultPercentile: {
    marginTop: 6,
    fontSize: INTERN_FONT_SIZE.base,
    color: INTERN_SEMANTIC.textSecondary,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
  },
  resultFeedback: {
    marginTop: INTERN_SPACING.base,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textSecondary,
    textAlign: 'center',
    lineHeight: INTERN_FONT_SIZE.sm * 1.6,
  },
});
