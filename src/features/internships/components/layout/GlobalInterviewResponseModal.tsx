import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { internInterviewsService } from '../../services/api/interviews.service';
import { useInternAuthStore } from '../../store/auth.store';
import { useInternUIStore } from '../../store/ui.store';
import { InternBadge, InternButton, InternInput } from '../ui';
import {
  INTERN_COLORS,
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_RADIUS,
  INTERN_SEMANTIC,
  INTERN_SHADOW,
  INTERN_SPACING,
} from '../../constants/ui.constants';

const responseSchema = z.object({
  note: z.string().trim().optional(),
});

type ResponseForm = z.infer<typeof responseSchema>;
type ModalMode = 'actions' | 'decline' | 'reschedule';

const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
  '18:00', '18:30', '19:00',
];

function buildUpcomingDates(days = 14) {
  return Array.from({ length: days }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + index);
    return date;
  });
}

function toIsoFromDateAndTime(date: Date, time: string) {
  const [hours, minutes] = time.split(':').map(Number);
  const withTime = new Date(date);
  withTime.setHours(hours || 0, minutes || 0, 0, 0);
  const year = withTime.getFullYear();
  const month = String(withTime.getMonth() + 1).padStart(2, '0');
  const day = String(withTime.getDate()).padStart(2, '0');
  const hh = String(withTime.getHours()).padStart(2, '0');
  const mm = String(withTime.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hh}:${mm}:00+05:30`;
}

function shouldShowPendingInterviewPopup(item: any) {
  const interviewTime = new Date(item?.scheduledAt ?? item?.dateTime ?? 0).getTime();
  const isUpcoming = Number.isFinite(interviewTime) && interviewTime > Date.now();
  if (!isUpcoming) return false;

  const explicitPending = item?.isResponsePending;
  if (explicitPending !== undefined && explicitPending !== null) {
    return Boolean(explicitPending);
  }

  const status = String(item?.status ?? '').toUpperCase();
  const latestAction = String(item?.latestAction ?? '').toUpperCase();
  const hasCandidateReply = Boolean(
    item?.candidateResponseNote ||
    item?.candidateNotes ||
    item?.respondedAt ||
    item?.responded_at ||
    item?.candidateRespondedAt ||
    item?.responseAt ||
    item?.candidateAcceptedAt ||
    item?.candidateDeclinedAt ||
    item?.acceptedAt ||
    item?.declinedAt ||
    item?.confirmedByCandidate ||
    item?.candidateConfirmed ||
    item?.candidateAccepted
  );

  if (['ACCEPT', 'ACCEPTED', 'DECLINE', 'DECLINED', 'RESCHEDULE', 'RESCHEDULED', 'CONFIRM', 'CONFIRMED'].includes(latestAction)) {
    return false;
  }

  if (hasCandidateReply) {
    return false;
  }

  if (status === 'CONFIRMED') {
    return false;
  }

  return ['SCHEDULED', 'RESCHEDULED'].includes(status);
}

export default function GlobalInterviewResponseModal() {
  const { width } = useWindowDimensions();
  const isAuthenticated = useInternAuthStore(state => state.isAuthenticated);
  const user = useInternAuthStore(state => state.user);
  const addToast = useInternUIStore(state => state.addToast);
  const [pendingInterview, setPendingInterview] = useState<any>(null);
  const [suppressedInterviewKeys, setSuppressedInterviewKeys] = useState<string[]>([]);
  const [visible, setVisible] = useState(false);
  const [modalMode, setModalMode] = useState<ModalMode>('actions');
  const [submittingAction, setSubmittingAction] = useState<'ACCEPT' | 'DECLINE' | 'RESCHEDULE' | null>(null);
  const [selectedDateIndex, setSelectedDateIndex] = useState(0);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState('10:00');
  const [showDateOptions, setShowDateOptions] = useState(false);
  const [showTimeOptions, setShowTimeOptions] = useState(false);
  const appState = useRef(AppState.currentState);
  const availableDates = useMemo(() => buildUpcomingDates(14), []);
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ResponseForm>({
    resolver: zodResolver(responseSchema),
    defaultValues: {
      note: '',
    },
  });

  const fetchPendingInterview = useCallback(async () => {
    if (!isAuthenticated || !user?.email) {
      setPendingInterview(null);
      setVisible(false);
      return;
    }

    try {
      const res = await internInterviewsService.getMyInterviews(1, 20);
      const interviewItems = (res as any)?.data ?? [];
      const nextPending = interviewItems.find((item: any) => {
        if (!shouldShowPendingInterviewPopup(item)) return false;
        const suppressionKey = [
          item?.id,
          item?.status,
          item?.scheduledAt ?? item?.dateTime ?? '',
          item?.updatedAt ?? item?.updated_at ?? '',
        ].join('|');
        return !suppressedInterviewKeys.includes(suppressionKey);
      }) ?? null;

      setPendingInterview(nextPending);
      if (nextPending) {
        setVisible(true);
      } else {
        setVisible(false);
        setModalMode('actions');
      }
    } catch {
      // Keep the last visible state if polling fails.
    }
  }, [isAuthenticated, suppressedInterviewKeys, user?.email]);

  useEffect(() => {
    fetchPendingInterview().catch(() => {});

    if (!isAuthenticated || !user?.email) {
      return undefined;
    }

    const intervalId = setInterval(() => {
      fetchPendingInterview().catch(() => {});
    }, 15000);

    const subscription = AppState.addEventListener('change', (nextState) => {
      const movedToActive = appState.current.match(/inactive|background/) && nextState === 'active';
      appState.current = nextState;
      if (movedToActive) {
        fetchPendingInterview().catch(() => {});
      }
    });

    return () => {
      clearInterval(intervalId);
      subscription.remove();
    };
  }, [fetchPendingInterview, isAuthenticated, user?.email]);

  useEffect(() => {
    if (isAuthenticated && user?.email) {
      return;
    }

    setSuppressedInterviewKeys([]);
  }, [isAuthenticated, user?.email]);

  const suppressCurrentInterview = useCallback((item: any) => {
    const suppressionKey = [
      item?.id,
      item?.status,
      item?.scheduledAt ?? item?.dateTime ?? '',
      item?.updatedAt ?? item?.updated_at ?? '',
    ].join('|');

    setSuppressedInterviewKeys(prev => (prev.includes(suppressionKey) ? prev : [...prev, suppressionKey]));
    setPendingInterview(null);
    setVisible(false);
  }, []);

  const closeModal = () => {
    setVisible(false);
    setModalMode('actions');
    setShowDateOptions(false);
    setShowTimeOptions(false);
    reset({ note: '' });
  };

  const refreshAfterAction = async (currentInterview?: any) => {
    if (currentInterview) {
      suppressCurrentInterview(currentInterview);
    }
    reset({ note: '' });
    setModalMode('actions');
    setShowDateOptions(false);
    setShowTimeOptions(false);
    await fetchPendingInterview();
  };

  const handleAccept = async () => {
    if (!pendingInterview?.id) return;
    setSubmittingAction('ACCEPT');
    try {
      const response: any = await internInterviewsService.respondToInterview(pendingInterview.id, { action: 'ACCEPT' });
      await refreshAfterAction(pendingInterview);
      addToast(response?.message ?? 'Interview accepted.', 'success');
    } catch (error: any) {
      addToast(error?.message ?? 'Could not accept interview.', 'error');
    } finally {
      setSubmittingAction(null);
    }
  };

  const handleDecline = handleSubmit(async values => {
    const note = String(values.note ?? '').trim();
    if (!note || !pendingInterview?.id) {
      addToast('A decline reason is required.', 'warning');
      return;
    }

    setSubmittingAction('DECLINE');
    try {
      const response: any = await internInterviewsService.respondToInterview(pendingInterview.id, { action: 'DECLINE', note });
      await refreshAfterAction(pendingInterview);
      addToast(response?.message ?? 'Interview response submitted.', 'success');
    } catch (error: any) {
      addToast(error?.message ?? 'Could not decline interview.', 'error');
    } finally {
      setSubmittingAction(null);
    }
  });

  const handleReschedule = handleSubmit(async values => {
    const note = String(values.note ?? '').trim();
    if (!note || !pendingInterview?.id) {
      addToast('A reschedule note is required.', 'warning');
      return;
    }

    const selectedDate = availableDates[selectedDateIndex] ?? availableDates[0];
    const proposedScheduledAt = toIsoFromDateAndTime(selectedDate, selectedTimeSlot);

    setSubmittingAction('RESCHEDULE');
    try {
      const response: any = await internInterviewsService.respondToInterview(pendingInterview.id, {
        action: 'RESCHEDULE',
        note,
        proposedScheduledAt,
      });
      await refreshAfterAction(pendingInterview);
      addToast(response?.message ?? 'Reschedule request sent.', 'success');
    } catch (error: any) {
      addToast(error?.message ?? 'Could not send reschedule request.', 'error');
    } finally {
      setSubmittingAction(null);
    }
  });

  const interviewDate = useMemo(() => {
    const raw = pendingInterview?.scheduledAt ?? pendingInterview?.dateTime;
    if (!raw) return null;
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }, [pendingInterview]);

  const roundLabel = pendingInterview?.round ?? (pendingInterview?.roundNumber ? `Round ${pendingInterview.roundNumber}` : 'Interview round');
  const isNarrow = width < 420;
  const selectedDate = availableDates[selectedDateIndex] ?? availableDates[0];
  const selectedDateLabel = selectedDate.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const compactDateLabel = selectedDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  if (!pendingInterview) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeModal}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalCard, isNarrow && styles.modalCardNarrow]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {modalMode === 'actions'
                ? 'Interview Scheduled'
                : modalMode === 'decline'
                  ? 'Decline Interview'
                  : 'Reschedule Interview'}
            </Text>
            <TouchableOpacity
              style={styles.headerIconButton}
              onPress={modalMode === 'actions' ? closeModal : () => setModalMode('actions')}
              activeOpacity={0.85}
            >
              <Ionicons
                name={modalMode === 'actions' ? 'close-outline' : 'arrow-back-outline'}
                size={20}
                color={INTERN_SEMANTIC.textPrimary}
              />
            </TouchableOpacity>
          </View>
          <ScrollView
            style={styles.contentScroll}
            contentContainerStyle={styles.contentContainer}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {modalMode === 'actions' ? (
              <>
                <Text style={styles.modalSubtitle}>Your employer has scheduled an interview. You can respond from anywhere in the internship app.</Text>
                <View style={styles.summaryCard}>
                  <View style={styles.summaryHeader}>
                    <View style={styles.summaryIconWrap}>
                      <Ionicons name="calendar-outline" size={18} color={INTERN_SEMANTIC.primary} />
                    </View>
                    <View style={styles.summaryCopy}>
                      <Text style={styles.summaryTitle}>{pendingInterview?.opportunity?.title ?? 'Interview'}</Text>
                      <Text style={styles.summaryCompany}>{pendingInterview?.opportunity?.company?.name ?? '-'}</Text>
                    </View>
                    <InternBadge label={String(pendingInterview?.status ?? 'SCHEDULED')} variant="warning" />
                  </View>
                  <Text style={styles.summaryValue}>
                    {interviewDate
                      ? interviewDate.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
                      : '-'}
                  </Text>
                  <Text style={styles.summaryValue}>
                    {interviewDate
                      ? interviewDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
                      : '-'}
                    {pendingInterview?.timezone ? ` | ${pendingInterview.timezone}` : ''}
                  </Text>
                  <Text style={styles.summaryMeta}>{roundLabel}</Text>
                  {pendingInterview?.employerNote ? (
                    <Text style={styles.summaryNote}>{pendingInterview.employerNote}</Text>
                  ) : null}
                </View>
                <View style={styles.actionStack}>
                  <InternButton title="Accept Interview" onPress={handleAccept} isLoading={submittingAction === 'ACCEPT'} variant="primary" size="md" fullWidth />
                  <InternButton
                    title="Decline Interview"
                    onPress={() => {
                      reset({ note: '' });
                      setModalMode('decline');
                    }}
                    variant="outline"
                    size="md"
                    fullWidth
                  />
                  <InternButton
                    title="Reschedule Interview"
                    onPress={() => {
                      reset({ note: '' });
                      setModalMode('reschedule');
                    }}
                    variant="secondary"
                    size="md"
                    fullWidth
                  />
                </View>
              </>
            ) : null}

            {modalMode === 'decline' ? (
              <>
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
                <View style={styles.singleActionRow}>
                  <InternButton title="Send Decline" onPress={handleDecline} isLoading={submittingAction === 'DECLINE'} variant="primary" size="md" fullWidth />
                </View>
              </>
            ) : null}

            {modalMode === 'reschedule' ? (
              <>
                <Text style={styles.modalSubtitle}>Choose a new date and time, add your note, and send your reschedule request.</Text>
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
                      numberOfLines={3}
                      error={errors.note?.message}
                    />
                  )}
                />
                <View style={styles.selectionCard}>
                  <View style={styles.selectionRow}>
                    <Ionicons name="calendar-clear-outline" size={16} color={INTERN_SEMANTIC.primary} />
                    <Text style={styles.selectionText}>{selectedDateLabel}</Text>
                  </View>
                  <View style={styles.selectionRow}>
                    <Ionicons name="time-outline" size={16} color={INTERN_SEMANTIC.primary} />
                    <Text style={styles.selectionText}>{selectedTimeSlot}</Text>
                  </View>
                </View>
                <Text style={styles.pickerLabel}>Date</Text>
                <TouchableOpacity
                  style={styles.pickerField}
                  onPress={() => {
                    setShowDateOptions(prev => !prev);
                    setShowTimeOptions(false);
                  }}
                  activeOpacity={0.85}
                >
                  <View style={styles.pickerFieldLeft}>
                    <Ionicons name="calendar-outline" size={18} color={INTERN_SEMANTIC.primary} />
                    <Text style={styles.pickerFieldText}>{compactDateLabel}</Text>
                  </View>
                  <Ionicons name={showDateOptions ? 'chevron-up-outline' : 'chevron-down-outline'} size={18} color={INTERN_SEMANTIC.textTertiary} />
                </TouchableOpacity>
                {showDateOptions ? (
                  <View style={styles.optionsPanel}>
                    <ScrollView style={styles.optionsScroll} nestedScrollEnabled showsVerticalScrollIndicator={false}>
                      {availableDates.map((date, index) => {
                        const active = index === selectedDateIndex;
                        return (
                          <TouchableOpacity
                            key={date.toISOString()}
                            style={[styles.optionRow, active && styles.optionRowActive]}
                            onPress={() => {
                              setSelectedDateIndex(index);
                              setShowDateOptions(false);
                            }}
                            activeOpacity={0.85}
                          >
                            <Text style={[styles.optionTitle, active && styles.optionTitleActive]}>
                              {date.toLocaleDateString('en-IN', { weekday: 'long' })}
                            </Text>
                            <Text style={[styles.optionMeta, active && styles.optionMetaActive]}>
                              {date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                ) : null}
                <Text style={styles.pickerLabel}>Time</Text>
                <TouchableOpacity
                  style={styles.pickerField}
                  onPress={() => {
                    setShowTimeOptions(prev => !prev);
                    setShowDateOptions(false);
                  }}
                  activeOpacity={0.85}
                >
                  <View style={styles.pickerFieldLeft}>
                    <Ionicons name="time-outline" size={18} color={INTERN_SEMANTIC.primary} />
                    <Text style={styles.pickerFieldText}>{selectedTimeSlot}</Text>
                  </View>
                  <Ionicons name={showTimeOptions ? 'chevron-up-outline' : 'chevron-down-outline'} size={18} color={INTERN_SEMANTIC.textTertiary} />
                </TouchableOpacity>
                {showTimeOptions ? (
                  <View style={styles.optionsPanel}>
                    <ScrollView style={styles.optionsScroll} nestedScrollEnabled showsVerticalScrollIndicator={false}>
                      {TIME_SLOTS.map(slot => {
                        const active = slot === selectedTimeSlot;
                        return (
                          <TouchableOpacity
                            key={slot}
                            style={[styles.optionRow, active && styles.optionRowActive]}
                            onPress={() => {
                              setSelectedTimeSlot(slot);
                              setShowTimeOptions(false);
                            }}
                            activeOpacity={0.85}
                          >
                            <Text style={[styles.optionTitle, active && styles.optionTitleActive]}>{slot}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                ) : null}
                <Text style={styles.selectionHint}>The recruiter will receive this exact selected date and time.</Text>
                <View style={styles.singleActionRow}>
                  <InternButton title="Send Reschedule Request" onPress={handleReschedule} isLoading={submittingAction === 'RESCHEDULE'} variant="primary" size="md" fullWidth />
                </View>
              </>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: INTERN_SPACING.base,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '78%',
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.xl,
    paddingHorizontal: INTERN_SPACING.base,
    paddingTop: INTERN_SPACING.base,
    paddingBottom: INTERN_SPACING.md,
    ...INTERN_SHADOW.xl,
  },
  modalCardNarrow: {
    maxWidth: 360,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: INTERN_SPACING.sm,
    marginBottom: INTERN_SPACING.xs,
  },
  contentScroll: {
    flexGrow: 0,
  },
  contentContainer: {
    paddingBottom: INTERN_SPACING.xs,
  },
  modalTitle: {
    fontSize: INTERN_FONT_SIZE.lg,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.textPrimary,
    flex: 1,
  },
  headerIconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: INTERN_COLORS.neutral[100],
  },
  modalSubtitle: {
    marginBottom: INTERN_SPACING.md,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textSecondary,
    lineHeight: INTERN_FONT_SIZE.sm * 1.5,
  },
  summaryCard: {
    backgroundColor: INTERN_COLORS.navy[50],
    borderRadius: INTERN_RADIUS.lg,
    padding: INTERN_SPACING.sm,
    marginBottom: INTERN_SPACING.md,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: INTERN_SPACING.sm,
    marginBottom: INTERN_SPACING.sm,
  },
  summaryIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: INTERN_SEMANTIC.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCopy: {
    flex: 1,
  },
  summaryTitle: {
    fontSize: INTERN_FONT_SIZE.sm,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.textPrimary,
  },
  summaryCompany: {
    marginTop: 2,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textSecondary,
  },
  summaryValue: {
    marginTop: 2,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textPrimary,
    fontWeight: INTERN_FONT_WEIGHT.medium,
  },
  summaryMeta: {
    marginTop: 4,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.primary,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
  },
  summaryNote: {
    marginTop: INTERN_SPACING.sm,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textPrimary,
    lineHeight: INTERN_FONT_SIZE.xs * 1.6,
  },
  actionStack: {
    gap: INTERN_SPACING.xs,
  },
  selectionCard: {
    backgroundColor: INTERN_COLORS.navy[50],
    borderRadius: INTERN_RADIUS.lg,
    padding: INTERN_SPACING.sm,
    marginBottom: INTERN_SPACING.md,
    gap: INTERN_SPACING.sm,
  },
  selectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: INTERN_SPACING.sm,
  },
  selectionText: {
    flex: 1,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textPrimary,
    fontWeight: INTERN_FONT_WEIGHT.medium,
  },
  singleActionRow: {
    marginTop: INTERN_SPACING.sm,
  },
  pickerLabel: {
    marginTop: INTERN_SPACING.xs,
    marginBottom: INTERN_SPACING.sm,
    fontSize: INTERN_FONT_SIZE.sm,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
    color: INTERN_SEMANTIC.textPrimary,
  },
  pickerField: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
    borderRadius: INTERN_RADIUS.lg,
    backgroundColor: INTERN_SEMANTIC.surface,
    paddingHorizontal: INTERN_SPACING.md,
    paddingVertical: INTERN_SPACING.md,
  },
  pickerFieldLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: INTERN_SPACING.sm,
    flex: 1,
  },
  pickerFieldText: {
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textPrimary,
    fontWeight: INTERN_FONT_WEIGHT.medium,
  },
  optionsPanel: {
    marginTop: INTERN_SPACING.sm,
    marginBottom: INTERN_SPACING.sm,
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
    borderRadius: INTERN_RADIUS.lg,
    backgroundColor: INTERN_SEMANTIC.surface,
    overflow: 'hidden',
  },
  optionsScroll: {
    maxHeight: 150,
  },
  optionRow: {
    paddingHorizontal: INTERN_SPACING.md,
    paddingVertical: INTERN_SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: INTERN_SEMANTIC.divider,
  },
  optionRowActive: {
    backgroundColor: INTERN_COLORS.navy[50],
  },
  optionTitle: {
    fontSize: INTERN_FONT_SIZE.sm,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
    color: INTERN_SEMANTIC.textPrimary,
  },
  optionTitleActive: {
    color: INTERN_SEMANTIC.primary,
  },
  optionMeta: {
    marginTop: 2,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textSecondary,
  },
  optionMetaActive: {
    color: INTERN_SEMANTIC.primary,
  },
  selectionHint: {
    marginTop: INTERN_SPACING.md,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textSecondary,
    lineHeight: INTERN_FONT_SIZE.xs * 1.6,
  },
});
