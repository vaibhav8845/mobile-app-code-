import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { internApplicationsService } from '../../services/api/applications.service';
import { useInternUIStore } from '../../store/ui.store';
import { InternPageLoader, InternScreenHeader } from '../../components/layout';
import { InternAvatar, InternBadge, InternButton } from '../../components/ui';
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
import type { InternAppScreenProps } from '../../navigation/types';

type Props = InternAppScreenProps<'InternApplicationDetail'>;

const STAGES = [
  { key: ApplicationStatus.APPLIED, label: 'Applied', icon: 'paper-plane-outline' },
  { key: ApplicationStatus.UNDER_REVIEW, label: 'Reviewing', icon: 'eye-outline' },
  { key: ApplicationStatus.SHORTLISTED, label: 'Shortlisted', icon: 'star-outline' },
  { key: ApplicationStatus.ASSESSMENT_PENDING, label: 'Assessment', icon: 'clipboard-outline' },
  { key: ApplicationStatus.INTERVIEW_SCHEDULED, label: 'Interview', icon: 'videocam-outline' },
  { key: ApplicationStatus.INTERVIEW_COMPLETED, label: 'Interview Completed', icon: 'checkmark-done-outline' },
  { key: ApplicationStatus.OFFER_PENDING, label: 'Review Offer', icon: 'document-text-outline' },
  { key: ApplicationStatus.OFFER_EXTENDED, label: 'Offer', icon: 'checkmark-circle-outline' },
  { key: ApplicationStatus.OFFER_ACCEPTED, label: 'Accepted', icon: 'thumbs-up-outline' },
  { key: ApplicationStatus.OFFER_DECLINED, label: 'Declined', icon: 'thumbs-down-outline' },
  { key: ApplicationStatus.ON_HOLD, label: 'On hold', icon: 'pause-circle-outline' },
  { key: ApplicationStatus.HIRED, label: 'Hired', icon: 'briefcase-outline' },
];

const STATUS_VARIANT: Record<string, any> = {
  [ApplicationStatus.APPLIED]: 'info',
  [ApplicationStatus.UNDER_REVIEW]: 'warning',
  [ApplicationStatus.SHORTLISTED]: 'navy',
  [ApplicationStatus.ASSESSMENT_PENDING]: 'warning',
  [ApplicationStatus.INTERVIEW_SCHEDULED]: 'purple',
  [ApplicationStatus.INTERVIEW_COMPLETED]: 'purple',
  [ApplicationStatus.OFFER_PENDING]: 'warning',
  [ApplicationStatus.OFFER_EXTENDED]: 'success',
  [ApplicationStatus.OFFER_ACCEPTED]: 'success',
  [ApplicationStatus.OFFER_DECLINED]: 'error',
  [ApplicationStatus.ON_HOLD]: 'warning',
  [ApplicationStatus.HIRED]: 'success',
  [ApplicationStatus.REJECTED]: 'error',
  [ApplicationStatus.WITHDRAWN]: 'default',
};

