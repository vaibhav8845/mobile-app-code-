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
  firstName: z.string().min(2, 'Enter your first name'),
  lastName: z.string().min(1, 'Enter your last name'),
  email: z.string().email('Enter a valid email'),
  password: z.string()
    .min(8, 'At least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Use uppercase, lowercase, and number'),
  confirmPassword: z.string(),
}).refine(d => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});
type Form = z.infer<typeof schema>;

export default function InternSignupScreen({ navigation }: InternAuthScreenProps<'InternSignup'>) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const signup = useInternAuthStore(s => s.signup);
  const isLoading = useInternAuthStore(s => s.isLoading);
  const addToast = useInternUIStore(s => s.addToast);
  const isCompact = width < 380;
  const isShort = height < 760;

  const { control, handleSubmit, setError, formState: { errors } } = useForm<Form>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: Form) => {
    try {
      const result = await signup({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        password: data.password,
        confirmPassword: data.confirmPassword,
        agreeToTerms: true,
        role: 'CANDIDATE',
      });
      navigation.navigate('InternOTP', { userId: result.userId, email: result.email, mode: 'register' });
    } catch (err: any) {
      const message = String(err?.message ?? 'Registration failed. Please try again.');
      const details = err?.details as Record<string, any> | undefined;
      const fieldError = getSignupFieldError(details);

      if (fieldError) {
        setError(fieldError.field, { type: 'server', message: fieldError.message });
      }

      if (
        message.toLowerCase().includes('already exists') ||
        message.toLowerCase().includes('already use') ||
        message.toLowerCase().includes('already registered')
      ) {
        setError('email', { type: 'server', message: 'This email is already registered. Try a different email.' });
        addToast('This email is already registered. Please use a different email.', 'error');
        return;
      }

      addToast(message, 'error');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: INTERN_SEMANTIC.background }}>
      <StatusBar barStyle="dark-content" backgroundColor={INTERN_SEMANTIC.background} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <LinearGradient
            colors={['#FFF8F6', '#F8ECE8', '#F3E2DC']}
            style={[
              s.hero,
              isCompact && s.heroCompact,
              {
                paddingTop: insets.top + (isShort ? INTERN_SPACING.sm : INTERN_SPACING.xl),
                paddingBottom: isShort ? INTERN_SPACING['2xl'] : INTERN_SPACING['3xl'],
              },
            ]}
          >
            <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
              <Ionicons name="arrow-back" size={22} color={INTERN_SEMANTIC.primary} />
            </TouchableOpacity>
            <Image
              source={require('../../../../assets/logo_inter.png')}
              style={s.heroLogo}
              resizeMode="contain"
            />
            <View style={s.heroChip}>
              <Ionicons name="person-add-outline" size={13} color={INTERN_SEMANTIC.primary} />
              <Text style={s.heroChipText}>Candidate Sign Up</Text>
            </View>
            <Text style={s.heroTitle}>Create candidate account</Text>
            <Text style={s.heroSub}>Sign up as a candidate to apply and track your internship journey</Text>
          </LinearGradient>

          <View style={s.formCard}>
            <View style={s.nameRow}>
              <Controller control={control} name="firstName" render={({ field }) => (
                <InternInput
                  label="First name"
                  placeholder="Rahul"
                  value={field.value ?? ''}
                  onChangeText={field.onChange}
                  autoCapitalize="words"
                  error={errors.firstName?.message}
                  containerStyle={{ flex: 1 }}
                />
              )} />
              <View style={{ width: INTERN_SPACING.md }} />
              <Controller control={control} name="lastName" render={({ field }) => (
                <InternInput
                  label="Last name"
                  placeholder="Sharma"
                  value={field.value ?? ''}
                  onChangeText={field.onChange}
                  autoCapitalize="words"
                  error={errors.lastName?.message}
                  containerStyle={{ flex: 1 }}
                />
              )} />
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
              />
            )} />

            <InternInput
              label="Role"
              value="Candidate"
              onChangeText={() => {}}
              leftIcon="person-circle-outline"
              disabled
              hint="This account type is fixed for internship applications"
            />

            <Controller control={control} name="password" render={({ field }) => (
              <InternInput
                label="Password"
                placeholder="Min. 8 characters"
                value={field.value ?? ''}
                onChangeText={field.onChange}
                secureTextEntry
                leftIcon="lock-closed-outline"
                error={errors.password?.message}
                hint="Use uppercase, lowercase, and numbers for a strong password"
              />
            )} />

            <Controller control={control} name="confirmPassword" render={({ field }) => (
              <InternInput
                label="Confirm password"
                placeholder="Re-enter password"
                value={field.value ?? ''}
                onChangeText={field.onChange}
                secureTextEntry
                leftIcon="checkmark-circle-outline"
                error={errors.confirmPassword?.message}
              />
            )} />

            <Text style={s.terms}>
              By signing up, you agree to our{' '}
              <Text style={s.termsLink}>Terms of Service</Text> and{' '}
              <Text style={s.termsLink}>Privacy Policy</Text>.
            </Text>

            <InternButton
              title="Create Account"
              onPress={handleSubmit(onSubmit)}
              isLoading={isLoading}
              fullWidth
              size="lg"
            />

            <View style={s.loginRow}>
              <Text style={s.loginHint}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('InternLogin')}>
                <Text style={s.loginLink}>Sign in</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  hero: { paddingHorizontal: INTERN_SPACING.xl, paddingBottom: INTERN_SPACING['3xl'] },
  heroCompact: { paddingHorizontal: INTERN_SPACING.lg },
  backBtn: {
    marginBottom: INTERN_SPACING.lg,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: '#F0D0D2',
  },
  heroLogo: {
    width: 190,
    height: 72,
    marginBottom: INTERN_SPACING.sm,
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
  heroTitle: { fontSize: INTERN_FONT_SIZE['2xl'], fontWeight: INTERN_FONT_WEIGHT.extrabold, color: INTERN_SEMANTIC.primary, marginBottom: INTERN_SPACING.xs },
  heroSub: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary, fontWeight: INTERN_FONT_WEIGHT.medium, lineHeight: INTERN_FONT_SIZE.sm * 1.6 },

  formCard: {
    flex: 1, backgroundColor: INTERN_SEMANTIC.surface,
    borderTopLeftRadius: INTERN_RADIUS['2xl'], borderTopRightRadius: INTERN_RADIUS['2xl'],
    marginTop: -INTERN_RADIUS['2xl'],
    padding: INTERN_SPACING.xl, paddingTop: INTERN_SPACING['2xl'],
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
    ...INTERN_SHADOW.lg,
  },
  nameRow: { flexDirection: 'row' },

  terms: { fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.textTertiary, lineHeight: INTERN_FONT_SIZE.xs * 1.7, marginBottom: INTERN_SPACING.lg },
  termsLink: { color: INTERN_SEMANTIC.primary, fontWeight: INTERN_FONT_WEIGHT.semibold },

  loginRow: { flexDirection: 'row', justifyContent: 'center', marginTop: INTERN_SPACING.lg },
  loginHint: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary },
  loginLink: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.primary, fontWeight: INTERN_FONT_WEIGHT.bold },
});

function getSignupFieldError(details?: Record<string, any>):
  { field: keyof Form; message: string } | null {
  if (!details) return null;

  const fieldMap: Array<{ keys: string[]; field: keyof Form }> = [
    { keys: ['firstName', 'first_name'], field: 'firstName' },
    { keys: ['lastName', 'last_name'], field: 'lastName' },
    { keys: ['email'], field: 'email' },
    { keys: ['password'], field: 'password' },
    { keys: ['confirmPassword', 'confirm_password'], field: 'confirmPassword' },
  ];

  for (const entry of fieldMap) {
    for (const key of entry.keys) {
      const message = readDetailMessage(details[key]);
      if (message) {
        return { field: entry.field, message };
      }
    }
  }

  return null;
}

function readDetailMessage(value: any): string | null {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    const first = value.find(item => typeof item === 'string' && item.trim());
    return first ?? null;
  }
  return null;
}
