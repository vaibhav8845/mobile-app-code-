import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { internOffersService } from '../../services/api/offers.service';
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
import type { InternAppScreenProps } from '../../navigation/types';

type Props = InternAppScreenProps<'InternOfferDetail'>;

const declineSchema = z.object({
  reason: z.string().min(5, 'Reason is required for decline'),
});

type DeclineForm = z.infer<typeof declineSchema>;

export default function OfferDetailScreen({ navigation, route }: Props) {
  const { offerToken } = route.params;
  const addToast = useInternUIStore(state => state.addToast);
  const [offer, setOffer] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<'accept' | 'decline' | null>(null);
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<DeclineForm>({
    resolver: zodResolver(declineSchema),
    defaultValues: { reason: '' },
  });

  const loadOffer = async () => {
    const data = await internOffersService.getOfferByToken(offerToken);
    setOffer(data);
  };

  useEffect(() => {
    loadOffer()
      .catch((error: any) => addToast(error?.message ?? 'Could not load offer.', 'error'))
      .finally(() => setLoading(false));
  }, [addToast, offerToken]);

  const respond = async (accept: boolean, reason?: string) => {
    setActing(accept ? 'accept' : 'decline');
    try {
      await internOffersService.respondToOffer(offerToken, { accept, reason });
      await loadOffer();
      addToast(accept ? 'Offer accepted successfully.' : 'Offer response submitted.', 'success');
    } catch (error: any) {
      addToast(error?.message ?? 'Could not submit offer response.', 'error');
    } finally {
      setActing(null);
    }
  };

  const submitDecline = handleSubmit(async values => {
    await respond(false, values.reason);
  });

  if (loading) {
    return (
      <InternPageLoader
        title="Loading offer"
        subtitle="Fetching your offer letter details and next actions."
      />
    );
  }

  if (!offer) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyText}>Offer detail not available.</Text>
        <InternButton title="Go Back" onPress={() => navigation.goBack()} variant="secondary" />
      </View>
    );
  }

  const companyName = offer?.application?.opportunity?.company?.name ?? '-';
  const jobTitle = offer?.application?.opportunity?.title ?? 'Offer';
  const offerStatus = String(offer?.status ?? 'SENT');
  const canRespondToOffer = ['SENT', 'VIEWED'].includes(offerStatus.toUpperCase());
  const onboardingId = offer?.onboarding?.id;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <InternScreenHeader
        title="Offer Letter"
        subtitle="Review, accept, or decline your offer"
        leftAction={{ icon: 'chevron-back', label: 'Back', onPress: () => navigation.goBack() }}
      />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <View style={styles.iconWrap}>
              <Ionicons name="gift-outline" size={22} color={INTERN_COLORS.success[600]} />
            </View>
            <View style={styles.headerCopy}>
              <Text style={styles.title}>{jobTitle}</Text>
              <Text style={styles.company}>{companyName}</Text>
            </View>
            <InternBadge label={offerStatus} variant={offerStatus === 'ACCEPTED' ? 'success' : offerStatus === 'REJECTED' ? 'error' : 'warning'} />
          </View>

          <InfoRow label="Reference" value={offer?.referenceNumber ?? '-'} />
          <InfoRow label="Valid until" value={offer?.validUntil ? new Date(offer.validUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'} />
          <InfoRow label="Candidate" value={`${offer?.application?.candidate?.firstName ?? ''} ${offer?.application?.candidate?.lastName ?? ''}`.trim() || '-'} />
        </View>

        {canRespondToOffer ? (
          <>
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Accept Offer</Text>
              <Text style={styles.helperText}>Accept this offer to confirm the role. Your onboarding steps will open here as soon as they are shared.</Text>
              <InternButton
                title="Accept Offer"
                onPress={() => {
                  Alert.alert('Accept Offer', 'Are you sure you want to accept this offer?', [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Accept', onPress: () => { respond(true).catch(() => {}); } },
                  ]);
                }}
                isLoading={acting === 'accept'}
                variant="primary"
                size="lg"
                fullWidth
              />
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Decline Offer</Text>
              <Controller
                control={control}
                name="reason"
                render={({ field }) => (
                  <InternInput
                    label="Reason"
                    value={field.value ?? ''}
                    onChangeText={field.onChange}
                    placeholder="Why are you declining this offer?"
                    multiline
                    numberOfLines={4}
                    error={errors.reason?.message}
                  />
                )}
              />
              <InternButton
                title="Decline Offer"
                onPress={submitDecline}
                isLoading={acting === 'decline'}
                variant="outline"
                size="lg"
                fullWidth
              />
            </View>
          </>
        ) : null}

        {offerStatus === 'ACCEPTED' && onboardingId ? (
          <View style={[styles.card, styles.onboardingCard]}>
            <Text style={styles.sectionTitle}>Onboarding</Text>
            <Text style={styles.helperText}>This offer has already been accepted. You can open your onboarding details and pending tasks here.</Text>
            <InternButton
              title="Open Onboarding"
              onPress={() => navigation.navigate('InternOnboardingDetail', { onboardingId })}
              variant="secondary"
              size="lg"
              fullWidth
            />
          </View>
        ) : null}
      </ScrollView>
    </View>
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
  scrollContent: { padding: INTERN_SPACING.base, paddingBottom: INTERN_SPACING['3xl'] },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: INTERN_SPACING.xl, gap: INTERN_SPACING.md },
  emptyText: { fontSize: INTERN_FONT_SIZE.base, color: INTERN_SEMANTIC.textSecondary },
  card: {
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.xl,
    padding: INTERN_SPACING.base,
    marginBottom: INTERN_SPACING.md,
    ...INTERN_SHADOW.sm,
  },
  onboardingCard: {
    borderWidth: 1,
    borderColor: INTERN_COLORS.success[200],
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: INTERN_SPACING.md, marginBottom: INTERN_SPACING.base },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: INTERN_COLORS.success[50],
  },
  headerCopy: { flex: 1 },
  title: { fontSize: INTERN_FONT_SIZE.base, fontWeight: INTERN_FONT_WEIGHT.bold, color: INTERN_SEMANTIC.textPrimary },
  company: { marginTop: 2, fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary },
  infoRow: { paddingVertical: INTERN_SPACING.sm, borderTopWidth: 1, borderTopColor: INTERN_SEMANTIC.border },
  infoLabel: { fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.textTertiary },
  infoValue: { marginTop: 2, fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textPrimary, fontWeight: INTERN_FONT_WEIGHT.medium },
  sectionTitle: { fontSize: INTERN_FONT_SIZE.base, fontWeight: INTERN_FONT_WEIGHT.bold, color: INTERN_SEMANTIC.textPrimary, marginBottom: INTERN_SPACING.sm },
  helperText: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary, lineHeight: INTERN_FONT_SIZE.sm * 1.5, marginBottom: INTERN_SPACING.md },
});
