import React, { useEffect, useState } from 'react';
import {
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { internOffersService } from '../../services/api/offers.service';
import { useInternUIStore } from '../../store/ui.store';
import { InternPageLoader, InternScreenHeader } from '../../components/layout';
import { InternBadge } from '../../components/ui';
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

type Props = InternAppScreenProps<'InternOnboardingDetail'>;

export default function OnboardingDetailScreen({ navigation, route }: Props) {
  const { onboardingId } = route.params;
  const addToast = useInternUIStore(state => state.addToast);
  const [detail, setDetail] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    internOffersService.getMyOnboardingDetails(onboardingId)
      .then(setDetail)
      .catch((error: any) => addToast(error?.message ?? 'Could not load onboarding details.', 'error'))
      .finally(() => setLoading(false));
  }, [addToast, onboardingId]);

  if (loading) {
    return (
      <InternPageLoader
        title="Loading onboarding"
        subtitle="Fetching your onboarding tasks and joining details."
      />
    );
  }

  const tasks = Array.isArray(detail?.tasks) ? detail.tasks : [];
  const metadata = detail?.metadata ?? {};

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <InternScreenHeader
        title="Onboarding"
        subtitle="Your next joining steps"
        leftAction={{ icon: 'chevron-back', label: 'Back', onPress: () => navigation.goBack() }}
      />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.heroRow}>
            <CompanyLogo
              logoUrl={detail?.offer?.application?.opportunity?.company?.logoUrl}
              name={metadata?.companyName ?? detail?.offer?.application?.opportunity?.company?.name}
            />
            <View style={styles.heroCopy}>
              <Text style={styles.title}>{metadata?.companyName ?? detail?.offer?.application?.opportunity?.company?.name ?? 'Company onboarding'}</Text>
              <Text style={styles.subtitle}>{metadata?.designation ?? detail?.offer?.application?.opportunity?.title ?? 'Candidate onboarding'}</Text>
            </View>
          </View>
          <View style={styles.inlineMeta}>
            <InternBadge label={String(detail?.status ?? 'PENDING')} variant={String(detail?.status ?? '').toUpperCase() === 'COMPLETED' ? 'success' : 'warning'} />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Tasks</Text>
          {tasks.length === 0 ? (
            <Text style={styles.helperText}>No tasks have been shared yet. Onboarding steps will appear here once the employer sends them.</Text>
          ) : (
            tasks.map((task: any, index: number) => (
              <View key={task.id ?? index} style={[styles.taskRow, index > 0 && styles.taskRowBorder]}>
                <View style={styles.taskIcon}>
                  <Ionicons
                    name={String(task?.status ?? '').toUpperCase() === 'COMPLETED' ? 'checkmark-circle' : 'ellipse-outline'}
                    size={18}
                    color={String(task?.status ?? '').toUpperCase() === 'COMPLETED' ? INTERN_COLORS.success[600] : INTERN_SEMANTIC.textTertiary}
                  />
                </View>
                <View style={styles.taskCopy}>
                  <Text style={styles.taskTitle}>{task?.title ?? task?.name ?? 'Task'}</Text>
                  {task?.description ? <Text style={styles.taskDesc}>{task.description}</Text> : null}
                  <Text style={styles.taskMeta}>Status: {task?.status ?? 'PENDING'}</Text>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function CompanyLogo({ logoUrl, name }: { logoUrl?: string; name?: string }) {
  const normalizedLogoUrl = normalizeAssetUrl(logoUrl);

  if (normalizedLogoUrl) {
    return <Image source={{ uri: normalizedLogoUrl }} style={styles.companyLogo} resizeMode="cover" />;
  }

  return (
    <View style={styles.companyLogoFallback}>
      <Text style={styles.companyLogoFallbackText}>{String(name ?? '?').charAt(0).toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  scrollContent: { padding: INTERN_SPACING.base, paddingBottom: INTERN_SPACING['3xl'] },
  card: {
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.xl,
    padding: INTERN_SPACING.base,
    marginBottom: INTERN_SPACING.md,
    ...INTERN_SHADOW.sm,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: INTERN_SPACING.md,
  },
  heroCopy: {
    flex: 1,
  },
  companyLogo: {
    width: 52,
    height: 52,
    borderRadius: INTERN_RADIUS.lg,
  },
  companyLogoFallback: {
    width: 52,
    height: 52,
    borderRadius: INTERN_RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: INTERN_COLORS.navy[100],
  },
  companyLogoFallbackText: {
    fontSize: INTERN_FONT_SIZE.lg,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.primary,
  },
  title: { fontSize: INTERN_FONT_SIZE.lg, fontWeight: INTERN_FONT_WEIGHT.bold, color: INTERN_SEMANTIC.textPrimary },
  subtitle: { marginTop: 4, fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary },
  inlineMeta: { marginTop: INTERN_SPACING.md, flexDirection: 'row', gap: INTERN_SPACING.sm, flexWrap: 'wrap' },
  sectionTitle: { fontSize: INTERN_FONT_SIZE.base, fontWeight: INTERN_FONT_WEIGHT.bold, color: INTERN_SEMANTIC.textPrimary, marginBottom: INTERN_SPACING.md },
  helperText: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary, lineHeight: INTERN_FONT_SIZE.sm * 1.5 },
  taskRow: { flexDirection: 'row', alignItems: 'flex-start', gap: INTERN_SPACING.sm, paddingVertical: INTERN_SPACING.sm },
  taskRowBorder: { borderTopWidth: 1, borderTopColor: INTERN_SEMANTIC.border },
  taskIcon: { paddingTop: 2 },
  taskCopy: { flex: 1 },
  taskTitle: { fontSize: INTERN_FONT_SIZE.sm, fontWeight: INTERN_FONT_WEIGHT.semibold, color: INTERN_SEMANTIC.textPrimary },
  taskDesc: { marginTop: 2, fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary, lineHeight: INTERN_FONT_SIZE.sm * 1.45 },
  taskMeta: { marginTop: 4, fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.textTertiary },
});
