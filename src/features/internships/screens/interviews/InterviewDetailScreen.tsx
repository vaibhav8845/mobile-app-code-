import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Linking,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useFocusEffect } from '@react-navigation/native';
import { internInterviewsService } from '../../services/api/interviews.service';
import { useInternUIStore } from '../../store/ui.store';
import { InternPageLoader, InternScreenHeader } from '../../components/layout';
import { InternBadge, InternButton, InternInput } from '../../components/ui';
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

type Props = InternAppScreenProps<'InternInterviewDetail'>;

const responseSchema = z.object({
  note: z.string().trim().optional(),
  proposedScheduledAt: z.string().trim().optional(),
});

type ResponseForm = z.infer<typeof responseSchema>;
type ModalMode = 'actions' | 'decline' | 'reschedule';

const STATUS_VARIANT: Record<string, any> = {
  SCHEDULED: 'warning',
  CONFIRMED: 'success',
  IN_PROGRESS: 'navy',
  COMPLETED: 'success',
  CANCELLED: 'error',
  RESCHEDULED: 'purple',
};

function normalizeDateTimeInput(value: string) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';

  const normalized = raw.replace(' ', 'T');
  const hasTimeZone = /([+-]\d{2}:\d{2}|Z)$/i.test(normalized);
  const isoValue = hasTimeZone ? normalized : `${normalized}+05:30`;
  const parsed = new Date(isoValue);

  if (Number.isNaN(parsed.getTime())) {
    return '';
  }

  return isoValue;
}

function formatDateTimeLabel(value?: string | null, options?: Intl.DateTimeFormatOptions) {
  if (!value) return '-';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleString('en-IN', options);
}

