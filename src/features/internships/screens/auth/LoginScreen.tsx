import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Image,
  KeyboardAvoidingView, Platform, ScrollView, StatusBar, useWindowDimensions,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useInternAuthStore } from '../../store/auth.store';
import { useInternUIStore } from '../../store/ui.store';
import { InternButton } from '../../components/ui/Button';
import { InternInput } from '../../components/ui/Input';
import {
  INTERN_SEMANTIC, INTERN_FONT_SIZE, INTERN_FONT_WEIGHT, INTERN_SPACING,
  INTERN_RADIUS, INTERN_SHADOW,
} from '../../constants/ui.constants';
import type { InternAuthScreenProps } from '../../navigation/types';

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});
type Form = z.infer<typeof schema>;

export default function InternLoginScreen({ navigation }: InternAuthScreenProps<'InternLogin'>) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const login = useInternAuthStore(s => s.login);
  const isLoading = useInternAuthStore(s => s.isLoading);
  const addToast = useInternUIStore(s => s.addToast);
  const isCompact = width < 380;
  const isShort = height < 760;

  const { control, handleSubmit, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: Form) => {
    try {
      await login(data.email, data.password);
    } catch (err: any) {
      addToast(err?.message ?? 'Login failed. Please check your credentials.', 'error');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: INTERN_SEMANTIC.background }}>
      <StatusBar barStyle="dark-content" backgroundColor={INTERN_SEMANTIC.background} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[
            s.scrollContent,
            { minHeight: height, paddingBottom: Math.max(insets.bottom, INTERN_SPACING.xl) },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <LinearGradient
            colors={['#FFF8F6', '#F8ECE8', '#F3E2DC']}
            style={[
              s.hero,
              isCompact && s.heroCompact,
              {
                paddingTop: insets.top + (isShort ? INTERN_SPACING.xs : INTERN_SPACING.sm),
                paddingBottom: isShort ? INTERN_SPACING['2xl'] : INTERN_SPACING['3xl'] + INTERN_SPACING.sm,
              },
            ]}
          >
            <View style={s.heroTop}>
              <Image
                source={require('../../../../assets/logo_inter.png')}
                style={s.heroLogo}
                resizeMode="contain"
              />
            </View>
            <View style={s.heroChip}>
              <Ionicons name="shield-checkmark-outline" size={13} color={INTERN_SEMANTIC.primary} />
              <Text style={s.heroChipText}>Candidate Access</Text>
            </View>
            <Text style={[s.heroTitle, isCompact && s.heroTitleCompact]}>Welcome back</Text>
            <Text style={[s.heroSub, isCompact && s.heroSubCompact]}>
              Sign in to continue your internship journey with your candidate account.
            </Text>
          </LinearGradient>

          <View style={[s.formCard, isCompact && s.formCardCompact]}>
            <View style={s.formIntro}>
              <Text style={s.formTitle}>Sign In</Text>
              <Text style={s.formSubtext}>
                Use your internship account details to access applications, profile, and saved jobs.
              </Text>
            </View>

            <View style={[s.infoRow, isCompact && s.infoRowCompact]}>
              <View style={s.infoPill}>
                <Ionicons name="briefcase-outline" size={14} color={INTERN_SEMANTIC.primary} />
                <Text style={s.infoPillText}>Jobs</Text>
              </View>
              <View style={s.infoPill}>
                <Ionicons name="bookmark-outline" size={14} color={INTERN_SEMANTIC.primary} />
                <Text style={s.infoPillText}>Saved</Text>
              </View>
              <View style={s.infoPill}>
                <Ionicons name="person-outline" size={14} color={INTERN_SEMANTIC.primary} />
                <Text style={s.infoPillText}>Profile</Text>
              </View>
            </View>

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
                returnKeyType="next"
              />
            )} />

            <Controller control={control} name="password" render={({ field }) => (
              <InternInput
                label="Password"
                placeholder="Enter your password"
                value={field.value ?? ''}
                onChangeText={field.onChange}
                secureTextEntry
                leftIcon="lock-closed-outline"
                error={errors.password?.message}
                returnKeyType="done"
                onSubmitEditing={handleSubmit(onSubmit)}
              />
            )} />

            <TouchableOpacity
              onPress={() => navigation.navigate('InternForgotPassword')}
              style={s.forgotWrap}
            >
              <Text style={s.forgotLink}>Forgot password?</Text>
            </TouchableOpacity>

            <InternButton
              title="Sign In"
              onPress={handleSubmit(onSubmit)}
              isLoading={isLoading}
              fullWidth
              size="lg"
            />

            <View style={s.signupRow}>
              <Text style={s.signupHint}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('InternSignup')}>
                <Text style={s.signupLink}>Create one</Text>
              </TouchableOpacity>
            </View>

            <View style={s.bottomNote}>
              <Ionicons name="shield-checkmark-outline" size={14} color={INTERN_SEMANTIC.textTertiary} />
              <Text style={s.bottomNoteText}>Candidate-only secure sign in</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
  },
  hero: {
    paddingHorizontal: INTERN_SPACING.xl,
    alignItems: 'flex-start',
  },
  heroCompact: {
    paddingHorizontal: INTERN_SPACING.lg,
  },
  heroTop: {
    width: '100%',
    alignItems: 'flex-start',
    marginBottom: 0,
  },
  heroLogo: {
    width: 190,
    height: 72,
    alignSelf: 'flex-start',
    marginBottom: 0,
  },
  heroChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: INTERN_SPACING.sm,
    paddingVertical: 7,
    borderRadius: INTERN_RADIUS.full,
    backgroundColor: '#FFF0F0',
    borderWidth: 1,
    borderColor: '#F0D0D2',
    alignSelf: 'flex-start',
    marginBottom: INTERN_SPACING.sm,
  },
  heroChipText: {
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.primary,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
  },
  heroTitle: { fontSize: INTERN_FONT_SIZE['3xl'], fontWeight: INTERN_FONT_WEIGHT.extrabold, color: INTERN_SEMANTIC.primary, marginBottom: 4 },
  heroSub: {
    maxWidth: 320,
    fontSize: INTERN_FONT_SIZE.base,
    color: INTERN_SEMANTIC.textSecondary,
    fontWeight: INTERN_FONT_WEIGHT.medium,
    lineHeight: INTERN_FONT_SIZE.base * 1.55,
  },
  heroTitleCompact: {
    fontSize: INTERN_FONT_SIZE['2xl'],
  },
  heroSubCompact: {
    maxWidth: '100%',
    fontSize: INTERN_FONT_SIZE.sm,
    lineHeight: INTERN_FONT_SIZE.sm * 1.6,
  },

  formCard: {
    flex: 1,
    backgroundColor: INTERN_SEMANTIC.surface,
    borderTopLeftRadius: INTERN_RADIUS['2xl'],
    borderTopRightRadius: INTERN_RADIUS['2xl'],
    marginTop: -INTERN_RADIUS['2xl'],
    padding: INTERN_SPACING.xl,
    paddingTop: INTERN_SPACING['2xl'],
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
    ...INTERN_SHADOW.lg,
  },
  formCardCompact: {
    paddingHorizontal: INTERN_SPACING.lg,
    paddingTop: INTERN_SPACING.xl,
  },
  formIntro: {
    marginBottom: INTERN_SPACING.lg,
  },
  formTitle: {
    fontSize: INTERN_FONT_SIZE.xl,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.textPrimary,
  },
  formSubtext: {
    marginTop: INTERN_SPACING.xs,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textSecondary,
    lineHeight: INTERN_FONT_SIZE.sm * 1.5,
  },
  infoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: INTERN_SPACING.sm,
    marginBottom: INTERN_SPACING.lg,
  },
  infoRowCompact: {
    gap: INTERN_SPACING.xs,
  },
  infoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: INTERN_SPACING.md,
    paddingVertical: INTERN_SPACING.sm,
    borderRadius: INTERN_RADIUS.full,
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: '#F0D0D2',
  },
  infoPillText: {
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textPrimary,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
  },

  forgotLink: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.primary, fontWeight: INTERN_FONT_WEIGHT.semibold },
  forgotWrap: {
    alignSelf: 'flex-end',
    marginTop: -INTERN_SPACING.sm,
    marginBottom: INTERN_SPACING.xl,
  },

  signupRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: INTERN_SPACING.lg,
  },
  signupHint: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary },
  signupLink: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.primary, fontWeight: INTERN_FONT_WEIGHT.bold },
  bottomNote: {
    marginTop: INTERN_SPACING.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  bottomNoteText: {
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textTertiary,
    fontWeight: INTERN_FONT_WEIGHT.medium,
  },
});
