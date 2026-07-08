import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { internCampusDrivesService } from '../../services/api/campus-drives.service';
import { useInternUIStore } from '../../store/ui.store';
import { InternPageLoader, InternScreenHeader } from '../../components/layout';
import { InternBadge, InternButton } from '../../components/ui';
import {
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_RADIUS,
  INTERN_SEMANTIC,
  INTERN_SHADOW,
  INTERN_SPACING,
} from '../../constants/ui.constants';
import type { InternAppScreenProps } from '../../navigation/types';

type Props = InternAppScreenProps<'InternCampusDriveDetail'>;

export default function CampusDriveDetailScreen({ navigation, route }: Props) {
  const { driveId } = route.params;
  const addToast = useInternUIStore(state => state.addToast);
  const [drive, setDrive] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);

  useEffect(() => {
    internCampusDrivesService.getDriveDetails(driveId)
      .then(response => setDrive(response))
      .catch(() => setDrive(null))
      .finally(() => setLoading(false));
  }, [driveId]);

  const handleRegister = async () => {
    setRegistering(true);
    try {
      const registration = await internCampusDrivesService.registerForDrive(driveId);
      setDrive((prev: any) => prev ? {
        ...prev,
        registrationStatus: 'REGISTERED',
        registeredAt: registration?.registeredAt ?? new Date().toISOString(),
        totalRegistered: Number(prev?.totalRegistered ?? 0) + 1,
      } : prev);
      addToast('Registered for campus drive successfully.', 'success');
    } catch (error: any) {
      addToast(error?.message ?? 'Could not register for this drive.', 'error');
    } finally {
      setRegistering(false);
    }
  };

  if (loading) {
    return (
      <InternPageLoader
        title="Loading campus drive"
        subtitle="Pulling drive details, timelines, and eligibility information."
      />
    );
  }

  if (!drive) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>Campus drive details could not be loaded.</Text>
      </View>
    );
  }

  const normalizedStatus = String(drive.status ?? 'UPCOMING').toUpperCase();
  const canRegister = !['REGISTERED', 'INELIGIBLE'].includes(String(drive.registrationStatus ?? ''))
    && ['UPCOMING', 'REGISTRATION_OPEN'].includes(normalizedStatus);
  const instituteNames = Array.isArray(drive.institutes)
    ? drive.institutes.map((item: any) => item.name).filter(Boolean)
    : [];
  const linkedRoles = Array.isArray(drive.opportunities)
    ? drive.opportunities.map((item: any) => item.title ?? item.id).filter(Boolean)
    : [];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <InternScreenHeader
        title="Campus Drive"
        subtitle="Drive details, eligibility, and registration"
        leftAction={{ icon: 'chevron-back', label: 'Back', onPress: () => navigation.goBack() }}
      />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={styles.title}>{drive.title}</Text>
          <Text style={styles.company}>{drive.company?.name ?? 'Campus Drive'}</Text>
          <Text style={styles.description}>{drive.description}</Text>
          <View style={styles.badgeRow}>
            <InternBadge label={normalizedStatus.replace(/_/g, ' ')} variant="navy" />
            {drive.registrationStatus ? <InternBadge label={drive.registrationStatus.replace('_', ' ')} variant="info" /> : null}
          </View>
        </View>

        <View style={styles.card}>
          <InfoRow label="Drive date" value={formatDate(drive.driveDate ?? drive.startDate)} />
          <InfoRow label="Registration deadline" value={formatDate(drive.registrationDeadline)} />
          <InfoRow label="Open positions" value={String(drive.totalPositions ?? '-')} />
          <InfoRow label="Registered candidates" value={String(drive.totalRegistered ?? 0)} />
          {drive.venue ? <InfoRow label="Venue" value={String(drive.venue)} /> : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Eligibility</Text>
          <Bullet label={`Minimum CGPA: ${drive.eligibilityCriteria?.minCgpa ?? 'Not specified'}`} />
          <Bullet label={`Maximum backlogs: ${drive.eligibilityCriteria?.maxBacklogs ?? 'Not specified'}`} />
          <Bullet label={`Allowed branches: ${(drive.eligibilityCriteria?.allowedBranches ?? []).join(', ') || 'Open to all'}`} />
          <Bullet label={`Allowed years: ${(drive.eligibilityCriteria?.allowedYears ?? []).join(', ') || 'Not specified'}`} />
          {(drive.eligibilityCriteria?.otherCriteria ?? []).map((item: string, index: number) => (
            <Bullet key={`${item}-${index}`} label={item} />
          ))}
        </View>

        {instituteNames.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Institutes</Text>
            {instituteNames.map((item: string, index: number) => (
              <Bullet key={`${item}-${index}`} label={item} />
            ))}
          </View>
        ) : null}

        {linkedRoles.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Linked opportunities</Text>
            {linkedRoles.map((item: string, index: number) => (
              <Bullet key={`${item}-${index}`} label={item} />
            ))}
          </View>
        ) : null}
      </ScrollView>
      <View style={styles.footer}>
        <InternButton
          title={
            drive.registrationStatus === 'REGISTERED'
              ? 'Already Registered'
              : drive.registrationStatus === 'INELIGIBLE'
                ? 'Not Eligible'
                : 'Register Now'
          }
          onPress={handleRegister}
          isLoading={registering}
          disabled={!canRegister}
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

