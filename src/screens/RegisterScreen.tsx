import React, {useState, useMemo, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {useForm, Controller} from 'react-hook-form';
import Toast from 'react-native-toast-message';
import Icon from 'react-native-vector-icons/Ionicons';
import {CustomInput, CustomButton, CustomCheckbox} from '../components';
import {COLORS, SPACING, FONT_SIZES} from '../constants/theme';
import {RegisterFormData} from '../types';
import {
  validateEmail,
  validateFullName,
  VALIDATION_MESSAGES,
} from '../utils/validation';
import {useRegister} from '../hooks/useAuth';

// Memoized icon components to prevent unnecessary re-renders
const PersonIcon = React.memo(() => (
  <Icon name="person-outline" size={20} color={COLORS.textSecondary} />
));
const MailIcon = React.memo(() => (
  <Icon name="mail-outline" size={20} color={COLORS.textSecondary} />
));
const LockIcon = React.memo(() => (
  <Icon name="lock-closed-outline" size={20} color={COLORS.textSecondary} />
));
const EyeIcon = React.memo(({visible}: {visible: boolean}) => (
  <Icon 
    name={visible ? "eye-outline" : "eye-off-outline"} 
    size={20} 
    color={COLORS.textSecondary} 
  />
));

const RegisterScreen = ({navigation}: any) => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeToTerms, setAgreeToTerms] = useState(false);

  const {
    control,
    handleSubmit,
    formState: {errors},
    watch,
    reset,
  } = useForm<RegisterFormData>({
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      agreeToTerms: false,
    },
  });

  // Reset form callback for after successful registration
  const resetForm = useCallback(() => {
    reset();
    setAgreeToTerms(false);
    setShowPassword(false);
    setShowConfirmPassword(false);
  }, [reset]);

  const registerMutation = useRegister(navigation, resetForm);

  const password = watch('password');

  // Memoized handlers to prevent unnecessary re-renders
  const toggleShowPassword = useCallback(() => {
    setShowPassword(prev => !prev);
  }, []);

  const toggleShowConfirmPassword = useCallback(() => {
    setShowConfirmPassword(prev => !prev);
  }, []);

  const handleAgreeToTerms = useCallback((checked: boolean) => {
    setAgreeToTerms(checked);
  }, []);

  // Memoized icon instances
  const personIcon = useMemo(() => <PersonIcon />, []);
  const mailIcon = useMemo(() => <MailIcon />, []);
  const lockIcon = useMemo(() => <LockIcon />, []);
  const passwordEyeIcon = useMemo(() => <EyeIcon visible={showPassword} />, [showPassword]);
  const confirmPasswordEyeIcon = useMemo(() => <EyeIcon visible={showConfirmPassword} />, [showConfirmPassword]);

  const onSubmit = useCallback((data: RegisterFormData) => {
    if (!agreeToTerms) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: VALIDATION_MESSAGES.terms.required,
      });
      return;
    }

    // Map form data to API request format
    registerMutation.mutate({
      name: data.fullName,
      email: data.email,
      password: data.password,
      password_confirmation: data.password,
    });
  }, [agreeToTerms, registerMutation]);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        removeClippedSubviews={Platform.OS === 'android'}
        bounces={false}>
        {/* Header */}
        <View style={styles.headerContainer}>
          <Image
            source={require('../assets/logo_inter.png')}
            style={styles.logo}
            resizeMode="contain"
          />
         
        </View>

        {/* Title */}
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Sign up</Text>
        </View>

        {/* Sign Up Form */}
        <View style={styles.formContainer}>
          {/* Full Name Input */}
          <Controller
            control={control}
            name="fullName"
            rules={{
              required: VALIDATION_MESSAGES.fullName.required,
              validate: value =>
                validateFullName(value) ||
                VALIDATION_MESSAGES.fullName.minLength,
            }}
            render={({field: {onChange, onBlur, value}}) => (
              <CustomInput
                placeholder="Enter your Full Name"
                leftIcon={personIcon}
                autoCapitalize="words"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.fullName?.message}
              />
            )}
          />

          {/* Email Input */}
          <Controller
            control={control}
            name="email"
            rules={{
              required: VALIDATION_MESSAGES.email.required,
              validate: value =>
                validateEmail(value) || VALIDATION_MESSAGES.email.invalid,
            }}
            render={({field: {onChange, onBlur, value}}) => (
              <CustomInput
                placeholder="Enter your email address"
                leftIcon={mailIcon}
                keyboardType="email-address"
                autoCapitalize="none"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.email?.message}
              />
            )}
          />

          {/* Password Input */}
          <Controller
            control={control}
            name="password"
            rules={{
              required: VALIDATION_MESSAGES.password.required,
              minLength: {
                value: 8,
                message: VALIDATION_MESSAGES.password.minLength,
              },
            }}
            render={({field: {onChange, onBlur, value}}) => (
              <CustomInput
                placeholder="Enter your password"
                leftIcon={lockIcon}
                rightIcon={passwordEyeIcon}
                onRightIconPress={toggleShowPassword}
                secureTextEntry={!showPassword}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.password?.message}
              />
            )}
          />

          {/* Confirm Password Input */}
          <Controller
            control={control}
            name="confirmPassword"
            rules={{
              required: 'Please confirm your password',
              validate: value =>
                value === password || 'Passwords do not match',
            }}
            render={({field: {onChange, onBlur, value}}) => (
              <CustomInput
                placeholder="Confirm your password"
                leftIcon={lockIcon}
                rightIcon={confirmPasswordEyeIcon}
                onRightIconPress={toggleShowConfirmPassword}
                secureTextEntry={!showConfirmPassword}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.confirmPassword?.message}
              />
            )}
          />

          {/* Terms and Conditions */}
          <View style={styles.termsContainer}>
            <CustomCheckbox
              checked={agreeToTerms}
              onChange={handleAgreeToTerms}
            />
            <View style={styles.termsTextContainer}>
              <Text style={styles.termsText}>I agree to the </Text>
              <TouchableOpacity>
                <Text style={styles.termsLink}>Terms of Service</Text>
              </TouchableOpacity>
              <Text style={styles.termsText}> and </Text>
              <TouchableOpacity>
                <Text style={styles.termsLink}>Privacy Policy</Text>
              </TouchableOpacity>
              <Text style={styles.termsText}>.</Text>
            </View>
          </View>

          {/* Create Account Button */}
          <CustomButton
            title="Create Account"
            onPress={handleSubmit(onSubmit)}
            variant="primary"
            size="large"
            style={styles.createAccountButton}
            loading={registerMutation.isPending}
            disabled={registerMutation.isPending}
          />

          {/* Sign In Link */}
          <View style={styles.signInContainer}>
            <Text style={styles.signInText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.signInLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  logo: {
    width: 200,
    height: 60,
  },
  backButton: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
  },
  backButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary,
    fontWeight: '600',
  },
  titleContainer: {
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  formContainer: {
    marginTop: SPACING.sm,
  },
  passwordStrengthContainer: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
    marginTop: -SPACING.xs,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    backgroundColor: COLORS.divider,
    borderRadius: 2,
  },
  termsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginVertical: SPACING.lg,
  },
  termsTextContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    flex: 1,
    alignItems: 'center',
  },
  termsText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  termsLink: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '600',
  },
  createAccountButton: {
    marginBottom: SPACING.md,
  },
  signInContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  signInText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  signInLink: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary,
    fontWeight: '600',
  },
});

export default RegisterScreen;
