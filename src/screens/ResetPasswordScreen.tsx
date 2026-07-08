import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  TouchableWithoutFeedback,
} from 'react-native';
import {useForm, Controller} from 'react-hook-form';
import Icon from 'react-native-vector-icons/Ionicons';
import {CustomInput, CustomButton} from '../components';
import {COLORS, SPACING, FONT_SIZES} from '../constants/theme';
import {VALIDATION_MESSAGES} from '../utils/validation';
import {useResetPassword} from '../hooks/useAuth';

interface ResetPasswordFormData {
  password: string;
  confirmPassword: string;
}

const ResetPasswordScreen = ({navigation, route}: any) => {
  const {email, otp} = route.params;
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const resetPasswordMutation = useResetPassword(navigation);

  const {
    control,
    handleSubmit,
    watch,
    formState: {errors},
  } = useForm<ResetPasswordFormData>({
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  });

  const password = watch('password');

  const onSubmit = (data: ResetPasswordFormData) => {
    resetPasswordMutation.mutate({
      email,
      otp,
      password: data.password,
      password_confirmation: data.confirmPassword,
    });
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          bounces={false}>
          
          {/* Back Button */}
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}>
            <Icon name="arrow-back" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>

          {/* Logo */}
          <View style={styles.logoContainer}>
            <Image
              source={require('../assets/logo_inter.png')}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>

          {/* Form Container */}
          <View style={styles.formContainer}>
          <Text style={styles.formTitle}>Reset Password</Text>
          <Text style={styles.subtitle}>
            Create a new password for your account
          </Text>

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
                placeholder="New Password"
                leftIcon={
                  <Icon name="lock-closed-outline" size={20} color={COLORS.textSecondary} />
                }
                rightIcon={
                  <Icon 
                    name={showPassword ? "eye-outline" : "eye-off-outline"} 
                    size={20} 
                    color={COLORS.textSecondary} 
                  />
                }
                onRightIconPress={() => setShowPassword(!showPassword)}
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
                placeholder="Confirm New Password"
                leftIcon={
                  <Icon name="lock-closed-outline" size={20} color={COLORS.textSecondary} />
                }
                rightIcon={
                  <Icon 
                    name={showConfirmPassword ? "eye-outline" : "eye-off-outline"} 
                    size={20} 
                    color={COLORS.textSecondary} 
                  />
                }
                onRightIconPress={() => setShowConfirmPassword(!showConfirmPassword)}
                secureTextEntry={!showConfirmPassword}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.confirmPassword?.message}
              />
            )}
          />

          {/* Password Requirements */}
          <View style={styles.requirementsContainer}>
            <Text style={styles.requirementsTitle}>Password must contain:</Text>
            <Text style={styles.requirementItem}>• At least 8 characters</Text>
          </View>

          {/* Reset Password Button */}
          <CustomButton
            title="Reset Password"
            onPress={handleSubmit(onSubmit)}
            variant="primary"
            size="large"
            style={styles.submitButton}
            loading={resetPasswordMutation.isPending}
            disabled={resetPasswordMutation.isPending}
          />

          {/* Back to Login Link */}
          <View style={styles.loginContainer}>
            <Text style={styles.loginText}>Remember your password? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.loginLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
        </ScrollView>
      </TouchableWithoutFeedback>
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
    paddingHorizontal: SPACING.lg,
    paddingTop: Platform.OS === 'ios' ? SPACING.xl * 2 : SPACING.xl * 2.5,
    paddingBottom: SPACING.xl,
  },
  backButton: {
    marginBottom: SPACING.lg,
    padding: SPACING.xs,
    alignSelf: 'flex-start',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  logo: {
    width: 200,
    height: 60,
  },
  formContainer: {
    marginTop: 0,
  },
  formTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xl,
    lineHeight: 22,
  },
  requirementsContainer: {
    backgroundColor: COLORS.backgroundGray,
    padding: SPACING.md,
    borderRadius: 8,
    marginTop: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  requirementsTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  requirementItem: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  submitButton: {
    marginBottom: SPACING.md,
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  loginText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  loginLink: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary,
    fontWeight: '600',
  },
});

export default ResetPasswordScreen;