function Bullet({ label }: { label: string }) {
  return (
    <View style={styles.bulletRow}>
      <View style={styles.bullet} />
      <Text style={styles.bulletText}>{label}</Text>
    </View>
  );
}

function formatDate(value?: string) {
  if (!value) return '-';
  const date = new Date(value);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  scroll: { flex: 1 },
  content: { padding: INTERN_SPACING.base, paddingBottom: INTERN_SPACING.base },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: INTERN_SEMANTIC.background },
  emptyText: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary },
  hero: {
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.xl,
    padding: INTERN_SPACING.lg,
    marginBottom: INTERN_SPACING.md,
    ...INTERN_SHADOW.sm,
  },
  title: { fontSize: INTERN_FONT_SIZE.xl, fontWeight: INTERN_FONT_WEIGHT.extrabold, color: INTERN_SEMANTIC.textPrimary },
  company: { marginTop: 4, fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.primary, fontWeight: INTERN_FONT_WEIGHT.semibold },
  description: {
    marginTop: INTERN_SPACING.sm,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textSecondary,
    lineHeight: INTERN_FONT_SIZE.sm * 1.55,
  },
  badgeRow: { flexDirection: 'row', gap: INTERN_SPACING.sm, flexWrap: 'wrap', marginTop: INTERN_SPACING.md },
  card: {
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.lg,
    padding: INTERN_SPACING.base,
    marginBottom: INTERN_SPACING.md,
    ...INTERN_SHADOW.sm,
  },
  sectionTitle: { fontSize: INTERN_FONT_SIZE.base, fontWeight: INTERN_FONT_WEIGHT.bold, color: INTERN_SEMANTIC.textPrimary, marginBottom: INTERN_SPACING.sm },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: INTERN_SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: INTERN_SEMANTIC.divider,
  },
  infoLabel: { flex: 1, paddingRight: INTERN_SPACING.sm, fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary },
  infoValue: { flex: 1, textAlign: 'right', fontSize: INTERN_FONT_SIZE.sm, fontWeight: INTERN_FONT_WEIGHT.semibold, color: INTERN_SEMANTIC.textPrimary },
  bulletRow: { flexDirection: 'row', gap: INTERN_SPACING.sm, marginBottom: INTERN_SPACING.sm },
  bullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: INTERN_SEMANTIC.primary, marginTop: 7 },
  bulletText: { flex: 1, fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary, lineHeight: INTERN_FONT_SIZE.sm * 1.55 },
  footer: {
    padding: INTERN_SPACING.base,
    paddingTop: INTERN_SPACING.sm,
    backgroundColor: INTERN_SEMANTIC.surface,
    borderTopWidth: 1,
    borderTopColor: INTERN_SEMANTIC.border,
  },
});
