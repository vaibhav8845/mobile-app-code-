import React, { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { internApplicationsService } from '../../services/api/applications.service';
import { internOpportunitiesService } from '../../services/api/opportunities.service';
import { internResumesService } from '../../services/api/resumes.service';
import { useInternAuthStore } from '../../store/auth.store';
import { useInternActivityCountsStore } from '../../store/activity-counts.store';
import { useInternUIStore } from '../../store/ui.store';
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

type Props = InternAppScreenProps<'InternOpportunityDetail'>;

export default function OpportunityDetailScreen({ navigation, route }: Props) {
  const { opportunityId } = route.params;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const ensureBackendSession = useInternAuthStore(state => state.ensureBackendSession);
  const refreshCounts = useInternActivityCountsStore(state => state.refreshCounts);
  const setSavedJobs = useInternActivityCountsStore(state => state.setSavedJobs);
  const addToast = useInternUIStore(state => state.addToast);
  const [opportunity, setOpportunity] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [resumePickerVisible, setResumePickerVisible] = useState(false);
  const [resumes, setResumes] = useState<any[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<string | null>(null);

  const loadOpportunityState = React.useCallback(async () => {
    setLoading(true);
    try {
      await ensureBackendSession();

      const [opportunityResult, appliedResult] = await Promise.allSettled([
        internOpportunitiesService.getOpportunityDetails(opportunityId),
        internApplicationsService.hasAppliedToOpportunity(opportunityId),
      ]);

      if (opportunityResult.status === 'fulfilled') {
        const data = (opportunityResult.value as any)?.data ?? opportunityResult.value;
        const hasAppliedFromDetails = Boolean(data?.hasApplied ?? data?.isApplied);
        const hasAppliedFromApplications = appliedResult.status === 'fulfilled' ? appliedResult.value : false;
        const nextApplied = hasAppliedFromDetails || hasAppliedFromApplications;

        setOpportunity({
          ...data,
          hasApplied: nextApplied,
          isApplied: nextApplied,
        });
        setSaved(Boolean(data?.isSaved));
        setApplied(nextApplied);
        return;
      }

      if (appliedResult.status === 'fulfilled' && appliedResult.value) {
        setApplied(true);
      }
    } catch {
      // Keep the screen usable even if the sync call fails.
    } finally {
      setLoading(false);
    }
  }, [ensureBackendSession, opportunityId]);

  useEffect(() => {
    loadOpportunityState();
  }, [loadOpportunityState]);

  useFocusEffect(
    React.useCallback(() => {
      loadOpportunityState();
    }, [loadOpportunityState]),
  );

  const handleSave = async () => {
    try {
      const canProceed = await ensureBackendSession();
      if (!canProceed) {
        addToast('Please sign in to save jobs.', 'warning');
        return;
      }

      if (saved) {
        await internOpportunitiesService.unsaveOpportunity(opportunityId);
        setSavedJobs(useInternActivityCountsStore.getState().savedJobs - 1);
        addToast('Job removed from your saved list.', 'info');
      } else {
        await internOpportunitiesService.saveOpportunity(opportunityId);
        setSavedJobs(useInternActivityCountsStore.getState().savedJobs + 1);
        addToast('Job saved to your shortlist.', 'success');
      }
      setSaved(value => !value);
      refreshCounts().catch(() => {});
    } catch {
      addToast('Could not update saved job.', 'error');
    }
  };

  const submitApplication = async (resumeId?: string) => {
    setApplying(true);
    try {
      await internApplicationsService.submitApplication({ opportunityId, ...(resumeId ? { resumeId } : {}) } as any);
      setApplied(true);
      setOpportunity((prev: any) => (prev ? { ...prev, hasApplied: true, isApplied: true } : prev));
      setResumePickerVisible(false);
      addToast('Application submitted successfully.', 'success');
      refreshCounts().catch(() => {});
    } catch (error: any) {
      const message = error?.message ?? 'Could not submit application';
      if (String(message).toLowerCase().includes('already applied')) {
        setApplied(true);
        setOpportunity((prev: any) => (prev ? { ...prev, hasApplied: true, isApplied: true } : prev));
        setResumePickerVisible(false);
        addToast('You already applied to this opportunity.', 'info');
        refreshCounts().catch(() => {});
      } else {
        addToast(message, 'error', 4000);
      }
    } finally {
      setApplying(false);
    }
  };

  const handleApply = async () => {
    if (applied || applying) return;
    try {
      const canProceed = await ensureBackendSession();
      if (!canProceed) {
        addToast('Please sign in before applying.', 'warning');
        return;
      }

      const resumeResponse = await internResumesService.getMyResumes(1, 50);
      const uploadedResumes = (resumeResponse as any)?.data ?? [];
      if (!uploadedResumes.length) {
        addToast('Upload your resume first.', 'warning');
        navigation.navigate('InternResumeUpload');
        return;
      }

      setResumes(uploadedResumes);
      const defaultResume = uploadedResumes.find((item: any) => item?.isDefault) ?? uploadedResumes[0];
      setSelectedResumeId(defaultResume?.id ?? null);

      if (uploadedResumes.length === 1) {
        await submitApplication(defaultResume?.id);
      } else {
        setResumePickerVisible(true);
      }
    } catch (error: any) {
      addToast(error?.message ?? 'Could not prepare application flow.', 'error');
    }
  };

  if (loading) {
    return (
      <InternPageLoader
        title="Loading opportunity"
        subtitle="Fetching job details, company info, and application status."
      />
    );
  }

  if (!opportunity) {
    return (
      <View style={styles.center}>
        <Ionicons name="alert-circle-outline" size={48} color={INTERN_SEMANTIC.textTertiary} />
        <Text style={styles.notFound}>Opportunity not found</Text>
        <InternButton title="Go back" onPress={() => navigation.goBack()} variant="secondary" size="md" style={styles.backButton} />
      </View>
    );
  }

  const stipend = opportunity.stipendAmount
    ? `Rs ${Number(opportunity.stipendAmount).toLocaleString('en-IN')}/mo`
    : opportunity.salaryMin
      ? `Rs ${(Number(opportunity.salaryMin) / 100000).toFixed(1)} LPA`
      : null;

  const daysLeft = opportunity.applicationDeadline
    ? Math.ceil((new Date(opportunity.applicationDeadline).getTime() - Date.now()) / 86400000)
    : null;
  const responsibilityItems = Array.isArray(opportunity.responsibilities) ? opportunity.responsibilities : [];
  const perkItems = Array.isArray(opportunity.perks) ? opportunity.perks : [];
  const isCompact = width < 390;
  const applicationClosed = daysLeft !== null && daysLeft <= 0;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <InternScreenHeader
        title="Opportunity Details"
        subtitle="Review the role and apply when you're ready"
        leftAction={{ icon: 'chevron-back', label: 'Back', onPress: () => navigation.goBack() }}
        rightAction={{
          icon: saved ? 'bookmark' : 'bookmark-outline',
          label: saved ? 'Saved' : 'Save',
          onPress: handleSave,
        }}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 120 + Math.max(insets.bottom, INTERN_SPACING.base) }]}>
        <LinearGradient colors={[...INTERN_SEMANTIC.gradientHero]} style={styles.hero}>
          <View style={styles.heroBody}>
            {opportunity.company?.logoUrl ? (
              <Image source={{ uri: opportunity.company.logoUrl }} style={styles.logo} resizeMode="cover" />
            ) : (
              <View style={[styles.logo, styles.logoFallback]}>
                <Text style={styles.logoText}>{(opportunity.company?.name ?? '?')[0].toUpperCase()}</Text>
              </View>
            )}
            <View style={styles.heroTitleWrap}>
              <Text style={styles.heroTitle} numberOfLines={2}>{opportunity.title}</Text>
              <Text style={styles.heroCompany}>{opportunity.company?.name ?? '-'}</Text>
            </View>
          </View>

          <View style={styles.heroMeta}>
            {opportunity.locations?.[0] && (
              <MetaChip icon="location-outline" label={opportunity.isRemote ? 'Remote' : opportunity.locations[0]} />
            )}
            {opportunity.duration && <MetaChip icon="time-outline" label={opportunity.duration} />}
            {stipend && <MetaChip icon="cash-outline" label={stipend} highlight />}
          </View>
        </LinearGradient>

        {daysLeft !== null && (
          <View style={[styles.deadlineBanner, daysLeft <= 5 && styles.deadlineUrgentBg]}>
            <Ionicons name="time-outline" size={16} color={daysLeft <= 5 ? INTERN_SEMANTIC.error : INTERN_SEMANTIC.warning} />
            <Text style={[styles.deadlineText, daysLeft <= 5 && styles.deadlineUrgentText]}>
              {daysLeft <= 0 ? 'Deadline passed' : `Apply within ${daysLeft} day${daysLeft !== 1 ? 's' : ''}`}
            </Text>
          </View>
        )}

        <View style={styles.card}>
          <View style={styles.badgeRow}>
            {opportunity.type && <InternBadge label={opportunity.type.replace('_', ' ')} variant="navy" />}
            {opportunity.skills?.slice(0, 4).map((skill: any) => (
              <View key={skill.id ?? skill.name} style={styles.skillBadge}>
                <Text style={styles.skillText}>{skill.name}</Text>
              </View>
            ))}
          </View>

          <Divider />
          {opportunity.description && (
            <Section title="About the role">
              <Text style={styles.bodyText}>{opportunity.description}</Text>
            </Section>
          )}
          {opportunity.requirements && (
            <Section title="Requirements">
              <Text style={styles.bodyText}>{opportunity.requirements}</Text>
            </Section>
          )}
          {responsibilityItems.length > 0 && (
            <Section title="Responsibilities">
              {responsibilityItems.map((item: string, index: number) => (
                <View key={`${item}-${index}`} style={styles.bulletRow}>
                  <View style={styles.bullet} />
                  <Text style={styles.bodyText}>{item}</Text>
                </View>
              ))}
            </Section>
          )}
          {perkItems.length > 0 && (
            <Section title="Perks and Benefits">
              {perkItems.map((item: string, index: number) => (
                <View key={`${item}-${index}`} style={styles.bulletRow}>
                  <Ionicons name="checkmark-circle" size={14} color={INTERN_SEMANTIC.success} />
                  <Text style={[styles.bodyText, styles.perkText]}>{item}</Text>
                </View>
              ))}
            </Section>
          )}
          {opportunity.company?.description && (
            <Section title="About the company">
              <Text style={styles.bodyText}>{opportunity.company.description}</Text>
            </Section>
          )}
        </View>
      </ScrollView>

      <View style={[styles.stickyBar, { paddingBottom: Math.max(insets.bottom, INTERN_SPACING.base) }]}>
        <View style={[styles.ctaCard, isCompact && styles.ctaCardCompact]}>
          {stipend ? (
            <View style={styles.stipendWrap}>
              <Text style={styles.stipendLabel}>Stipend</Text>
              <Text style={styles.stipendValue}>{stipend}</Text>
            </View>
          ) : (
            <View style={styles.stipendWrap}>
              <Text style={styles.stipendLabel}>Application</Text>
              <Text style={styles.stipendValueMuted}>{applied ? 'Already applied' : 'Ready to apply now'}</Text>
            </View>
          )}
          <InternButton
            title={applied ? 'Applied' : 'Apply Now'}
            onPress={handleApply}
            isLoading={applying}
            disabled={applied || applicationClosed}
            variant={applied ? 'success' : 'primary'}
            size="lg"
            fullWidth={isCompact}
            style={[styles.applyButton, isCompact && styles.applyButtonCompact]}
          />
        </View>
        {!applied && daysLeft !== null && daysLeft > 0 ? (
          <Text style={styles.ctaHelperText}>
            {daysLeft <= 5 ? 'Hurry, this role closes soon.' : 'Submit your application before the deadline.'}
          </Text>
        ) : null}
      </View>

      <Modal visible={resumePickerVisible} transparent animationType="fade" onRequestClose={() => setResumePickerVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Select Resume</Text>
            <Text style={styles.modalSubtitle}>Choose which resume you want to send with this application.</Text>
            <View style={styles.resumeList}>
              {resumes.map((resume: any) => {
                const isSelected = selectedResumeId === resume.id;
                return (
                  <TouchableOpacity
                    key={resume.id}
                    style={[styles.resumeOption, isSelected && styles.resumeOptionSelected]}
                    onPress={() => setSelectedResumeId(resume.id)}
                    activeOpacity={0.85}>
                    <View style={styles.resumeOptionCopy}>
                      <Text style={styles.resumeOptionTitle}>{resume.title ?? resume.name ?? 'Resume'}</Text>
                      <Text style={styles.resumeOptionMeta}>
                        {resume.isDefault ? 'Default resume' : 'Uploaded resume'}
                      </Text>
                    </View>
                    {isSelected ? <Ionicons name="checkmark-circle" size={20} color={INTERN_SEMANTIC.primary} /> : <Ionicons name="ellipse-outline" size={20} color={INTERN_SEMANTIC.textTertiary} />}
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.modalActions}>
              <InternButton
                title="Cancel"
                onPress={() => setResumePickerVisible(false)}
                variant="outline"
                size="md"
                fullWidth
                style={styles.modalActionButton}
              />
              <InternButton
                title="Apply Now"
                onPress={() => submitApplication(selectedResumeId ?? undefined)}
                isLoading={applying}
                disabled={!selectedResumeId}
                variant="primary"
                size="md"
                fullWidth
                style={styles.modalActionButton}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function MetaChip({ icon, label, highlight }: { icon: string; label: string; highlight?: boolean }) {
  return (
    <View style={[styles.metaChip, highlight && styles.metaChipHighlight]}>
      <Ionicons name={icon} size={12} color={highlight ? INTERN_COLORS.success[600] : 'rgba(255,255,255,0.7)'} />
      <Text style={[styles.metaChipText, highlight && styles.metaChipHighlightText]}>{label}</Text>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: INTERN_SEMANTIC.background },
  notFound: { color: INTERN_SEMANTIC.textSecondary, marginTop: INTERN_SPACING.md },
  backButton: { marginTop: INTERN_SPACING.lg },
  scrollContent: {},
  hero: { paddingHorizontal: INTERN_SPACING.base, paddingTop: INTERN_SPACING.lg, paddingBottom: INTERN_SPACING['2xl'] },
  heroBody: { flexDirection: 'row', alignItems: 'center', gap: INTERN_SPACING.md, marginBottom: INTERN_SPACING.base },
  logo: { width: 60, height: 60, borderRadius: INTERN_RADIUS.md, overflow: 'hidden' },
  logoFallback: { backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  logoText: { color: '#fff', fontSize: INTERN_FONT_SIZE.xl, fontWeight: INTERN_FONT_WEIGHT.bold },
  heroTitleWrap: { flex: 1 },
  heroTitle: { fontSize: INTERN_FONT_SIZE.xl, fontWeight: INTERN_FONT_WEIGHT.extrabold, color: '#fff', lineHeight: INTERN_FONT_SIZE.xl * 1.3 },
  heroCompany: { fontSize: INTERN_FONT_SIZE.sm, color: 'rgba(255,255,255,0.7)', marginTop: 4 },
  heroMeta: { flexDirection: 'row', gap: INTERN_SPACING.sm, flexWrap: 'wrap' },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: INTERN_SPACING.sm,
    paddingVertical: 5,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: INTERN_RADIUS.full,
  },
  metaChipHighlight: { backgroundColor: INTERN_COLORS.success[100] },
  metaChipText: { fontSize: INTERN_FONT_SIZE.xs, color: 'rgba(255,255,255,0.9)', fontWeight: INTERN_FONT_WEIGHT.medium },
  metaChipHighlightText: { color: INTERN_COLORS.success[600] },
  deadlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: INTERN_SPACING.sm,
    backgroundColor: INTERN_COLORS.warning[50],
    paddingHorizontal: INTERN_SPACING.base,
    paddingVertical: INTERN_SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: INTERN_COLORS.warning[100],
  },
  deadlineUrgentBg: { backgroundColor: INTERN_COLORS.crimson[50] },
  deadlineText: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.warning, fontWeight: INTERN_FONT_WEIGHT.medium },
  deadlineUrgentText: { color: INTERN_SEMANTIC.error },
  card: {
    backgroundColor: INTERN_SEMANTIC.surface,
    borderTopLeftRadius: INTERN_RADIUS['2xl'],
    borderTopRightRadius: INTERN_RADIUS['2xl'],
    marginTop: -INTERN_RADIUS['2xl'],
    padding: INTERN_SPACING.xl,
    ...INTERN_SHADOW.lg,
  },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: INTERN_SPACING.sm, marginBottom: INTERN_SPACING.base },
  skillBadge: {
    paddingHorizontal: INTERN_SPACING.sm,
    paddingVertical: 4,
    backgroundColor: INTERN_COLORS.navy[50],
    borderRadius: INTERN_RADIUS.full,
  },
  skillText: { fontSize: INTERN_FONT_SIZE.xs, color: INTERN_COLORS.navy[700], fontWeight: INTERN_FONT_WEIGHT.medium },
  divider: { height: 1, backgroundColor: INTERN_SEMANTIC.border, marginVertical: INTERN_SPACING.base },
  section: { marginBottom: INTERN_SPACING.xl },
  sectionTitle: { fontSize: INTERN_FONT_SIZE.base, fontWeight: INTERN_FONT_WEIGHT.bold, color: INTERN_SEMANTIC.textPrimary, marginBottom: INTERN_SPACING.md },
  bodyText: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary, lineHeight: INTERN_FONT_SIZE.sm * 1.7 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: INTERN_SPACING.sm, marginBottom: INTERN_SPACING.sm },
  bullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: INTERN_SEMANTIC.primary, marginTop: 6 },
  perkText: { marginLeft: INTERN_SPACING.xs },
  stickyBar: {
    backgroundColor: INTERN_SEMANTIC.surface,
    paddingHorizontal: INTERN_SPACING.base,
    paddingTop: INTERN_SPACING.base,
    borderTopWidth: 1,
    borderTopColor: INTERN_SEMANTIC.border,
    ...INTERN_SHADOW.xl,
  },
  ctaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: INTERN_SPACING.base,
    backgroundColor: INTERN_SEMANTIC.background,
    borderRadius: INTERN_RADIUS.xl,
    paddingHorizontal: INTERN_SPACING.base,
    paddingVertical: INTERN_SPACING.base,
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
  },
  ctaCardCompact: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  stipendWrap: { flex: 1 },
  stipendLabel: { fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.textTertiary },
  stipendValue: { fontSize: INTERN_FONT_SIZE.base, fontWeight: INTERN_FONT_WEIGHT.bold, color: INTERN_COLORS.success[600] },
  stipendValueMuted: { fontSize: INTERN_FONT_SIZE.sm, fontWeight: INTERN_FONT_WEIGHT.semibold, color: INTERN_SEMANTIC.textPrimary },
  applyButton: { minWidth: 190 },
  applyButtonCompact: { minWidth: 0 },
  ctaHelperText: {
    marginTop: INTERN_SPACING.sm,
    marginBottom: 2,
    textAlign: 'center',
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textTertiary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    padding: INTERN_SPACING.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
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
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textSecondary,
    lineHeight: INTERN_FONT_SIZE.sm * 1.5,
  },
  resumeList: {
    marginTop: INTERN_SPACING.base,
    gap: INTERN_SPACING.sm,
  },
  resumeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: INTERN_SPACING.md,
    padding: INTERN_SPACING.md,
    borderRadius: INTERN_RADIUS.lg,
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
    backgroundColor: INTERN_SEMANTIC.background,
  },
  resumeOptionSelected: {
    borderColor: INTERN_SEMANTIC.primary,
    backgroundColor: INTERN_COLORS.navy[50],
  },
  resumeOptionCopy: {
    flex: 1,
  },
  resumeOptionTitle: {
    fontSize: INTERN_FONT_SIZE.sm,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
    color: INTERN_SEMANTIC.textPrimary,
  },
  resumeOptionMeta: {
    marginTop: 2,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textTertiary,
  },
  modalActions: {
    flexDirection: 'row',
    gap: INTERN_SPACING.sm,
    marginTop: INTERN_SPACING.base,
  },
  modalActionButton: {
    flex: 1,
  },
});