export default function InterviewDetailScreen({ navigation, route }: Props) {
  const { interviewId, interview: routeInterview } = route.params;
  const addToast = useInternUIStore(state => state.addToast);
  const [interview, setInterview] = useState<any>(routeInterview ?? null);
  const [loading, setLoading] = useState(!routeInterview);
  const [submittingAction, setSubmittingAction] = useState<'ACCEPT' | 'DECLINE' | 'RESCHEDULE' | 'COMPLETE' | null>(null);
  const [responseModalVisible, setResponseModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState<ModalMode>('actions');
  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<ResponseForm>({
    resolver: zodResolver(responseSchema),
    defaultValues: {
      note: '',
      proposedScheduledAt: '',
    },
  });

  const fetchInterview = React.useCallback(async () => {
    const fresh = await internInterviewsService.getInterviewDetails(interviewId);
    setInterview(fresh);
    return fresh;
  }, [interviewId]);

  useEffect(() => {
    if (routeInterview) {
      setLoading(false);
      return;
    }

    fetchInterview()
      .catch((error: any) => {
        addToast(error?.message ?? 'Could not load interview details.', 'error');
      })
      .finally(() => setLoading(false));
  }, [addToast, fetchInterview, routeInterview]);

  useFocusEffect(
    React.useCallback(() => {
      fetchInterview().catch(() => {});
    }, [fetchInterview]),
  );

  const interviewDate = useMemo(() => {
    const source = interview?.scheduledAt ?? interview?.dateTime;
    const date = new Date(source ?? Date.now());
    return Number.isNaN(date.getTime()) ? null : date;
  }, [interview]);
  const proposedInterviewDate = useMemo(() => {
    const source = interview?.proposedScheduledAt;
    if (!source) return null;
    const date = new Date(source);
    return Number.isNaN(date.getTime()) ? null : date;
  }, [interview?.proposedScheduledAt]);

  const isUpcoming = interviewDate ? interviewDate.getTime() > Date.now() : false;
  const roundLabel = interview?.round ?? (interview?.roundNumber ? `Round ${interview.roundNumber}` : null);
  const responsePending = Boolean(
    interview?.isResponsePending ??
    (interview && isUpcoming && ['SCHEDULED', 'RESCHEDULED'].includes(String(interview?.status ?? '')))
  );
  const canRespond = Boolean(interview) && isUpcoming && responsePending;
  const canComplete = Boolean(interview) && ['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS', 'RESCHEDULED'].includes(String(interview?.status ?? ''));
  const watchProposedScheduledAt = watch('proposedScheduledAt');
  const scheduleSummary = interviewDate
    ? `${interviewDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} at ${interviewDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
    : 'Schedule shared by recruiter';

  const refreshInterview = async () => {
    const fresh = await fetchInterview();
    return fresh;
  };

  const closeModal = () => {
    setResponseModalVisible(false);
    setModalMode('actions');
    reset({ note: '', proposedScheduledAt: '' });
  };

  const handleAccept = async () => {
    setSubmittingAction('ACCEPT');
    try {
      await internInterviewsService.respondToInterview(interviewId, { action: 'ACCEPT' });
      await refreshInterview();
      closeModal();
      addToast('Interview accepted.', 'success');
    } catch (error: any) {
      addToast(error?.message ?? 'Could not update interview response.', 'error');
    } finally {
      setSubmittingAction(null);
    }
  };

  const handleDecline = handleSubmit(async values => {
    const note = String(values.note ?? '').trim();
    if (!note) {
      addToast('A decline reason is required.', 'warning');
      return;
    }

    setSubmittingAction('DECLINE');
    try {
      await internInterviewsService.respondToInterview(interviewId, { action: 'DECLINE', note });
      await refreshInterview();
      closeModal();
      addToast('Interview decline response submitted.', 'success');
    } catch (error: any) {
      addToast(error?.message ?? 'Could not update interview response.', 'error');
    } finally {
      setSubmittingAction(null);
    }
  });

  const handleReschedule = handleSubmit(async values => {
    const note = String(values.note ?? '').trim();
    const normalizedScheduledAt = normalizeDateTimeInput(String(values.proposedScheduledAt ?? ''));

    if (!note) {
      addToast('A reschedule note is required.', 'warning');
      return;
    }

    if (!normalizedScheduledAt) {
      addToast('Enter a valid date and time. Example: 2026-06-10 15:30', 'warning');
      return;
    }

    setSubmittingAction('RESCHEDULE');
    try {
      await internInterviewsService.respondToInterview(interviewId, {
        action: 'RESCHEDULE',
        note,
        proposedScheduledAt: normalizedScheduledAt,
      });
      await refreshInterview();
      closeModal();
      addToast('Reschedule request sent.', 'success');
    } catch (error: any) {
      addToast(error?.message ?? 'Could not send reschedule request.', 'error');
    } finally {
      setSubmittingAction(null);
    }
  });

  const handleComplete = async () => {
    setSubmittingAction('COMPLETE');
    try {
      await internInterviewsService.completeInterview(interviewId);
      await refreshInterview();
      addToast('Interview marked as completed.', 'success');
    } catch (error: any) {
      addToast(error?.message ?? 'Could not complete interview.', 'error');
    } finally {
      setSubmittingAction(null);
    }
  };

  if (loading) {
    return (
      <InternPageLoader
        title="Loading interview"
        subtitle="Fetching your schedule, meeting details, and next actions."
      />
    );
  }

  if (!interview) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyText}>Interview not found.</Text>
        <InternButton title="Go Back" onPress={() => navigation.goBack()} variant="secondary" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <InternScreenHeader
        title="Interview Detail"
        subtitle="Review schedule and respond to your invite"
        leftAction={{ icon: 'chevron-back', label: 'Back', onPress: () => navigation.goBack() }}
        rightAction={canRespond ? {
          icon: 'chatbubble-ellipses-outline',
          label: 'Respond',
          onPress: () => {
            setResponseModalVisible(true);
            setModalMode('actions');
          },
        } : undefined}
      />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <CompanyLogo
              logoUrl={interview?.opportunity?.company?.logoUrl}
              name={interview?.opportunity?.company?.name}
            />
            <View style={styles.headerCopy}>
              <Text style={styles.title}>{interview?.opportunity?.title ?? 'Interview'}</Text>
              <Text style={styles.company}>{interview?.opportunity?.company?.name ?? '-'}</Text>
            </View>
            <InternBadge label={String(interview?.status ?? 'SCHEDULED')} variant={STATUS_VARIANT[String(interview?.status ?? 'SCHEDULED')] ?? 'default'} />
          </View>

          <View style={styles.infoGrid}>
            <InfoRow icon="calendar-outline" label="Date" value={interviewDate ? interviewDate.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '-'} />
            <InfoRow icon="time-outline" label="Time" value={interviewDate ? interviewDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '-'} />
            <InfoRow icon="layers-outline" label="Round" value={roundLabel ?? '-'} />
            <InfoRow icon="business-outline" label="Type" value={String(interview?.type ?? '-').replace(/_/g, ' ')} />
            <InfoRow icon="location-outline" label="Mode" value={interview?.meetingLink ? 'Online' : interview?.locationDetails ?? 'Shared by recruiter'} />
            <InfoRow icon="hourglass-outline" label="Duration" value={interview?.estimatedDuration ? `${interview.estimatedDuration} mins` : '-'} />
            <InfoRow icon="globe-outline" label="Timezone" value={interview?.timezone ?? 'Asia/Kolkata'} />
          </View>

          {responsePending ? (
            <View style={styles.responseBanner}>
              <Ionicons name="notifications-outline" size={16} color={INTERN_SEMANTIC.primary} />
              <Text style={styles.responseBannerText}>Your interview is scheduled. Use the response modal below to accept, decline, or reschedule.</Text>
            </View>
          ) : null}

          {interview?.employerNote ? (
            <View style={styles.noteCard}>
              <Text style={styles.noteLabel}>Recruiter note</Text>
              <Text style={styles.noteText}>{interview.employerNote}</Text>
            </View>
          ) : null}

          {interview?.candidateResponseNote ? (
            <View style={styles.noteCard}>
              <Text style={styles.noteLabel}>Your last response</Text>
              <Text style={styles.noteText}>{interview.candidateResponseNote}</Text>
            </View>
          ) : null}

          {proposedInterviewDate ? (
            <View style={[styles.noteCard, styles.noteCardAccent]}>
              <Text style={styles.noteLabel}>Requested new slot</Text>
              <Text style={styles.noteText}>
                {formatDateTimeLabel(interview?.proposedScheduledAt, {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
            </View>
          ) : null}

          {interview?.meetingLink ? (
            <InternButton
              title="Join Meeting"
              onPress={() => Linking.openURL(interview.meetingLink)}
              variant="primary"
              size="lg"
              fullWidth
              style={styles.primaryCta}
            />
          ) : null}
        </View>

        {canComplete ? (
          <View style={[styles.card, styles.subtleCard]}>
            <Text style={styles.sectionTitle}>After Interview</Text>
            <Text style={styles.helperText}>If the interview is finished, you can mark it as completed here.</Text>
            <InternButton
              title="Mark as Completed"
              onPress={handleComplete}
              isLoading={submittingAction === 'COMPLETE'}
              variant="outline"
              size="lg"
              fullWidth
              style={styles.completeButton}
            />
          </View>
        ) : null}
      </ScrollView>

      <Modal
        visible={responseModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {modalMode === 'actions' ? (
              <>
                <Text style={styles.modalTitle}>Interview Response</Text>
                <Text style={styles.modalSubtitle}>Review the schedule details below and send your interview response.</Text>
                <View style={styles.schedulePreview}>
                  <View style={styles.schedulePreviewIcon}>
                    <Ionicons name="calendar-clear-outline" size={18} color={INTERN_SEMANTIC.primary} />
                  </View>
                  <View style={styles.schedulePreviewCopy}>
                    <Text style={styles.schedulePreviewTitle}>{scheduleSummary}</Text>
                    <Text style={styles.schedulePreviewMeta}>
                      {roundLabel ?? 'Interview round'} {interview?.timezone ? `| ${interview.timezone}` : ''}
                    </Text>
                    {interview?.employerNote ? (
                      <Text style={styles.schedulePreviewNote}>{interview.employerNote}</Text>
                    ) : null}
                  </View>
                </View>
                <View style={styles.modalActionStack}>
                  <InternButton
                    title="Accept Interview"
                    onPress={handleAccept}
                    isLoading={submittingAction === 'ACCEPT'}
                    variant="primary"
                    size="lg"
                    fullWidth
                  />
                  <InternButton
                    title="Decline Interview"
                    onPress={() => {
                      reset({ note: '', proposedScheduledAt: '' });
                      setModalMode('decline');
                    }}
                    variant="outline"
                    size="lg"
                    fullWidth
                  />
                  <InternButton
                    title="Reschedule Interview"
                    onPress={() => {
                      reset({ note: '', proposedScheduledAt: '' });
                      setModalMode('reschedule');
                    }}
                    variant="secondary"
                    size="lg"
                    fullWidth
                  />
                </View>
              </>
            ) : null}

            {modalMode === 'decline' ? (
              <>
                <Text style={styles.modalTitle}>Decline Interview</Text>
                <Text style={styles.modalSubtitle}>Add a short reason before sending your decline response.</Text>
                <Controller
                  control={control}
                  name="note"
                  render={({ field }) => (
                    <InternInput
                      label="Decline note"
                      value={field.value ?? ''}
                      onChangeText={field.onChange}
                      placeholder="Why are you declining this interview?"
                      multiline
                      numberOfLines={4}
                      error={errors.note?.message}
                    />
                  )}
                />
                <View style={styles.modalFooter}>
                  <InternButton title="Back" onPress={() => setModalMode('actions')} variant="outline" size="md" fullWidth style={styles.footerButton} />
                  <InternButton title="Send Decline" onPress={handleDecline} isLoading={submittingAction === 'DECLINE'} variant="primary" size="md" fullWidth style={styles.footerButton} />
                </View>
              </>
            ) : null}

            {modalMode === 'reschedule' ? (
              <>
                <Text style={styles.modalTitle}>Reschedule Interview</Text>
                <Text style={styles.modalSubtitle}>Add a note and enter your preferred date and time. It will be sent as `proposedScheduledAt`.</Text>
                <Controller
                  control={control}
                  name="note"
                  render={({ field }) => (
                    <InternInput
                      label="Reschedule note"
                      value={field.value ?? ''}
                      onChangeText={field.onChange}
                      placeholder="Why do you need a new slot?"
                      multiline
                      numberOfLines={4}
                      error={errors.note?.message}
                    />
                  )}
                />
                <Controller
                  control={control}
                  name="proposedScheduledAt"
                  render={({ field }) => (
                    <InternInput
                      label="Proposed date/time"
                      value={field.value ?? ''}
                      onChangeText={field.onChange}
                      placeholder="2026-06-10 15:30"
                      error={errors.proposedScheduledAt?.message}
                      hint="Example: 2026-06-10 15:30 or 2026-06-10T15:30:00+05:30"
                    />
                  )}
                />
                {!!watchProposedScheduledAt && !normalizeDateTimeInput(watchProposedScheduledAt) ? (
                  <Text style={styles.inlineError}>The date and time format is invalid.</Text>
                ) : null}
                <View style={styles.modalFooter}>
                  <InternButton title="Back" onPress={() => setModalMode('actions')} variant="outline" size="md" fullWidth style={styles.footerButton} />
                  <InternButton title="Send Request" onPress={handleReschedule} isLoading={submittingAction === 'RESCHEDULE'} variant="primary" size="md" fullWidth style={styles.footerButton} />
                </View>
              </>
            ) : null}

            <TouchableOpacity style={styles.closeLink} onPress={closeModal} activeOpacity={0.8}>
              <Text style={styles.closeLinkText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function CompanyLogo({ logoUrl, name }: { logoUrl?: string; name?: string }) {
  const normalizedLogoUrl = normalizeAssetUrl(logoUrl);

  if (normalizedLogoUrl) {
    return <Image source={{ uri: normalizedLogoUrl }} style={styles.companyLogo} resizeMode="cover" />;
  }

  return (
    <View style={styles.iconWrap}>
      <Text style={styles.companyLogoFallback}>{String(name ?? '?').charAt(0).toUpperCase()}</Text>
    </View>
  );
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={16} color={INTERN_SEMANTIC.textTertiary} />
      <View style={styles.infoCopy}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  scrollContent: { padding: INTERN_SPACING.base, paddingBottom: INTERN_SPACING['3xl'] },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: INTERN_SEMANTIC.background,
    padding: INTERN_SPACING.xl,
    gap: INTERN_SPACING.md,
  },
  emptyText: {
    fontSize: INTERN_FONT_SIZE.base,
    color: INTERN_SEMANTIC.textSecondary,
  },
  card: {
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.xl,
    padding: INTERN_SPACING.base,
    marginBottom: INTERN_SPACING.md,
    ...INTERN_SHADOW.sm,
  },
  subtleCard: {
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: INTERN_SPACING.md,
    marginBottom: INTERN_SPACING.base,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: INTERN_COLORS.navy[50],
  },
  companyLogo: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  companyLogoFallback: {
    fontSize: INTERN_FONT_SIZE.base,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.primary,
  },
  headerCopy: {
    flex: 1,
  },
  title: {
    fontSize: INTERN_FONT_SIZE.base,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.textPrimary,
  },
  company: {
    marginTop: 2,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textSecondary,
  },
  infoGrid: {
    gap: INTERN_SPACING.sm,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: INTERN_SPACING.sm,
    paddingVertical: INTERN_SPACING.xs,
  },
  infoCopy: {
    flex: 1,
  },
  infoLabel: {
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textTertiary,
  },
  infoValue: {
    marginTop: 2,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textPrimary,
    fontWeight: INTERN_FONT_WEIGHT.medium,
  },
  responseBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: INTERN_SPACING.sm,
    marginTop: INTERN_SPACING.base,
    padding: INTERN_SPACING.md,
    borderRadius: INTERN_RADIUS.lg,
    backgroundColor: INTERN_COLORS.navy[50],
  },
  responseBannerText: {
    flex: 1,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.primary,
    lineHeight: INTERN_FONT_SIZE.sm * 1.5,
  },
  noteCard: {
    marginTop: INTERN_SPACING.base,
    padding: INTERN_SPACING.md,
    borderRadius: INTERN_RADIUS.lg,
    backgroundColor: INTERN_SEMANTIC.background,
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
  },
  noteCardAccent: {
    backgroundColor: INTERN_COLORS.navy[50],
    borderColor: INTERN_COLORS.navy[100],
  },
  noteLabel: {
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  noteText: {
    marginTop: 4,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textPrimary,
    lineHeight: INTERN_FONT_SIZE.sm * 1.6,
  },
  primaryCta: {
    marginTop: INTERN_SPACING.base,
  },
  sectionTitle: {
    fontSize: INTERN_FONT_SIZE.base,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.textPrimary,
    marginBottom: INTERN_SPACING.md,
  },
  helperText: {
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textSecondary,
    lineHeight: INTERN_FONT_SIZE.sm * 1.5,
    marginBottom: INTERN_SPACING.md,
  },
  completeButton: {
    marginTop: INTERN_SPACING.xs,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: INTERN_SPACING.base,
  },
  modalCard: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.xl,
    padding: INTERN_SPACING.base,
    ...INTERN_SHADOW.xl,
  },
  modalTitle: {
    fontSize: INTERN_FONT_SIZE.lg,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.textPrimary,
  },
  modalSubtitle: {
    marginTop: 4,
    marginBottom: INTERN_SPACING.md,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textSecondary,
    lineHeight: INTERN_FONT_SIZE.sm * 1.5,
  },
  modalActionStack: {
    gap: INTERN_SPACING.sm,
  },
  schedulePreview: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: INTERN_SPACING.sm,
    marginBottom: INTERN_SPACING.md,
    padding: INTERN_SPACING.md,
    borderRadius: INTERN_RADIUS.lg,
    backgroundColor: INTERN_COLORS.navy[50],
  },
  schedulePreviewIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: INTERN_SEMANTIC.surface,
  },
  schedulePreviewCopy: {
    flex: 1,
  },
  schedulePreviewTitle: {
    fontSize: INTERN_FONT_SIZE.sm,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.textPrimary,
  },
  schedulePreviewMeta: {
    marginTop: 2,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textSecondary,
  },
  schedulePreviewNote: {
    marginTop: 6,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textPrimary,
    lineHeight: INTERN_FONT_SIZE.xs * 1.6,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: INTERN_SPACING.sm,
    marginTop: INTERN_SPACING.sm,
  },
  footerButton: {
    flex: 1,
  },
  closeLink: {
    marginTop: INTERN_SPACING.md,
    alignSelf: 'center',
    paddingVertical: 4,
  },
  closeLinkText: {
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textTertiary,
    fontWeight: INTERN_FONT_WEIGHT.medium,
  },
  inlineError: {
    marginTop: -INTERN_SPACING.sm,
    marginBottom: INTERN_SPACING.sm,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.error,
  },
});