export default function ApplicationDetailScreen({ navigation, route }: Props) {
  const { applicationId } = route.params;
  const { width } = useWindowDimensions();
  const addToast = useInternUIStore(state => state.addToast);
  const [application, setApplication] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [withdrawing, setWithdrawing] = useState(false);

  useEffect(() => {
    internApplicationsService.getApplicationDetails(applicationId)
      .then(res => setApplication((res as any)?.data ?? res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [applicationId]);

  const handleWithdraw = async () => {
    setWithdrawing(true);
    try {
      await internApplicationsService.withdrawApplication(applicationId);
      setApplication((prev: any) => ({ ...prev, status: 'WITHDRAWN' }));
      addToast('Application withdrawn successfully.', 'success');
    } catch {
      addToast('Could not withdraw application.', 'error');
    } finally {
      setWithdrawing(false);
    }
  };

  if (loading) {
    return (
      <InternPageLoader
        title="Loading application"
        subtitle="Checking your application progress and current status."
      />
    );
  }

  if (!application) {
    return (
      <View style={styles.center}>
        <Text style={styles.bodyText}>Application not found</Text>
        <InternButton title="Go back" onPress={() => navigation.goBack()} variant="secondary" size="md" style={styles.backButton} />
      </View>
    );
  }

  const currentStageIdx = STAGES.findIndex(stage => stage.key === application.status);
  const isCompact = width < 390;
  const latestInterview = Array.isArray(application.interviews) && application.interviews.length > 0
    ? application.interviews[0]
    : null;
  const latestOffer = Array.isArray(application.offerLetters) && application.offerLetters.length > 0
    ? application.offerLetters[0]
    : null;
  const canWithdraw = ![
    ApplicationStatus.WITHDRAWN,
    ApplicationStatus.OFFER_EXTENDED,
    ApplicationStatus.OFFER_ACCEPTED,
    ApplicationStatus.OFFER_DECLINED,
    ApplicationStatus.HIRED,
    ApplicationStatus.REJECTED,
    ApplicationStatus.INTERVIEW_COMPLETED,
    ApplicationStatus.ON_HOLD,
  ].includes(application.status);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <InternScreenHeader
        title="Application Details"
        subtitle="Track your progress and next steps"
        leftAction={{ icon: 'chevron-back', label: 'Back', onPress: () => navigation.goBack() }}
      />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.headerCard}>
          <View style={[styles.headerRow, isCompact && styles.headerRowCompact]}>
            <InternAvatar
              uri={application.opportunity?.company?.logoUrl}
              name={application.opportunity?.company?.name ?? '?'}
              size="lg"
            />
            <View style={styles.headerText}>
              <Text style={styles.jobTitle} numberOfLines={2}>{application.opportunity?.title}</Text>
              <Text style={styles.company}>{application.opportunity?.company?.name}</Text>
            </View>
            <InternBadge label={application.status ?? 'APPLIED'} variant={STATUS_VARIANT[application.status] ?? 'info'} />
          </View>
          <View style={styles.metaRow}>
            {application.opportunity?.locations?.[0] && (
              <View style={styles.metaItem}>
                <Ionicons name="location-outline" size={13} color={INTERN_SEMANTIC.textTertiary} />
                <Text style={styles.metaText}>{application.opportunity.locations[0]}</Text>
              </View>
            )}
            {application.createdAt && (
              <View style={styles.metaItem}>
                <Ionicons name="calendar-outline" size={13} color={INTERN_SEMANTIC.textTertiary} />
                <Text style={styles.metaText}>
                  Applied {new Date(application.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Application Progress</Text>
          <View>
            {STAGES.map((stage, index) => {
              const isDone = index <= currentStageIdx;
              const isCurrent = index === currentStageIdx;
              const isStopped =
                application.status === ApplicationStatus.REJECTED ||
                application.status === ApplicationStatus.WITHDRAWN;
              const actualDone = isDone && !isStopped;

              return (
                <View key={stage.key} style={styles.timelineRow}>
                  {index > 0 && (
                    <View style={[styles.connector, { backgroundColor: index <= currentStageIdx && !isStopped ? INTERN_SEMANTIC.primary : INTERN_SEMANTIC.border }]} />
                  )}
                  <View style={styles.nodeWrap}>
                    <View style={[styles.node, actualDone && styles.nodeDone, isCurrent && !isStopped && styles.nodeCurrent]}>
                      {actualDone ? (
                        <Ionicons name="checkmark" size={14} color="#fff" />
                      ) : (
                        <Ionicons name={stage.icon} size={14} color={isCurrent ? INTERN_SEMANTIC.primary : INTERN_SEMANTIC.textTertiary} />
                      )}
                    </View>
                    <Text style={[styles.nodeLabel, actualDone && styles.nodeLabelDone]}>{stage.label}</Text>
                  </View>
                </View>
              );
            })}
            {(application.status === ApplicationStatus.REJECTED || application.status === ApplicationStatus.WITHDRAWN) && (
              <View style={[styles.rejectedBanner, application.status === ApplicationStatus.WITHDRAWN && styles.withdrawnBanner]}>
                <Ionicons
                  name={application.status === ApplicationStatus.WITHDRAWN ? 'remove-circle-outline' : 'close-circle-outline'}
                  size={18}
                  color={application.status === ApplicationStatus.WITHDRAWN ? INTERN_SEMANTIC.textTertiary : INTERN_SEMANTIC.error}
                />
                <Text style={[styles.rejectedText, application.status === ApplicationStatus.WITHDRAWN && styles.withdrawnText]}>
                  {application.status === ApplicationStatus.WITHDRAWN ? 'You withdrew this application' : 'Application was not moved forward'}
                </Text>
              </View>
            )}
          </View>
        </View>

        {application.coverLetter && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Cover Letter</Text>
            <View style={styles.coverLetterBox}>
              <Text style={styles.bodyText}>{application.coverLetter}</Text>
            </View>
          </View>
        )}

        {latestInterview ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Interview</Text>
            <Text style={styles.bodyText}>
              Your latest interview is available with schedule and response actions.
            </Text>
            <InternButton
              title="Open Interview Detail"
              onPress={() => navigation.navigate('InternInterviewDetail', { interviewId: latestInterview.id, interview: latestInterview })}
              variant="secondary"
              size="md"
              style={styles.interviewButton}
            />
          </View>
        ) : null}

        {latestOffer ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Offer Letter</Text>
            <Text style={styles.bodyText}>
              Your latest offer status is {latestOffer.status ?? 'SENT'}.
            </Text>
            {latestOffer.validUntil ? (
              <Text style={styles.offerMeta}>
                Valid until {new Date(latestOffer.validUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </Text>
            ) : null}
            {latestOffer.candidateToken ? (
              <InternButton
                title="Open Offer Letter"
                onPress={() => navigation.navigate('InternOfferDetail', { offerToken: latestOffer.candidateToken, applicationId })}
                variant="secondary"
                size="md"
                style={styles.interviewButton}
              />
            ) : null}
            {latestOffer.onboarding?.id && ['ACCEPTED', 'ONBOARDING'].includes(String(latestOffer.status ?? '').toUpperCase()) ? (
              <InternButton
                title="Open Onboarding"
                onPress={() => navigation.navigate('InternOnboardingDetail', { onboardingId: latestOffer.onboarding.id })}
                variant="outline"
                size="md"
                style={styles.offerButton}
              />
            ) : null}
          </View>
        ) : null}

        {canWithdraw && (
          <View style={styles.actionWrap}>
            <View style={[styles.withdrawCard, isCompact && styles.withdrawCardCompact]}>
              <View style={styles.withdrawCopy}>
                <Text style={styles.withdrawTitle}>Need to stop this application?</Text>
                <Text style={styles.withdrawHint}>You can withdraw now if this role is no longer the right fit.</Text>
              </View>
              <InternButton
                title="Withdraw Application"
                onPress={handleWithdraw}
                isLoading={withdrawing}
                variant="outline"
                size="md"
                fullWidth={isCompact}
                style={[styles.withdrawButton, isCompact && styles.withdrawButtonCompact]}
              />
            </View>
          </View>
        )}
        {!canWithdraw && application.status === ApplicationStatus.WITHDRAWN ? (
          <View style={styles.actionWrap}>
            <View style={styles.withdrawnState}>
              <Ionicons name="remove-circle-outline" size={18} color={INTERN_SEMANTIC.textTertiary} />
              <Text style={styles.withdrawnStateText}>This application has already been withdrawn.</Text>
            </View>
          </View>
        ) : null}
        <View style={styles.bottomSpace} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  scrollContent: { paddingBottom: INTERN_SPACING['2xl'] },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: INTERN_SEMANTIC.background },
  backButton: { marginTop: INTERN_SPACING.lg },
  headerCard: {
    backgroundColor: INTERN_SEMANTIC.surface,
    padding: INTERN_SPACING.base,
    marginHorizontal: INTERN_SPACING.base,
    marginTop: INTERN_SPACING.base,
    borderRadius: INTERN_RADIUS.lg,
    marginBottom: INTERN_SPACING.md,
    ...INTERN_SHADOW.sm,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: INTERN_SPACING.md, marginBottom: INTERN_SPACING.md },
  headerRowCompact: { flexWrap: 'wrap', alignItems: 'flex-start' },
  headerText: { flex: 1 },
  jobTitle: { fontSize: INTERN_FONT_SIZE.base, fontWeight: INTERN_FONT_WEIGHT.bold, color: INTERN_SEMANTIC.textPrimary },
  company: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary, marginTop: 2 },
  metaRow: { flexDirection: 'row', gap: INTERN_SPACING.lg, flexWrap: 'wrap' },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.textTertiary },
  section: {
    backgroundColor: INTERN_SEMANTIC.surface,
    marginHorizontal: INTERN_SPACING.base,
    marginBottom: INTERN_SPACING.md,
    borderRadius: INTERN_RADIUS.lg,
    padding: INTERN_SPACING.base,
    ...INTERN_SHADOW.sm,
  },
  sectionTitle: { fontSize: INTERN_FONT_SIZE.base, fontWeight: INTERN_FONT_WEIGHT.bold, color: INTERN_SEMANTIC.textPrimary, marginBottom: INTERN_SPACING.base },
  timelineRow: { position: 'relative' },
  connector: { position: 'absolute', left: 14, top: -16, width: 2, height: 32, zIndex: 0 },
  nodeWrap: { flexDirection: 'row', alignItems: 'center', gap: INTERN_SPACING.md, paddingVertical: INTERN_SPACING.sm, zIndex: 1 },
  node: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: INTERN_SEMANTIC.divider,
    borderWidth: 2,
    borderColor: INTERN_SEMANTIC.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeDone: { backgroundColor: INTERN_SEMANTIC.primary, borderColor: INTERN_SEMANTIC.primary },
  nodeCurrent: { borderColor: INTERN_SEMANTIC.primary, backgroundColor: INTERN_COLORS.navy[50] },
  nodeLabel: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary },
  nodeLabelDone: { color: INTERN_SEMANTIC.primary, fontWeight: INTERN_FONT_WEIGHT.semibold },
  rejectedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: INTERN_SPACING.sm,
    backgroundColor: INTERN_COLORS.crimson[50],
    borderRadius: INTERN_RADIUS.md,
    padding: INTERN_SPACING.md,
    marginTop: INTERN_SPACING.sm,
  },
  withdrawnBanner: { backgroundColor: INTERN_COLORS.neutral[100] },
  rejectedText: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.error, fontWeight: INTERN_FONT_WEIGHT.medium },
  withdrawnText: { color: INTERN_SEMANTIC.textTertiary },
  coverLetterBox: {
    backgroundColor: INTERN_SEMANTIC.background,
    borderRadius: INTERN_RADIUS.md,
    padding: INTERN_SPACING.md,
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
  },
  bodyText: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary, lineHeight: INTERN_FONT_SIZE.sm * 1.7 },
  actionWrap: { paddingHorizontal: INTERN_SPACING.base, marginBottom: INTERN_SPACING['3xl'] },
  withdrawCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: INTERN_SPACING.base,
    backgroundColor: INTERN_COLORS.crimson[50],
    borderRadius: INTERN_RADIUS.xl,
    padding: INTERN_SPACING.base,
    borderWidth: 1,
    borderColor: INTERN_COLORS.crimson[200],
  },
  withdrawCardCompact: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  withdrawCopy: {
    flex: 1,
  },
  withdrawTitle: {
    fontSize: INTERN_FONT_SIZE.sm,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.textPrimary,
  },
  withdrawHint: {
    marginTop: 4,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textSecondary,
    lineHeight: INTERN_FONT_SIZE.xs * 1.6,
  },
  withdrawButton: {
    minWidth: 190,
  },
  withdrawButtonCompact: {
    minWidth: 0,
  },
  interviewButton: {
    marginTop: INTERN_SPACING.md,
  },
  offerMeta: {
    marginTop: INTERN_SPACING.xs,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textTertiary,
  },
  offerButton: {
    marginTop: INTERN_SPACING.sm,
  },
  withdrawnState: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: INTERN_SPACING.sm,
    backgroundColor: INTERN_COLORS.neutral[100],
    borderRadius: INTERN_RADIUS.lg,
    padding: INTERN_SPACING.base,
  },
  withdrawnStateText: {
    flex: 1,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textTertiary,
  },
  bottomSpace: { height: INTERN_SPACING['2xl'] },
});
