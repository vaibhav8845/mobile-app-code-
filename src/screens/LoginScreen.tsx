import React, {useCallback, useEffect, useMemo, useState} from 'react';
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
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {Controller, useForm} from 'react-hook-form';
import Toast from 'react-native-toast-message';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  GoogleSignin,
  isErrorWithCode,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import appleAuth, {
  AppleButton,
} from '@invertase/react-native-apple-authentication';
import LinkedInModal from 'react-native-linkedin-oauth2';
import {
  CustomButton,
  CustomCheckbox,
  CustomInput,
  SocialButton,
} from '../components';
import {COLORS, FONT_SIZES, SPACING} from '../constants/theme';
import {
  getGoogleSetupMismatchMessage,
  getGoogleSigninConfig,
} from '../config/googleAuth';
import {
  useAppleLogin,
  useGoogleLogin,
  useLinkedInLogin,
  useLogin,
} from '../hooks/useAuth';
import {LoginFormData, RootStackParamList} from '../types';
import {validateEmail, VALIDATION_MESSAGES} from '../utils/validation';

const LINKEDIN_CLIENT_ID = '775794o8w3d5bs';
const LINKEDIN_CLIENT_SECRET = 'U3iomqXo2PK5SQyr';
const LINKEDIN_REDIRECT_URL = 'https://www.interviewaxis.com/callback/linkedin';

type LoginScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

const MailIcon = React.memo(() => (
  <Icon name="mail-outline" size={20} color={COLORS.textSecondary} />
));

const LockIcon = React.memo(() => (
  <Icon name="lock-closed-outline" size={20} color={COLORS.textSecondary} />
));

const EyeIcon = React.memo(({visible}: {visible: boolean}) => (
  <Icon
    name={visible ? 'eye-outline' : 'eye-off-outline'}
    size={20}
    color={COLORS.textSecondary}
  />
));

