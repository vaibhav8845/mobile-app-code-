import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../constants/theme';
import {useAppSelector, useAppDispatch} from '../store/hooks';
import {RootStackParamList} from '../types';
import {apiService} from '../services/api';
import {updateUser} from '../store/authSlice';

type HomeScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface DashboardData {
  user: {
    id: number;
    name: string;
    email: string;
    credits: string;
    profile_image: string;
  };
  total_interviews: number;
  total_resume_built: string;
  total_subscription: number;
  success_rate: string;
}

const TARGET_SUCCESS_RATE = 75;

// ── Semi-circle gauge ─────────────────────────────────────────────
const SemiGauge = ({value}: {value: number}) => {
  const clamped = Math.min(Math.max(value, 0), 100);
  const ratio = clamped / 100;
  const bc = COLORS.primary;
  return (
    <View style={gaugeStyles.container}>
      {/* Background ring top-half */}
      <View style={gaugeStyles.halfClip}>
        <View style={gaugeStyles.greyRing} />
      </View>
      {/* Left filled wedge */}
      {ratio > 0 && (
        <View style={gaugeStyles.halfClip}>
          <View
            style={[
              gaugeStyles.coloredRing,
              {
                borderColor: bc,
                transform: [{rotate: `${-90 + Math.min(ratio, 0.5) * 180}deg`}],
              },
            ]}
          />
        </View>
      )}
      {/* Right filled wedge (only when > 50%) */}
      {ratio > 0.5 && (
        <View style={[gaugeStyles.halfClip, {transform: [{scaleX: -1}]}]}>
          <View
            style={[
              gaugeStyles.coloredRing,
              {
                borderColor: bc,
                transform: [{rotate: `${-90 + (ratio - 0.5) * 180}deg`}],
              },
            ]}
          />
        </View>
      )}
      <Text style={[gaugeStyles.label, {color: bc}]}>{clamped}%</Text>
    </View>
  );
};

const gaugeStyles = StyleSheet.create({
  container: {
    width: 76,
    height: 46,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  halfClip: {
    position: 'absolute',
    top: 0,
    width: 76,
    height: 38,
    overflow: 'hidden',
  },
  greyRing: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 8,
    borderColor: '#EEF1F5',
  },
  coloredRing: {
    position: 'absolute',
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '800',
    position: 'absolute',
    bottom: 0,
  },
});

// ── Growth bar item sub-component ────────────────────────────────
interface GrowthBarItemProps {
  index: number;
  label: string;
  value: number;
  goal: number;
  barColor: string;
  tintColor: string;
  icon: any;
  divider?: boolean;
}

const GrowthBarItem: React.FC<GrowthBarItemProps> = ({
  index,
  label,
  value,
  goal,
  barColor,
  tintColor,
  icon,
  divider = true,
}) => {
  const fillPercent = goal > 0 ? Math.min((value / goal) * 100, 100) : 0;
  return (
    <View style={[styles.growthItem, !divider && styles.growthItemNoDivider]}>
      <View style={[styles.growthIconWrapper, {backgroundColor: tintColor}]}>
        <Image source={icon} style={styles.growthIcon} resizeMode="contain" />
      </View>
      <View style={styles.growthRight}>
        <View style={styles.growthRowBetween}>
          <Text style={styles.growthLabel} numberOfLines={1}>
            {label}
          </Text>
          <Text style={[styles.growthValueText, {color: barColor}]}>
            {value}
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {width: `${fillPercent}%`, backgroundColor: barColor},
            ]}
          />
        </View>
      </View>
    </View>
  );
};

