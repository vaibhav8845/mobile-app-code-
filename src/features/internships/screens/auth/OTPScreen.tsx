import React, { useRef, useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  StatusBar, KeyboardAvoidingView, Platform, Animated,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from '../../utils/haptics';
import { useInternAuthStore } from '../../store/auth.store';
import { useInternUIStore } from '../../store/ui.store';
import { InternButton } from '../../components/ui/Button';
import {
  INTERN_SEMANTIC, INTERN_COLORS, INTERN_FONT_SIZE, INTERN_FONT_WEIGHT,
  INTERN_SPACING, INTERN_RADIUS, INTERN_SHADOW,
} from '../../constants/ui.constants';
import type { InternAuthScreenProps } from '../../navigation/types';

const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;

export default function InternOTPScreen({ navigation, route }: InternAuthScreenProps<'InternOTP'>) {
  const { userId, email } = route.params;
  const insets = useSafeAreaInsets();

  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [countdown, setCountdown] = useState(RESEND_SECONDS);
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef<(TextInput | null)[]>([]);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const verifyEmail = useInternAuthStore(s => s.verifyEmail);
  const resendOtp = useInternAuthStore(s => s.resendOtp);
  const isLoading = useInternAuthStore(s => s.isLoading);
  const addToast = useInternUIStore(s => s.addToast);

  useEffect(() => {
    if (countdown <= 0) { setCanResend(true); return; }
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const shake = () => {
    Haptics.notificationAsync().catch(() => {});
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const handleChange = (text: string, index: number) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    if (!cleaned && text) return;

    const next = [...otp];
    next[index] = cleaned.slice(-1);
    setOtp(next);

    if (cleaned && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
    if (next.every(d => d !== '') && next.join('').length === OTP_LENGTH) {
      handleVerify(next.join(''));
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (code?: string) => {
    const otpCode = code ?? otp.join('');
    if (otpCode.length < OTP_LENGTH) { shake(); addToast('Enter all 6 digits', 'error'); return; }

    try {
      await verifyEmail({ userId, otp: otpCode });
    } catch (err: any) {
      shake();
      setOtp(Array(OTP_LENGTH).fill(''));
      inputRefs.current[0]?.focus();
      addToast(err?.message ?? 'Invalid OTP. Please try again.', 'error');
    }
  };

  const handleResend = async () => {
    if (!canResend) return;
    try {
      await resendOtp(email);
      setCountdown(RESEND_SECONDS);
      setCanResend(false);
      addToast('New OTP sent to your email', 'success');
    } catch {
      addToast('Failed to resend OTP', 'error');
    }
  };

  const filled = otp.filter(d => d !== '').length;

  return (
    <View style={{ flex: 1, backgroundColor: INTERN_SEMANTIC.gradientHero[0] }}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <LinearGradient
          colors={[...INTERN_SEMANTIC.gradientHero]}
          style={[s.hero, { paddingTop: insets.top + INTERN_SPACING.xl }]}
        >
          <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
            <Text style={s.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={s.heroTitle}>Verify your email</Text>
          <Text style={s.heroSub}>
            We sent a 6-digit code to{'\n'}
            <Text style={s.emailHighlight}>{email}</Text>
          </Text>
        </LinearGradient>

        <View style={s.card}>
          <Text style={s.cardTitle}>Enter verification code</Text>

          <Animated.View style={[s.otpRow, { transform: [{ translateX: shakeAnim }] }]}>
            {Array(OTP_LENGTH).fill(0).map((_, i) => (
              <TextInput
                key={i}
                ref={r => { inputRefs.current[i] = r; }}
                style={[s.otpBox, otp[i] ? s.otpBoxFilled : undefined]}
                value={otp[i]}
                onChangeText={t => handleChange(t, i)}
                onKeyPress={e => handleKeyPress(e, i)}
                keyboardType="number-pad"
                maxLength={1}
                selectTextOnFocus
                caretHidden
              />
            ))}
          </Animated.View>

          <Text style={s.progress}>{filled}/{OTP_LENGTH} digits entered</Text>

          <InternButton
            title="Verify Email"
            onPress={() => handleVerify()}
            isLoading={isLoading}
            disabled={filled < OTP_LENGTH}
            fullWidth
            size="lg"
            style={{ marginTop: INTERN_SPACING.xl }}
          />

          <View style={s.resendRow}>
            <Text style={s.resendHint}>Didn't receive the code?  </Text>
            {canResend ? (
              <TouchableOpacity onPress={handleResend}>
                <Text style={s.resendLink}>Resend OTP</Text>
              </TouchableOpacity>
            ) : (
              <Text style={s.resendTimer}>Resend in {countdown}s</Text>
            )}
          </View>

          <Text style={s.spamHint}>Check your spam/junk folder if you don't see it.</Text>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  hero: { paddingHorizontal: INTERN_SPACING.xl, paddingBottom: INTERN_SPACING['3xl'] },
  backBtn: { marginBottom: INTERN_SPACING.lg, width: 40, height: 40, justifyContent: 'center' },
  backIcon: { fontSize: INTERN_FONT_SIZE.xl, color: '#fff' },
  heroTitle: { fontSize: INTERN_FONT_SIZE['2xl'], fontWeight: INTERN_FONT_WEIGHT.extrabold, color: '#fff', marginBottom: INTERN_SPACING.sm },
  heroSub: { fontSize: INTERN_FONT_SIZE.sm, color: 'rgba(255,255,255,0.65)', lineHeight: INTERN_FONT_SIZE.sm * 1.7 },
  emailHighlight: { color: '#fff', fontWeight: INTERN_FONT_WEIGHT.semibold },

  card: {
    flex: 1, backgroundColor: INTERN_SEMANTIC.background,
    borderTopLeftRadius: INTERN_RADIUS['2xl'], borderTopRightRadius: INTERN_RADIUS['2xl'],
    marginTop: -INTERN_RADIUS['2xl'],
    padding: INTERN_SPACING.xl, paddingTop: INTERN_SPACING['2xl'],
    ...INTERN_SHADOW.lg,
  },
  cardTitle: { fontSize: INTERN_FONT_SIZE.md, fontWeight: INTERN_FONT_WEIGHT.semibold, color: INTERN_SEMANTIC.textPrimary, marginBottom: INTERN_SPACING['2xl'] },

  otpRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: INTERN_SPACING.sm },
  otpBox: {
    width: 48, height: 60,
    borderWidth: 2, borderColor: INTERN_SEMANTIC.border, borderRadius: INTERN_RADIUS.md,
    textAlign: 'center', fontSize: INTERN_FONT_SIZE.xl, fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.textPrimary, backgroundColor: INTERN_SEMANTIC.surface,
  },
  otpBoxFilled: { borderColor: INTERN_SEMANTIC.primary, backgroundColor: INTERN_COLORS.navy[50] },

  progress: { fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.textTertiary, textAlign: 'center' },

  resendRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: INTERN_SPACING.xl },
  resendHint: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary },
  resendLink: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.primary, fontWeight: INTERN_FONT_WEIGHT.bold },
  resendTimer: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textTertiary, fontWeight: INTERN_FONT_WEIGHT.medium },
  spamHint: { fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.textTertiary, textAlign: 'center', marginTop: INTERN_SPACING.md },
});
