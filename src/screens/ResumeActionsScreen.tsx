import React, {useEffect} from 'react';
import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Platform,
  Alert,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../constants/theme';
import {RootStackParamList} from '../types';
import {useAppSelector, useAppDispatch} from '../store/hooks';
import {apiService} from '../services/api';
import {updateUser} from '../store/authSlice';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

type ResumeActionsNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'ResumeActions'
>;

const resumeCards = [
  {
    id: 'build',
    title: 'Build Your Resume',
    description:
      'Craft Your Perfect Resume in Minutes :\n\nEffortless, Elegant, Empowering! Inspiring, Graceful, Transformative.',
    image: require('../assets/build_resume.png'),
    key: 'resume_builder',
  },
  {
    id: 'modify',
    title: 'Modify Your Resume',
    description:
      'Bridge the Gap :\n\nAdd Missing Skills, Align Your Resume as per Job Description, Ace the Job!',
    image: require('../assets/modify_resume.png'),
    key: 'resume_modifier',
  },
  {
    id: 'transform',
    title: 'Transform Your Resume',
    description:
      'Transform Your Resume, Match the Job requirement :\n\nPerfect Fit, Every Time!',
    image: require('../assets/transform_resume.png'),
    key: 'resume_transform',
  },
];

const ResumeActionsScreen = () => {
  const navigation = useNavigation<ResumeActionsNavigationProp>();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const {user, token} = useAppSelector(state => state.auth);

  useEffect(() => {
    let isMounted = true;

    if (token) {
      refreshUserProfile(isMounted);
    }

    return () => {
      isMounted = false;
    };
  }, [token]);

  const refreshUserProfile = async (isMounted = true) => {
    if (!token) {
      return;
    }

    try {
      const response = await apiService.getUserProfile(token);
      const profile = response?.data;

      if (!isMounted || !profile || !user) {
        return;
      }

      dispatch(updateUser({
        ...user,
        id: Number(profile.id ?? user.id),
        name: profile.name ?? user.name,
        email: profile.email ?? user.email,
        role: profile.role ?? user.role,
        credits: String(profile.credits ?? user.credits ?? '0'),
        free_interview_limit: Number(profile.free_interview_limit ?? user.free_interview_limit ?? 0),
        is_profile_updated: String(profile.is_profile_updated ?? user.is_profile_updated ?? ''),
        first_login: Number(profile.first_login ?? user.first_login ?? 0),
        resume_builder_access: Number(profile.resume_builder_access ?? user.resume_builder_access ?? 0),
        resume_builder: Number(profile.resume_builder ?? user.resume_builder ?? 0),
        resume_modifier: Number(profile.resume_modifier ?? user.resume_modifier ?? 0),
        resume_transform: Number(profile.resume_transform ?? user.resume_transform ?? 0),
        quiz_game: Number(profile.quiz_game ?? user.quiz_game ?? 0),
        default_interview: Number(profile.default_interview ?? user.default_interview ?? 0),
        custom_interview: Number(profile.custom_interview ?? user.custom_interview ?? 0),
      }));
    } catch {
      // Ignore background refresh failures here to avoid noisy console errors.
    }
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const handleResumeCardPress = (id: string, card: any) => {
    // Check limits
    if (user) {
      const limitKey = card.key as keyof typeof user;
      const currentLimit = Number(user[limitKey]) || 0;
      const masterCredits = Number(user.credits) || 0;

      if (currentLimit <= 0 && masterCredits <= 0) {
        Alert.alert(
          'No Credits Left',
          `You have no remaining credits for ${card.title}. Please upgrade your plan to continue using this feature.`,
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
    }

    // Navigate based on card id
    switch(id) {
      case 'modify':
        navigation.navigate('ModifyResume');
        break;
      case 'transform':
        navigation.navigate('TransformResumesList');
        break;
      case 'build':
        navigation.navigate('ResumesList');
        break;
      default:
        navigation.navigate('ResumesList');
    }
  };

  return (
    <View style={styles.container}>
      {/* Fixed Header */}
      <View
        style={[
          styles.header,
          {paddingTop: insets.top + SPACING.sm, paddingBottom: SPACING.md},
        ]}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack} activeOpacity={0.7}>
          <Icon name="arrow-left" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Resume Actions</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Scrollable Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        
        <Text style={styles.description}>
          Decide how you want to work on your resume. Every option takes you to your resume workspace.
        </Text>
        
        {resumeCards.map(card => {
          const limitKey = card.key as keyof typeof user;
          const currentLimit = user ? (Number(user[limitKey]) || 0) : 0;
          const masterCredits = user ? (Number(user.credits) || 0) : 0;
          const isEnabled = currentLimit > 0 || masterCredits > 0;
          
          return (
            <View
              key={card.id}
              style={[
                styles.resumeCard,
                !isEnabled && styles.disabledCard
              ]}>
              <Image
                source={card.image}
                style={[styles.resumeImage, !isEnabled && styles.disabledImage]}
                resizeMode="contain"
              />
              <View style={styles.resumeContent}>
                <View style={styles.titleRow}>
                  <Text style={styles.resumeTitle}>{card.title}</Text>
                  {user && (
                    <View style={[
                      styles.limitBadge,
                      !isEnabled ? styles.limitBadgeEmpty : styles.limitBadgeAvailable
                    ]}>
                      <Text style={styles.limitText}>
                        {currentLimit > 0 ? `${currentLimit} left` : 'Uses Credits'}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={styles.resumeDescription}>{card.description}</Text>
              </View>
              <TouchableOpacity 
                style={[
                  styles.resumeButton, 
                  !isEnabled && styles.resumeButtonDisabled
                ]}
                onPress={() => handleResumeCardPress(card.id, card)}
                disabled={!isEnabled}
                activeOpacity={0.8}>
                <Text style={styles.resumeButtonText}>
                  {!isEnabled ? 'Locked' : 'Click Here'}
                </Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundGray,
  },
  
  // Fixed Header Styles
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.background,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  headerSpacer: {
    width: 44,
  },
  
  // ScrollView Styles
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xl * 2,
  },
  
  // Body Content
  description: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
    lineHeight: 22,
  },
  
  // Card Styles
  resumeCard: {
    flexDirection: 'column',
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: '#F97316',
    backgroundColor: '#FFF7F1',
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.shadow,
        shadowOffset: {width: 0, height: 4},
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  disabledCard: {
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    opacity: 0.8,
  },
  resumeImage: {
    width: 80,
    height: 80,
    marginBottom: SPACING.md,
    alignSelf: 'center',
  },
  disabledImage: {
    opacity: 0.5,
  },
  resumeContent: {
    flex: 1,
    marginBottom: SPACING.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  resumeTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: '#D0531B',
    flex: 1,
  },
  limitBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  limitBadgeAvailable: {
    backgroundColor: '#E8F5E9',
  },
  limitBadgeEmpty: {
    backgroundColor: '#FFEBEE',
  },
  limitText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  resumeDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  
  // Button Styles
  resumeButton: {
    backgroundColor: '#D0531B',
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.xs,
  },
  resumeButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  resumeButtonText: {
    color: COLORS.textWhite,
    fontWeight: '600',
    fontSize: FONT_SIZES.md,
  },
});

export default ResumeActionsScreen;