const LoginScreen = () => {
  const navigation = useNavigation<LoginScreenNavigationProp>();
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [linkedInModalVisible, setLinkedInModalVisible] = useState(false);

  const loginMutation = useLogin();
  const googleLoginMutation = useGoogleLogin();
  const linkedInLoginMutation = useLinkedInLogin();
  const appleLoginMutation = useAppleLogin();

  useEffect(() => {
    GoogleSignin.configure(getGoogleSigninConfig());
  }, []);

  const {
    control,
    handleSubmit,
    formState: {errors},
  } = useForm<LoginFormData>({
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
  });

  const mailIcon = useMemo(() => <MailIcon />, []);
  const lockIcon = useMemo(() => <LockIcon />, []);
  const eyeIcon = useMemo(
    () => <EyeIcon visible={showPassword} />,
    [showPassword],
  );

  const toggleShowPassword = useCallback(() => {
    setShowPassword(previous => !previous);
  }, []);

  const handleRememberMe = useCallback((checked: boolean) => {
    setRememberMe(checked);
  }, []);

  const onSubmit = useCallback(
    (data: LoginFormData) => {
      loginMutation.mutate({
        email: data.email.trim(),
        password: data.password,
        plainPassword: data.password,
      });
    },
    [loginMutation],
  );

  const handleGoogleLogin = useCallback(async () => {
    try {
      await GoogleSignin.hasPlayServices();
      const response = await GoogleSignin.signIn();

      if (response.type !== 'success' || !response.data?.user) {
        return;
      }

      const {user} = response.data;

      googleLoginMutation.mutate({
        google_id: user.id,
        name: user.name || '',
        email: user.email,
        avatar: user.photo || '',
      });
    } catch (error) {
      if (isErrorWithCode(error)) {
        switch (error.code) {
          case statusCodes.SIGN_IN_CANCELLED:
            Toast.show({
              type: 'info',
              text1: 'Sign In Cancelled',
              text2: 'You cancelled the sign in process',
            });
            return;
          case statusCodes.IN_PROGRESS:
            Toast.show({
              type: 'info',
              text1: 'Sign In In Progress',
              text2: 'Sign in is already in progress',
            });
            return;
          case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
            Toast.show({
              type: 'error',
              text1: 'Play Services Error',
              text2: 'Google Play Services is not available',
            });
            return;
          default:
            Toast.show({
              type: 'error',
              text1: 'Google Sign In Error',
              text2:
                String(error.code) === '10' ||
                String(error.message).includes('DEVELOPER_ERROR')
                  ? getGoogleSetupMismatchMessage()
                  : error.message || 'An unknown error occurred',
            });
            return;
        }
      }

      Toast.show({
        type: 'error',
        text1: 'Google Sign In Error',
        text2: 'An unexpected error occurred',
      });
    }
  }, [googleLoginMutation]);

  const handleLinkedInLogin = useCallback(() => {
    setLinkedInModalVisible(true);
  }, []);

  const handleLinkedInSuccess = useCallback(
    (user: any) => {
      try {
        setLinkedInModalVisible(false);

        linkedInLoginMutation.mutate({
          linkedin_id: user.sub || user.id || '',
          name:
            user.name ||
            `${user.given_name || ''} ${user.family_name || ''}`.trim(),
          email: user.email || '',
          avatar: user.picture || '',
        });
      } catch (_error) {
        Toast.show({
          type: 'error',
          text1: 'LinkedIn Login Error',
          text2: 'Failed to process profile information',
        });
      }
    },
    [linkedInLoginMutation],
  );

  const handleLinkedInError = useCallback((error: any) => {
    setLinkedInModalVisible(false);
    Toast.show({
      type: 'error',
      text1: 'LinkedIn Login Error',
      text2: error?.message || 'An error occurred during LinkedIn login',
    });
  }, []);

  const handleAppleLogin = useCallback(async () => {
    try {
      const appleAuthRequestResponse = await appleAuth.performRequest({
        requestedOperation: appleAuth.Operation.LOGIN,
        requestedScopes: [appleAuth.Scope.EMAIL, appleAuth.Scope.FULL_NAME],
      });

      const credentialState = await appleAuth.getCredentialStateForUser(
        appleAuthRequestResponse.user,
      );

      if (credentialState !== appleAuth.State.AUTHORIZED) {
        return;
      }

      const {email, fullName, identityToken, user} = appleAuthRequestResponse;

      if (!identityToken) {
        Toast.show({
          type: 'error',
          text1: 'Apple Sign In Error',
          text2: 'Identity token not received from Apple',
        });
        return;
      }

      appleLoginMutation.mutate({
        apple_id: user,
        name: fullName
          ? `${fullName.givenName || ''} ${fullName.familyName || ''}`.trim()
          : '',
        email: email || '',
        identityToken,
      });
    } catch (error: any) {
      if (error.code === appleAuth.Error.CANCELED) {
        Toast.show({
          type: 'info',
          text1: 'Sign In Cancelled',
          text2: 'You cancelled the Apple sign in process',
        });
        return;
      }

      Toast.show({
        type: 'error',
        text1: 'Apple Sign In Error',
        text2: error.message || 'An error occurred during Apple login',
      });
    }
  }, [appleLoginMutation]);

  const isSubmitting =
    loginMutation.isPending ||
    googleLoginMutation.isPending ||
    linkedInLoginMutation.isPending ||
    appleLoginMutation.isPending;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bounces={false}>
        <View style={styles.logoContainer}>
          <Image
            source={require('../assets/logo_inter.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <View style={styles.formContainer}>
          <Text style={styles.formTitle}>Sign Into Your Account</Text>

          <Controller
            control={control}
            name="email"
            rules={{
              required: VALIDATION_MESSAGES.email.required,
              validate: value =>
                validateEmail(value) || VALIDATION_MESSAGES.email.invalid,
            }}
            render={({field: {onBlur, onChange, value}}) => (
              <CustomInput
                placeholder="Email"
                leftIcon={mailIcon}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.email?.message}
              />
            )}
          />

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
            render={({field: {onBlur, onChange, value}}) => (
              <CustomInput
                placeholder="Password"
                leftIcon={lockIcon}
                rightIcon={eyeIcon}
                onRightIconPress={toggleShowPassword}
                secureTextEntry={!showPassword}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.password?.message}
              />
            )}
          />

          <View style={styles.optionsContainer}>
            <CustomCheckbox
              checked={rememberMe}
              onChange={handleRememberMe}
              label="Remember me"
            />
            <TouchableOpacity
              onPress={() => navigation.navigate('ForgotPassword')}>
              <Text style={styles.forgotPassword}>Forgot Password?</Text>
            </TouchableOpacity>
          </View>

          <CustomButton
            title="Sign In"
            onPress={handleSubmit(onSubmit)}
            variant="primary"
            size="large"
            style={styles.signInButton}
            loading={loginMutation.isPending}
            disabled={isSubmitting}
          />

          <View style={styles.dividerContainer}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>Or sign in with</Text>
            <View style={styles.divider} />
          </View>

          <View style={styles.socialButtonsContainer}>
            <SocialButton
              provider="google"
              onPress={handleGoogleLogin}
              style={styles.socialButton}
            />
            {Platform.OS === 'ios' && (
              <AppleButton
                buttonStyle={AppleButton.Style.WHITE_OUTLINE}
                buttonType={AppleButton.Type.SIGN_IN}
                style={[styles.socialButton, styles.appleButton]}
                onPress={handleAppleLogin}
              />
            )}
            <SocialButton
              provider="linkedin"
              onPress={handleLinkedInLogin}
              style={styles.socialButton}
            />
          </View>

          {linkedInModalVisible && (
            <LinkedInModal
              isVisible={linkedInModalVisible}
              clientId={LINKEDIN_CLIENT_ID}
              clientSecret={LINKEDIN_CLIENT_SECRET}
              redirectUri={LINKEDIN_REDIRECT_URL}
              scope="openid profile email"
              onSuccess={handleLinkedInSuccess}
              onError={handleLinkedInError}
              onClose={() => setLinkedInModalVisible(false)}
              closeOnSuccess
            />
          )}

          <View style={styles.signUpContainer}>
            <Text style={styles.signUpText}>New User? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
              <Text style={styles.signUpLink}>Create an Account</Text>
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
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.md,
  },
  logoContainer: {
    alignItems: 'center',
    marginTop: SPACING.sm,
    marginBottom: SPACING.xl,
  },
  logo: {
    width: 200,
    height: 60,
  },
  formContainer: {
    marginTop: SPACING.sm,
  },
  formTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SPACING.lg,
  },
  optionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: SPACING.lg,
  },
  forgotPassword: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '600',
  },
  signInButton: {
    marginBottom: SPACING.md,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: SPACING.md,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.divider,
  },
  dividerText: {
    marginHorizontal: SPACING.md,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  socialButtonsContainer: {
    flexDirection: 'column',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  socialButton: {
    width: '100%',
  },
  appleButton: {
    height: 50,
  },
  signUpContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  signUpText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  signUpLink: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary,
    fontWeight: '600',
  },
});

export default LoginScreen;
