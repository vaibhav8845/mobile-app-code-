import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Modal,
  Platform,
  RefreshControl,
  Linking,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation, useFocusEffect} from '@react-navigation/native';
import {useState, useCallback} from 'react';
import {apiService} from '../services/api';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../constants/theme';
import {useAppSelector} from '../store/hooks';
import {useLogout} from '../hooks/useAuth';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {RootStackParamList} from '../types';
import {useAIConsent} from '../hooks/useAIConsent';
import {ConsentModal} from '../components';
import {Alert} from 'react-native';
import Toast from 'react-native-toast-message';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface FeatureLimits {
  credits: number;
  default_interview: number;
  custom_interview: number;
  resume_builder: number;
  resume_modifier: number;
  resume_transform: number;
  quiz_game: number;
}

const ACCOUNT_DELETION_URL = 'https://www.interviewaxis.com/delaccount';

const ProfileScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const {user} = useAppSelector(state => state.auth);
  const token = useAppSelector(state => state.auth.token);
  const logoutMutation = useLogout();
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);
  const [limits, setLimits] = useState<FeatureLimits | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const {hasConsented, saveConsent} = useAIConsent();
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = () => {
    setShowLogoutModal(false);
    logoutMutation.mutate();
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'You can submit an account deletion request from our account deletion page. Do you want to open it now?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Open Page',
          onPress: async () => {
            try {
              await Linking.openURL(ACCOUNT_DELETION_URL);
            } catch {
              Toast.show({
                type: 'error',
                text1: 'Could Not Open Page',
                text2: 'Please try again in a moment.',
              });
            }
          },
        },
      ],
    );
  };

  const loadProfileData = useCallback(async (showRefreshSpinner = false) => {
    if (!token) {
      setProfileImageUrl(null);
      setLimits(null);
      return;
    }

    if (showRefreshSpinner) {
      setRefreshing(true);
    }

    try {
      const resp: any = await apiService.getUserProfile(token);

      if (resp?.data) {
        const d = resp.data;
        const profileImage = typeof d.profile_image === 'string' && d.profile_image.trim()
          ? (d.profile_image.startsWith('http')
              ? d.profile_image
              : `https://www.interviewaxis.com/build/profile/user/profile-image/${d.profile_image}`)
          : null;

        setProfileImageUrl(profileImage);
        setLimits({
          credits: Number(d.credits) || 0,
          default_interview: Number(d.default_interview) || 0,
          custom_interview: Number(d.custom_interview) || 0,
          resume_builder: Number(d.resume_builder) || 0,
          resume_modifier: Number(d.resume_modifier) || 0,
          resume_transform: Number(d.resume_transform) || 0,
          quiz_game: Number(d.quiz_game) || 0,
        });
        return;
      }

      setProfileImageUrl(null);
      setLimits(null);
    } catch (err: any) {
      Toast.show({
        type: 'error',
        text1: 'Refresh Failed',
        text2: err?.message || 'Could not refresh your profile right now.',
      });
    } finally {
      if (showRefreshSpinner) {
        setRefreshing(false);
      }
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      loadProfileData();
    }, [loadProfileData]),
  );

  const menuItems = [
    {id: 1, title: 'Edit Profile', iconName: 'account-edit-outline', onPress: () => navigation.navigate('EditProfile')},
    {id: 2, title: 'Change Password', iconName: 'lock-reset', onPress: () => navigation.navigate('ChangePassword')},
    {id: 3, title: 'Interview Reports', iconName: 'file-document-outline', onPress: () => navigation.navigate('InterviewReportsList')},
    {id: 4, title: 'Privacy Policy', iconName: 'shield-check-outline', onPress: () => navigation.navigate('PrivacyPolicy')},
    {id: 7, title: 'AI Data Consent', iconName: 'robot-outline', onPress: () => setShowConsentModal(true)},
    {id: 5, title: 'Help & Support', iconName: 'lifebuoy', onPress: () => navigation.navigate('FAQ')},
    {id: 8, title: 'Delete Account', iconName: 'account-remove-outline', onPress: handleDeleteAccount},
    {id: 6, title: 'Logout', iconName: 'logout', onPress: handleLogout},
  ];

  const featureCards = [
    {key: 'default_interview', label: 'Default Interview', icon: '🎤', color: '#4F7942'},
    {key: 'custom_interview', label: 'Custom Interview', icon: '🧑‍💼', color: '#6B5B95'},
    {key: 'resume_builder', label: 'Resume Builder', icon: '📄', color: '#D18431'},
    {key: 'resume_modifier', label: 'Resume Modifier', icon: '✏️', color: '#D46B67'},
    {key: 'resume_transform', label: 'Resume Transform', icon: '🔄', color: '#4A7A7B'},
    {key: 'quiz_game', label: 'Quiz Game', icon: '🎯', color: '#375C53'},
  ];

  return (
    <View style={styles.root}>
      {/* Top header */}
      <SafeAreaView style={styles.safeTop}>
        <View style={styles.topHeader}>
          <Text style={styles.headerTitle}>{' '}</Text>
        </View>
      </SafeAreaView>

      {/* White rounded content sheet */}
      <View style={styles.sheet}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadProfileData(true)}
              colors={[COLORS.profile]}
              tintColor={COLORS.profile}
            />
          }>

          {/* Profile Section */}
          <View style={styles.profileSection}>
            <Text style={styles.userName}>{user?.name || 'John Smith'}</Text>
            <Text style={styles.userEmail}>{user?.email || 'user@example.com'}</Text>

            {/* Master Credits Badge */}
            <TouchableOpacity
              style={styles.masterCreditBadge}
              onPress={() => navigation.navigate('MainTabs', {screen: 'Subscription'})}
              activeOpacity={0.7}>
              <Text style={styles.masterCreditIcon}>💎</Text>
              <Text style={styles.masterCreditLabel}>Total Credits: </Text>
              <Text style={styles.masterCreditValue}>
                {limits ? Math.floor(limits.credits) : Math.floor(Number(user?.credits) || 0)}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Feature Limits - Compact Pills */}
          <View style={styles.limitsSection}>
            <Text style={styles.sectionTitle}>Feature Credits</Text>
            <View style={styles.limitsPills}>
              {featureCards.map(fc => {
                const val = limits ? (limits as any)[fc.key] : 0;
                return (
                  <View key={fc.key} style={[styles.limitPill, {backgroundColor: val > 0 ? fc.color + '15' : '#FEE2E2', borderColor: val > 0 ? fc.color : '#EF4444'}]}>
                    <Text style={styles.pillIcon}>{fc.icon}</Text>
                    <Text style={[styles.pillLabel, {color: val > 0 ? fc.color : '#C0392B'}]}>{fc.label}</Text>
                    <View style={[styles.pillBadge, {backgroundColor: val > 0 ? fc.color : '#EF4444'}]}>
                      <Text style={styles.pillBadgeText}>{val}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Menu Items */}
          <View style={styles.menuContainer}>
            {menuItems.map(item => (
              <TouchableOpacity
                key={item.id}
                style={styles.menuRow}
                onPress={item.onPress}>
                <View style={styles.circleIconBg}>
                  <Icon name={item.iconName as any} size={24} color={COLORS.textWhite} />
                </View>
                <Text style={styles.menuRowText}>{item.title}</Text>
              </TouchableOpacity>
            ))}
          </View>

        </ScrollView>
      </View>

      {/* Profile Image - Positioned absolutely to overlap red and white */}
      <View style={styles.profileImageContainer}>
        <Image
          source={
            profileImageUrl
              ? {uri: profileImageUrl}
              : require('../assets/profile_static.png')
          }
          style={styles.profileImage}
        />
      </View>

      <ConsentModal
        isVisible={showConsentModal}
        onAccept={async () => {
          await saveConsent(true);
          setShowConsentModal(false);
          Toast.show({
            type: 'success',
            text1: 'Consent Updated',
            text2: 'Your AI data consent preferences have been saved.',
          });
        }}
        onDecline={async () => {
          await saveConsent(false);
          setShowConsentModal(false);
          Alert.alert(
            'Consent Withdrawn',
            'You have withdrawn your consent for AI data processing. Some AI features will be disabled until consent is granted again.',
            [{text: 'OK'}]
          );
        }}
      />

      <Modal
        visible={showLogoutModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLogoutModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.logoutCard}>
            <View style={styles.logoutIconWrap}>
              <Icon name="logout" size={30} color={COLORS.primary} />
            </View>
            <Text style={styles.logoutTitle}>Logout?</Text>
            <Text style={styles.logoutMessage}>
              Are you sure you want to logout from your account?
            </Text>

            <View style={styles.logoutActions}>
              <TouchableOpacity
                style={[styles.logoutButton, styles.cancelButton]}
                activeOpacity={0.8}
                onPress={() => setShowLogoutModal(false)}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.logoutButton, styles.confirmButton]}
                activeOpacity={0.8}
                onPress={confirmLogout}>
                <Text style={styles.confirmButtonText}>Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: COLORS.profile},
  safeTop: {backgroundColor: COLORS.profile},
  topHeader: {
    height: 140,
    backgroundColor: COLORS.profile,
    justifyContent: 'flex-end',
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.textWhite,
    flex: 1,
    textAlign: 'center',
  },
  sheet: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    marginTop: 10,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  profileSection: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: SPACING.md,
  },
  profileImageContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    overflow: 'hidden',
    borderWidth: 4,
    borderColor: COLORS.background,
    backgroundColor: COLORS.background,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
    zIndex: 10,
    position: 'absolute',
    top: 90,
    left: '50%',
    marginLeft: -50,
  },
  profileImage: {
    width: '100%',
    height: '100%',
  },
  userName: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: '#2E6F62',
    marginTop: 4,
    marginBottom: 2,
    textAlign: 'center',
  },
  userEmail: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  masterCreditBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FAF7',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#2E6F62',
    marginTop: 4,
  },
  masterCreditIcon: {fontSize: 16, marginRight: 4},
  masterCreditLabel: {fontSize: 14, color: COLORS.textSecondary},
  masterCreditValue: {fontSize: 18, fontWeight: '800', color: '#2E6F62'},

  // Feature Limits
  limitsSection: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xs,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  limitsPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  limitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    gap: 4,
  },
  pillIcon: {fontSize: 12},
  pillLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  pillBadge: {
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 1,
    minWidth: 20,
    alignItems: 'center',
  },
  pillBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#fff',
  },

  // Menu
  menuContainer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  circleIconBg: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.profile,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  menuRowText: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
  },
  logoutCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.xl,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 10},
        shadowOpacity: 0.18,
        shadowRadius: 20,
      },
      android: {elevation: 12},
    }),
  },
  logoutIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F7E8E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  logoutTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  logoutMessage: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.lg,
  },
  logoutActions: {
    flexDirection: 'row',
    width: '100%',
    gap: SPACING.sm,
  },
  logoutButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: BORDER_RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: COLORS.backgroundGray,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  confirmButton: {
    backgroundColor: COLORS.primary,
  },
  cancelButtonText: {
    color: COLORS.textPrimary,
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
  },
  confirmButtonText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
  },
});

export default ProfileScreen;
