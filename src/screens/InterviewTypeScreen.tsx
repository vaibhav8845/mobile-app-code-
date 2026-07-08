import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  ToastAndroid,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../constants/theme';
import {useAppSelector, useAppDispatch} from '../store/hooks';
import {updateUser} from '../store/authSlice';
import {apiService} from '../services/api';
import BackButton from '../components/BackButton';

const InterviewTypeScreen = ({navigation}: {navigation?: any} = {}) => {
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const {user, token} = useAppSelector(state => state.auth);

  const [loading, setLoading] = useState(false);
  const [loadingType, setLoadingType] = useState<
    'default' | 'custom' | null
  >(null);

  const showToast = (message: string) => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(message, ToastAndroid.SHORT);
    } else {
      Alert.alert(message);
    }
  };

  const handlePress = async (type: 'default' | 'custom') => {
    const limitKey =
      type === 'default' ? 'default_interview' : 'custom_interview';

    const limit = user ? Number(user[limitKey]) || 0 : 0;
    const masterCredits = user ? Number(user.credits) || 0 : 0;

    if (limit <= 0 && masterCredits <= 0) {
      Alert.alert(
        'No Interview Credits',
        `You have used all your ${
          type === 'default' ? 'Default' : 'Custom'
        } Interview attempts.`,
        [
          {text: 'Cancel', style: 'cancel'},
          {
            text: 'View Plans',
            onPress: () =>
              navigation?.navigate('MainTabs', {
                screen: 'Subscription',
              }),
          },
        ],
      );
      return;
    }

    try {
      setLoading(true);
      setLoadingType(type);

      if (token) {
        const actionType =
          type === 'default'
            ? 'default_interview'
            : 'custom_interview';

        const deductResponse = await apiService.checkCredits(
          token,
          actionType,
        );

        if (
          deductResponse.status === 200 ||
          deductResponse.status === 201
        ) {
          const profileResp: any =
            await apiService.getUserProfile(token);

          if (profileResp?.data) {
            dispatch(
              updateUser({
                ...profileResp.data,
                credits: String(
                  profileResp.data.credits || '0',
                ),
                default_interview:
                  profileResp.data.default_interview ?? 0,
                custom_interview:
                  profileResp.data.custom_interview ?? 0,
                resume_builder:
                  profileResp.data.resume_builder ?? 0,
                resume_modifier:
                  profileResp.data.resume_modifier ?? 0,
                resume_transform:
                  profileResp.data.resume_transform ?? 0,
                quiz_game:
                  profileResp.data.quiz_game ?? 0,
              }),
            );
          }

          if (type === 'default') {
            navigation?.navigate('InterviewDomain');
          } else {
            navigation?.navigate('InterviewDomain', {
              fromCustom: true,
            });
          }
        } else {
          showToast(
            deductResponse.message ||
              'Failed to deduct credits',
          );
        }
      }
    } catch (e) {
      showToast('Something went wrong');
    } finally {
      setLoading(false);
      setLoadingType(null);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, {paddingTop: insets.top + 10}]}>
        <BackButton style={styles.backButton} />
        <Text style={styles.headerTitle}>
          Interview Type
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: SPACING.md,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}>

        {/* Card 1 */}
        <View style={[styles.card, styles.primaryCard]}>
          <Image
            source={require('../assets/option_interview.png')}
            style={styles.icon}
          />

          <Text style={styles.cardTitle}>
            Default Interview
          </Text>

          <Text style={styles.cardText}>
            Select up to 3 technologies you want
            to focus on, choose your experience
            level, and start your AI-driven mock
            interview.
          </Text>

          <Text style={styles.cardParagraph}>
            Gain insights and improve your
            performance instantly!
          </Text>

          <TouchableOpacity
            style={styles.cta}
            onPress={() =>
              !loading && handlePress('default')
            }
            disabled={loading}>
            {loadingType === 'default' ? (
              <ActivityIndicator
                color="#fff"
                size="small"
              />
            ) : (
              <Text style={styles.ctaText}>
                Click Here
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Card 2 */}
        <View style={styles.card}>
          <Image
            source={require('../assets/option_resume.png')}
            style={styles.icon}
          />

          <Text style={styles.cardTitle}>
            Custom Interview
          </Text>

          <Text style={styles.cardText}>
            Simply paste the job description,
            specify experience, and AI will
            generate personalized interview
            questions.
          </Text>

          <Text style={styles.cardParagraph}>
            Get ready to ace your interview
            with confidence!
          </Text>

          <TouchableOpacity
            style={styles.ctaDark}
            onPress={() =>
              !loading && handlePress('custom')
            }
            disabled={loading}>
            {loadingType === 'custom' ? (
              <ActivityIndicator
                color="#fff"
                size="small"
              />
            ) : (
              <Text style={styles.ctaTextDark}>
                Click Here
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundGray,
  },

  header: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.backgroundGray,
    borderBottomWidth: 0.5,
    borderBottomColor: '#E5E7EB',
  },

  backButton: {
  },

  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: FONT_SIZES.xl + 2,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },

  headerSpacer: {
    width: 44,
    height: 44,
  },

  card: {
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    backgroundColor: COLORS.background,

    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 2},
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },

  primaryCard: {
    borderColor: '#F97316',
    borderWidth: 1,
  },

  icon: {
    width: 64,
    height: 64,
    marginBottom: SPACING.md,
  },

  cardTitle: {
    fontSize: FONT_SIZES.lg + 2,
    fontWeight: '800',
    color: '#D0531B',
    marginBottom: 6,
  },

  cardText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: 6,
  },

  cardParagraph: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: SPACING.md,
  },

  cta: {
    backgroundColor: '#D0531B',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 999,
    alignSelf: 'flex-start',
    minWidth: 110,
    alignItems: 'center',
  },

  ctaDark: {
    backgroundColor: '#374151',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 999,
    alignSelf: 'flex-start',
    minWidth: 110,
    alignItems: 'center',
  },

  ctaText: {
    color: COLORS.textWhite,
    fontWeight: '600',
  },

  ctaTextDark: {
    color: COLORS.textWhite,
    fontWeight: '600',
  },
});

export default InterviewTypeScreen;
