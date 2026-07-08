import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, StatusBar,
  KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useInternUIStore } from '../../store/ui.store';
import { internAuthService } from '../../services/api/auth.service';
import { InternButton } from '../../components/ui/Button';
import { InternInput } from '../../components/ui/Input';
import {
  INTERN_SEMANTIC, INTERN_COLORS, INTERN_FONT_SIZE, INTERN_FONT_WEIGHT,
  INTERN_SPACING, INTERN_RADIUS, INTERN_SHADOW,
} from '../../constants/ui.constants';
import type { InternAuthScreenProps } from '../../navigation/types';

const schema = z.object({ email: z.string().email('Enter a valid email') });
type Form = z.infer<typeof schema>;

export default function InternForgotPasswordScreen({ navigation }: InternAuthScreenProps<'InternForgotPassword'>) {
  const insets = useSafeAreaInsets();
  const addToast = useInternUIStore(s => s.addToast);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const { control, handleSubmit, formState: { errors }, getValues } = useForm<Form>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: { email: string }) => {
    setLoading(true);
    try {
      await internAuthService.forgotPassword(data.email);
      setSent(true);
    } catch (err: any) {
      addToast(err?.message ?? 'Could not send reset email', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: INTERN_SEMANTIC.gradientHero[0] }}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <LinearGradient
            colors={[...INTERN_SEMANTIC.gradientHero]}
            style={[s.hero, { paddingTop: insets.top + INTERN_SPACING.xl }]}
          >
            <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
              <Ionicons name="arrow-back" size={26} color="#fff" />
            </TouchableOpacity>
            <Text style={s.heroTitle}>Reset password</Text>
            <Text style={s.heroSub}>We'll send a reset link to your email</Text>
          </LinearGradient>

          <View style={s.card}>
            {sent ? (
              <View style={s.successContainer}>
                <View style={s.successIcon}>
                  <Ionicons name="checkmark-circle" size={64} color={INTERN_COLORS.success[600]} />
                </View>
                <Text style={s.successTitle}>Email sent!</Text>
                <Text style={s.successDesc}>
                  Check your inbox at{' '}
                  <Text style={s.emailBold}>{getValues('email')}</Text>
                  {' '}for the reset link. It may take a minute.
                </Text>
                <InternButton
                  title="Back to Sign In"
                  onPress={() => navigation.replace('InternLogin')}
                  variant="primary"
                  fullWidth
                  size="lg"
                  style={{ marginTop: INTERN_SPACING['2xl'] }}
                />
              </View>
            ) : (
              <>
                <Text style={s.cardTitle}>
                  Enter your email address and we'll send you a link to reset your password.
                </Text>
                <Controller control={control} name="email" render={({ field }) => (
                  <InternInput
                    label="Email address"
                    placeholder="you@example.com"
                    value={field.value ?? ''}
                    onChangeText={field.onChange}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    leftIcon="mail-outline"
                    error={errors.email?.message}
                    returnKeyType="done"
                    onSubmitEditing={handleSubmit(onSubmit)}
                  />
                )} />
                <InternButton
                  title="Send Reset Link"
                  onPress={handleSubmit(onSubmit)}
                  isLoading={loading}
                  fullWidth
                  size="lg"
                  style={{ marginTop: INTERN_SPACING.sm }}
                />
                <View style={s.loginRow}>
                  <Text style={s.loginHint}>Remembered it? </Text>
                  <TouchableOpacity onPress={() => navigation.navigate('InternLogin')}>
                    <Text style={s.loginLink}>Sign in</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  hero: { paddingHorizontal: INTERN_SPACING.xl, paddingBottom: INTERN_SPACING['3xl'] },
  backBtn: {
    marginBottom: INTERN_SPACING.lg,
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  heroTitle: { fontSize: INTERN_FONT_SIZE['2xl'], fontWeight: INTERN_FONT_WEIGHT.extrabold, color: '#fff', marginBottom: INTERN_SPACING.xs },
  heroSub: { fontSize: INTERN_FONT_SIZE.sm, color: 'rgba(255,255,255,0.65)' },

  card: {
    flex: 1, backgroundColor: INTERN_SEMANTIC.background,
    borderTopLeftRadius: INTERN_RADIUS['2xl'], borderTopRightRadius: INTERN_RADIUS['2xl'],
    marginTop: -INTERN_RADIUS['2xl'], padding: INTERN_SPACING.xl, paddingTop: INTERN_SPACING['2xl'],
    ...INTERN_SHADOW.lg,
  },
  cardTitle: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary, lineHeight: INTERN_FONT_SIZE.sm * 1.7, marginBottom: INTERN_SPACING.xl },

  successContainer: { alignItems: 'center', paddingVertical: INTERN_SPACING['2xl'] },
  successIcon: { marginBottom: INTERN_SPACING.lg },
  successTitle: { fontSize: INTERN_FONT_SIZE.xl, fontWeight: INTERN_FONT_WEIGHT.bold, color: INTERN_SEMANTIC.textPrimary, marginBottom: INTERN_SPACING.md },
  successDesc: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary, textAlign: 'center', lineHeight: INTERN_FONT_SIZE.sm * 1.7 },
  emailBold: { fontWeight: INTERN_FONT_WEIGHT.semibold, color: INTERN_SEMANTIC.textPrimary },

  loginRow: { flexDirection: 'row', justifyContent: 'center', marginTop: INTERN_SPACING.xl },
  loginHint: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary },
  loginLink: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.primary, fontWeight: INTERN_FONT_WEIGHT.bold },
});