// ── Main Screen ──────────────────────────────────────────────────
const HomeScreen = () => {
  const {user} = useAppSelector(state => state.auth);
  const token = useAppSelector(state => state.auth.token);
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();

  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCredits, setShowCredits] = useState(false);
  const [currentCredits, setCurrentCredits] = useState<string | null>(null);
  const [creditsLoading, setCreditsLoading] = useState(false);

  useEffect(() => {
    const fetchDashboard = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const response: any = await apiService.getDashboard(token);
        if (response?.data) {
          setDashboardData(response.data);
        }
      } catch (err) {
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();

    if (token) {
      refreshUserProfile();
    }
  }, [token]);

  const refreshUserProfile = async () => {
    try {
      const resp: any = await apiService.getUserProfile(token!);
      if (resp?.data) {
        dispatch(updateUser({
          ...resp.data,
          credits: String(resp.data.credits || '0'),
          default_interview: resp.data.default_interview ?? 0,
          custom_interview: resp.data.custom_interview ?? 0,
          resume_builder: resp.data.resume_builder ?? 0,
          resume_modifier: resp.data.resume_modifier ?? 0,
          resume_transform: resp.data.resume_transform ?? 0,
          quiz_game: resp.data.quiz_game ?? 0,
        }));
      }
    } catch (err) {
    }
  };

  const handleCreditScorePress = async () => {
    if (showCredits) {
      setShowCredits(false);
      return;
    }
    if (currentCredits !== null) {
      setShowCredits(true);
      return;
    }
    // Fetch from same API as ProfileScreen
    setCreditsLoading(true);
    try {
      const resp: any = await apiService.getUserProfile(token!);
      let amount = '0';
      if (resp?.data) {
        amount = String(resp.data.credits ?? '0');
      } else {
        amount = user?.credits ?? '0';
      }
      setCurrentCredits(amount);
    } catch (err: any) {
      setCurrentCredits(user?.credits ?? '0');
    } finally {
      setCreditsLoading(false);
      setShowCredits(true);
    }
  };

  const handleGetStarted = () => {
    navigation.navigate('SelectOptions');
  };

  const handleQuizPress = () => {
    const quizLimit = Number(user?.quiz_game) || 0;

    if (quizLimit <= 0) {
      Alert.alert(
        'No Quiz Credits',
        'You have no Quiz Game credits left. Please upgrade your plan to continue.',
        [
          {text: 'Cancel', style: 'cancel'},
          {
            text: 'View Plans',
            onPress: () => navigation.navigate('MainTabs', {screen: 'Subscription'})
          }
        ]
      );
      return;
    }
    navigation.navigate('Quiz');
  };

  // Get the best available name - prioritize dashboard data, then user data
  const getDisplayName = () => {
    if (dashboardData?.user?.name && dashboardData.user.name !== '') {
      return dashboardData.user.name;
    }
    if (user?.name && user.name !== '') {
      return user.name;
    }
    return 'User';
  };

  // Get user initial for avatar fallback
  const getUserInitial = () => {
    const name = getDisplayName();
    return name.charAt(0).toUpperCase();
  };

  // Time-based greeting for a more personal feel
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const displayName = getDisplayName();
  const profileImageUri =
    dashboardData?.user?.profile_image || (user as any)?.profile_image || null;

  const totalInterviews = dashboardData?.total_interviews ?? 0;
  const totalResumes = parseInt(dashboardData?.total_resume_built ?? '0', 10);
  const totalSubscription = dashboardData?.total_subscription ?? 0;
  const successRate = parseFloat(dashboardData?.success_rate ?? '0');

  const INTERVIEW_GOAL = Math.max(totalInterviews * 2, 20);
  const RESUME_GOAL = Math.max(totalResumes * 2, 20);
  const QUIZ_GOAL = Math.max(totalSubscription * 2, 20);

  return (
    <>
      {/* Fixed Header with proper alignment */}
      <View style={[styles.fixedHeader, {paddingTop: insets.top + SPACING.md}]}>
        <View style={styles.headerLeft}>
          <View style={styles.logoContainer}>
            <Image
              source={require('../assets/logo_inter.png')}
              style={styles.headerLogo}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.welcomeText}>
            {getGreeting()}, <Text style={styles.welcomeTextName}>{displayName}</Text> 👋
          </Text>
        </View>

        <View style={styles.headerRight}>
          {profileImageUri ? (
            <View style={styles.profileImageRing}>
              <Image
                source={{uri: profileImageUri}}
                style={styles.profileImage}
                resizeMode="cover"
              />
            </View>
          ) : (
            <View style={styles.profileInitialCircle}>
              <Text style={styles.profileInitialText}>{getUserInitial()}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Scrollable Content */}
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.contentContainer, {paddingTop: 0}]}
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[]}>

        {/* ── Hero Banner ── */}
        <TouchableOpacity
          style={styles.heroBanner}
          onPress={handleGetStarted}
          activeOpacity={0.92}>
          <Image
            source={require('../assets/home_ai.png')}
            style={styles.heroBannerImage}
            resizeMode="cover"
          />
          <View style={styles.heroBadge}>
            <Icon name="star-four-points" size={12} color="#FFFFFF" />
            <Text style={styles.heroBadgeText}>AI Powered</Text>
          </View>
     
        </TouchableOpacity>

        {/* ── Quick Action Tiles ── */}
        <View style={styles.quickRow}>
          <TouchableOpacity
            style={styles.quickTile}
            onPress={() => navigation.navigate('InterviewReportsList')}
            activeOpacity={0.8}>
            <View style={[styles.tileIconWrapper, {backgroundColor: '#E6F8F3'}]}>
              <Image
                source={require('../assets/report_.png')}
                style={styles.tileImage}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.tileLabel}>{'Interview\nReport'}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickTile}
            onPress={handleQuizPress}
            activeOpacity={0.8}>
            <View style={[styles.tileIconWrapper, {backgroundColor: '#FFF3E3'}]}>
              <Image
                source={require('../assets/quiz_.png')}
                style={styles.tileImage}
              />
            </View>
            <Text style={styles.tileLabel}>Quiz</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickTile, showCredits && styles.quickTileActive]}
            onPress={handleCreditScorePress}
            activeOpacity={0.8}>
            {creditsLoading ? (
              <ActivityIndicator color={COLORS.primary} size="small" />
            ) : showCredits ? (
              <>
                <Text style={styles.creditValueText}>{currentCredits}</Text>
                <Text style={styles.tileLabelActive}>Credits</Text>
              </>
            ) : (
              <>
                <View style={[styles.tileIconWrapper, {backgroundColor: '#FDE9E9'}]}>
                  <Image
                    source={require('../assets/credit_.png')}
                    style={styles.tileImage}
                    resizeMode="contain"
                  />
                </View>
                <Text style={styles.tileLabel}>{'Credit\nScore'}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* ── Personalized Growth Plan ── */}
        <View style={styles.growthCard}>
          <View style={styles.growthHeaderRow}>
            <View>
              <Text style={styles.growthTitle}>Personalized Growth Plan</Text>
              <Text style={styles.growthSubtitle}>Track your progress at a glance</Text>
            </View>
            <View style={styles.growthHeaderIcon}>
              <Icon name="chart-line" size={18} color={COLORS.primary} />
            </View>
          </View>

          {loading ? (
            <ActivityIndicator
              color={COLORS.primary}
              size="small"
              style={{marginVertical: SPACING.lg}}
            />
          ) : (
            <>
              <GrowthBarItem
                index={1}
                label="Total Interviews Given"
                value={totalInterviews}
                goal={INTERVIEW_GOAL}
                barColor="#26C6A6"
                tintColor="#E6F8F3"
                icon={require('../assets/interview_icom.png')}
              />

              <GrowthBarItem
                index={2}
                label="Total Resumes Built"
                value={totalResumes}
                goal={RESUME_GOAL}
                barColor="#3B82F6"
                tintColor="#EAF1FE"
                icon={require('../assets/build_resume.png')}
              />

              {/* Success Rate with gauge */}
              <View style={styles.growthItem}>
                <View style={[styles.growthIconWrapper, {backgroundColor: '#FDE9E9'}]}>
                  <Image
                    source={require('../assets/modify_resume.png')}
                    style={styles.growthIcon}
                    resizeMode="contain"
                  />
                </View>
                <View style={styles.growthRight}>
                  <View style={styles.growthRowBetween}>
                    <View style={{flex: 1, paddingRight: SPACING.sm}}>
                      <Text style={styles.growthLabel}>Success Rate in Interviews</Text>
                      <Text style={styles.successSubtext}>
                        Current: {successRate}% · Target: {TARGET_SUCCESS_RATE}%
                      </Text>
                    </View>
                    <SemiGauge value={successRate} />
                  </View>
                </View>
              </View>

              <GrowthBarItem
                index={4}
                label="Total Quizzes Given"
                value={totalSubscription}
                goal={QUIZ_GOAL}
                barColor="#F5A623"
                tintColor="#FFF3E3"
                icon={require('../assets/AI.png')}
                divider={false}
              />
            </>
          )}
        </View>
      </ScrollView>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F0EB',
  },
  contentContainer: {
    paddingBottom: SPACING.xxl,
  },

  // Fixed Header with proper alignment
  fixedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.background,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    zIndex: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 4},
        shadowOpacity: 0.08,
        shadowRadius: 10,
      },
      android: {elevation: 4},
    }),
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'center',
  },
  logoContainer: {
    marginBottom: 4,
    alignItems: 'flex-start',
  },
  headerLogo: {
    width: 190,
    height: 40,
  },
  welcomeText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    fontWeight: '500',
    marginTop: 0,
    letterSpacing: 0.2,
  },
  welcomeTextName: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileImageRing: {
    padding: 2,
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  profileImage: {
    width: 42,
    height: 42,
    borderRadius: 21,
  },
  profileInitialCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  profileInitialText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Hero Banner
  heroBanner: {
    marginHorizontal: SPACING.md,
    marginTop: SPACING.md,
    marginBottom: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    backgroundColor: '#D6C8B8',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 6},
        shadowOpacity: 0.14,
        shadowRadius: 12,
      },
      android: {elevation: 5},
    }),
  },
  heroBannerImage: {
    width: '100%',
    height: 210,
  },
  heroBadge: {
    position: 'absolute',
    top: SPACING.md,
    left: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: BORDER_RADIUS.full,
    gap: 4,
  },
  heroBadgeText: {
    color: '#FFFFFF',
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    marginLeft: 4,
  },
  heroCta: {
    position: 'absolute',
    bottom: SPACING.md,
    left: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.full,
    gap: 6,
  },
  heroCtaText: {
    color: COLORS.primary,
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    marginRight: 4,
  },

  // Quick Tiles
  quickRow: {
    flexDirection: 'row',
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  quickTile: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: SPACING.lg + 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#F1ECE6',
    ...Platform.select({
      ios: {
        shadowColor: '#3D2B1F',
        shadowOffset: {width: 0, height: 6},
        shadowOpacity: 0.06,
        shadowRadius: 10,
      },
      android: {elevation: 2},
    }),
  },
  tileIconWrapper: {
    width: 58,
    height: 58,
    borderRadius: 18,
    marginBottom: SPACING.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 3},
        shadowOpacity: 0.06,
        shadowRadius: 5,
      },
      android: {elevation: 1},
    }),
  },
  tileImage: {
    width: 32,
    height: 32,
  },
  tileLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: '#4B1A1A',
    textAlign: 'center',
    lineHeight: 17,
  },
  tileLabelActive: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    color: COLORS.primary,
    textAlign: 'center',
    marginTop: 2,
  },
  creditValueText: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.primary,
    textAlign: 'center',
  },
  quickTileActive: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
    backgroundColor: '#FFF5F5',
  },

  // Growth Plan Card
  growthCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: SPACING.md,
    borderRadius: 24,
    padding: SPACING.md + 2,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: '#F5F0EB',
    ...Platform.select({
      ios: {
        shadowColor: '#3D2B1F',
        shadowOffset: {width: 0, height: 8},
        shadowOpacity: 0.06,
        shadowRadius: 14,
      },
      android: {elevation: 3},
    }),
  },
  growthHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm + 2,
  },
  growthTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  growthSubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  growthHeaderIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: '#F5F0EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  growthItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm + 2,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F0EB',
  },
  growthItemNoDivider: {
    marginBottom: 0,
    paddingBottom: 0,
    borderBottomWidth: 0,
  },
  growthIconWrapper: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 2},
        shadowOpacity: 0.05,
        shadowRadius: 4,
      },
      android: {elevation: 1},
    }),
  },
  growthIcon: {
    width: 26,
    height: 26,
  },
  growthRight: {
    flex: 1,
  },
  growthRowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  growthLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textPrimary,
    flexShrink: 1,
  },
  growthValueText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    marginLeft: SPACING.xs,
  },
  successSubtext: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  progressTrack: {
    height: 8,
    backgroundColor: '#EEF1F5',
    borderRadius: BORDER_RADIUS.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: BORDER_RADIUS.full,
  },
});

export default HomeScreen;