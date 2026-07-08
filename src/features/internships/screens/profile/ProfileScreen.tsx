import React, { useCallback, useEffect, useState } from 'react';
import {
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { internUserService } from '../../services/api/user.service';
import { InternPageLoader } from '../../components/layout';
import { useInternActivityCountsStore } from '../../store/activity-counts.store';
import { useInternAuthStore } from '../../store/auth.store';
import { InternAvatar } from '../../components/ui';
import { normalizeProfileImageUrl } from '../../utils/profile-image';
import {
  INTERN_COLORS,
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_RADIUS,
  INTERN_SEMANTIC,
  INTERN_SPACING,
} from '../../constants/ui.constants';
import type { InternTabScreenProps } from '../../navigation/types';

type Props = InternTabScreenProps<'InternProfile'>;

function buildDisplayName(user: any, profile: any) {
  const fullName = [
    profile?.firstName ?? profile?.first_name ?? user?.firstName ?? '',
    profile?.lastName ?? profile?.last_name ?? user?.lastName ?? '',
  ].filter(Boolean).join(' ').trim();

  if (fullName) return fullName;

  const explicitName = String(
    profile?.displayName ??
    profile?.name ??
    profile?.full_name ??
    user?.name ??
    '',
  ).trim();

  return explicitName || user?.email?.split('@')[0] || 'Your profile';
}

function buildAvatarUri(user: any, profile: any) {
  return normalizeProfileImageUrl(
    profile?.avatarUrl ??
    profile?.avatar_url ??
    profile?.profileImage ??
    profile?.profile_image ??
    profile?.image ??
    user?.avatarUrl,
  );
}

export default function ProfileScreen({ navigation }: Props) {
  const user = useInternAuthStore(state => state.user);
  const refreshUser = useInternAuthStore(state => state.refreshUser);
  const logout = useInternAuthStore(state => state.logout);
  const savedJobsCount = useInternActivityCountsStore(state => state.savedJobs);
  const interviewsCount = useInternActivityCountsStore(state => state.interviews);
  const refreshCounts = useInternActivityCountsStore(state => state.refreshCounts);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showSignOutModal, setShowSignOutModal] = useState(false);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await internUserService.getProfile();
      const data = (res as any)?.data ?? res;
      setProfile(data?.candidateProfile ?? data);
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
    refreshCounts().catch(() => {});
  }, [fetchProfile, refreshCounts]);

  useFocusEffect(
    useCallback(() => {
      refreshUser().catch(() => {});
      fetchProfile();
      refreshCounts().catch(() => {});

      const intervalId = setInterval(() => {
        refreshUser().catch(() => {});
        fetchProfile();
        refreshCounts().catch(() => {});
      }, 30000);

      return () => clearInterval(intervalId);
    }, [fetchProfile, refreshCounts, refreshUser]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchProfile();
  };

  const handleSignOut = () => {
    setShowSignOutModal(true);
  };

  const confirmSignOut = () => {
    setShowSignOutModal(false);
    logout().catch(() => {});
  };

  if (loading) {
    return (
      <InternPageLoader
        title="Loading profile"
        subtitle="Bringing in your account details, activity, and progress."
      />
    );
  }

  const completePct = Number(user?.profileCompletePct ?? 0);
  const displayProfile = profile ?? user?.candidateProfile ?? {};
  const displayName = buildDisplayName(user, displayProfile);
  const displayAvatarUri = buildAvatarUri(user, displayProfile);
  const profileStrength = Number(displayProfile?.careerScore ?? completePct ?? 0);
  const headline = displayProfile?.headline ?? displayProfile?.currentRole ?? displayProfile?.course;
  const skillCount = Array.isArray(displayProfile?.skills) ? displayProfile.skills.length : 0;

  const snapshotItems = [
    { key: 'strength', icon: 'sparkles-outline', label: 'Profile Strength', value: `${profileStrength}%` },
    { key: 'saved', icon: 'bookmark-outline', label: 'Saved Jobs', value: String(savedJobsCount ?? 0) },
    { key: 'interviews', icon: 'calendar-outline', label: 'Interviews', value: String(interviewsCount ?? 0) },
    { key: 'skills', icon: 'ribbon-outline', label: 'Skills Added', value: String(skillCount) },
  ];

  const menuItems = [
    { key: 'edit', title: 'Edit Profile', icon: 'create-outline', onPress: () => navigation.navigate('InternEditProfile') },
    { key: 'resume', title: 'My Resume', icon: 'document-text-outline', onPress: () => navigation.navigate('InternResumeUpload') },
    { key: 'saved', title: 'Saved Jobs', icon: 'bookmark-outline', value: savedJobsCount, onPress: () => navigation.navigate('InternSavedJobs') },
    { key: 'interviews', title: 'Interviews', icon: 'calendar-outline', value: interviewsCount, onPress: () => navigation.navigate('InternInterviews') },
    { key: 'assessments', title: 'Assessments', icon: 'reader-outline', onPress: () => navigation.navigate('InternAssessments') },
    { key: 'campus', title: 'Campus Drives', icon: 'school-outline', onPress: () => navigation.navigate('InternCampusDrives') },
    { key: 'messages', title: 'Messages', icon: 'chatbubble-ellipses-outline', onPress: () => navigation.navigate('InternChats') },
    { key: 'settings', title: 'Settings', icon: 'settings-outline', onPress: () => navigation.navigate('InternSettings') },
    { key: 'logout', title: 'Sign Out', icon: 'log-out-outline', onPress: handleSignOut, danger: true },
  ];

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={INTERN_SEMANTIC.primary} />
      <SafeAreaView style={styles.safeTop}>
        <View style={styles.topHeader}>
          <Text style={styles.headerTitle}>{' '}</Text>
        </View>
      </SafeAreaView>

      <View style={styles.sheet}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[INTERN_SEMANTIC.primary]}
              tintColor={INTERN_SEMANTIC.primary}
            />
          }
        >
          <View style={styles.profileSection}>
            <Text style={styles.userName}>{displayName}</Text>
            <Text style={styles.userEmail}>{user?.email || 'No email available'}</Text>
            {headline ? <Text style={styles.userHeadline}>{headline}</Text> : null}

            <TouchableOpacity
              style={styles.masterBadge}
              onPress={() => navigation.navigate('InternEditProfile')}
              activeOpacity={0.8}
            >
              <Ionicons name="sparkles-outline" size={16} color={INTERN_SEMANTIC.primary} />
              <Text style={styles.masterBadgeLabel}>Profile Strength:</Text>
              <Text style={styles.masterBadgeValue}>{profileStrength}%</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.snapshotSection}>
            <Text style={styles.sectionTitle}>Quick Snapshot</Text>
            <View style={styles.snapshotGrid}>
              {snapshotItems.map(item => (
                <View key={item.key} style={styles.snapshotCard}>
                  <View style={styles.snapshotIconWrap}>
                    <Ionicons name={item.icon} size={18} color={INTERN_SEMANTIC.primary} />
                  </View>
                  <Text style={styles.snapshotValue}>{item.value}</Text>
                  <Text style={styles.snapshotLabel}>{item.label}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.menuContainer}>
            {menuItems.map(item => (
              <TouchableOpacity
                key={item.key}
                style={styles.menuRow}
                onPress={item.onPress}
                activeOpacity={0.8}
              >
                <View style={[styles.circleIconBg, item.danger && styles.circleIconBgDanger]}>
                  <Ionicons
                    name={item.icon}
                    size={22}
                    color={item.danger ? INTERN_SEMANTIC.error : INTERN_SEMANTIC.textInverse}
                  />
                </View>
                <Text style={[styles.menuRowText, item.danger && styles.menuRowTextDanger]}>
                  {item.title}
                </Text>
                {typeof item.value === 'number' ? (
                  <View style={styles.valueBadge}>
                    <Text style={styles.valueBadgeText}>{item.value}</Text>
                  </View>
                ) : null}
                {!item.danger ? (
                  <Ionicons name="chevron-forward" size={18} color={INTERN_SEMANTIC.textTertiary} />
                ) : null}
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      <View style={styles.profileImageContainer}>
        <InternAvatar uri={displayAvatarUri} name={displayName} size="xl" />
      </View>

      <Modal
        visible={showSignOutModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSignOutModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.logoutCard}>
            <View style={styles.logoutIconWrap}>
              <Ionicons name="log-out-outline" size={30} color={INTERN_SEMANTIC.primary} />
            </View>
            <Text style={styles.logoutTitle}>Sign Out?</Text>
            <Text style={styles.logoutMessage}>
              Are you sure you want to sign out from your internship account?
            </Text>

            <View style={styles.logoutActions}>
              <TouchableOpacity
                style={[styles.logoutButton, styles.cancelButton]}
                activeOpacity={0.8}
                onPress={() => setShowSignOutModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.logoutButton, styles.confirmButton]}
                activeOpacity={0.8}
                onPress={confirmSignOut}
              >
                <Text style={styles.confirmButtonText}>Sign Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: INTERN_SEMANTIC.primary },
  safeTop: { backgroundColor: INTERN_SEMANTIC.primary },
  topHeader: {
    height: 140,
    backgroundColor: INTERN_SEMANTIC.primary,
    justifyContent: 'flex-end',
    paddingHorizontal: INTERN_SPACING.base,
    paddingBottom: INTERN_SPACING.base,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: INTERN_FONT_SIZE.lg,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
    color: INTERN_SEMANTIC.textInverse,
    flex: 1,
    textAlign: 'center',
  },
  sheet: {
    flex: 1,
    backgroundColor: INTERN_SEMANTIC.surface,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    marginTop: 10,
  },
  scrollContent: {
    paddingBottom: INTERN_SPACING['3xl'],
  },
  profileSection: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: INTERN_SPACING.md,
    paddingHorizontal: INTERN_SPACING.lg,
  },
  profileImageContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    overflow: 'hidden',
    borderWidth: 4,
    borderColor: INTERN_SEMANTIC.surface,
    backgroundColor: INTERN_SEMANTIC.surface,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    zIndex: 10,
    position: 'absolute',
    top: 90,
    left: '50%',
    marginLeft: -50,
  },
  userName: {
    fontSize: INTERN_FONT_SIZE.xl,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.primary,
    marginTop: 4,
    marginBottom: 2,
    textAlign: 'center',
  },
  userEmail: {
    fontSize: INTERN_FONT_SIZE.base,
    color: INTERN_SEMANTIC.textSecondary,
    textAlign: 'center',
  },
  userHeadline: {
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textSecondary,
    textAlign: 'center',
    marginTop: INTERN_SPACING.xs,
    lineHeight: INTERN_FONT_SIZE.sm * 1.5,
  },
  masterBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7F7',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.primary,
    marginTop: INTERN_SPACING.sm,
    gap: 6,
  },
  masterBadgeLabel: {
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textSecondary,
  },
  masterBadgeValue: {
    fontSize: INTERN_FONT_SIZE.base,
    fontWeight: INTERN_FONT_WEIGHT.extrabold,
    color: INTERN_SEMANTIC.primary,
  },
  snapshotSection: {
    paddingHorizontal: INTERN_SPACING.lg,
    paddingTop: INTERN_SPACING.sm,
    paddingBottom: INTERN_SPACING.xs,
  },
  sectionTitle: {
    fontSize: INTERN_FONT_SIZE.sm,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.textSecondary,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  snapshotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  snapshotCard: {
    width: '48%',
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.full,
    paddingHorizontal: INTERN_SPACING.md,
    paddingVertical: INTERN_SPACING.md,
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
  },
  snapshotIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: INTERN_COLORS.crimson[50],
    marginBottom: INTERN_SPACING.sm,
  },
  snapshotValue: {
    fontSize: INTERN_FONT_SIZE.lg,
    fontWeight: INTERN_FONT_WEIGHT.extrabold,
    color: INTERN_SEMANTIC.textPrimary,
  },
  snapshotLabel: {
    marginTop: 4,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textSecondary,
    lineHeight: INTERN_FONT_SIZE.xs * 1.5,
  },
  menuContainer: {
    paddingHorizontal: INTERN_SPACING.lg,
    paddingTop: INTERN_SPACING.sm,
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
    backgroundColor: INTERN_SEMANTIC.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: INTERN_SPACING.md,
  },
  circleIconBgDanger: {
    backgroundColor: INTERN_COLORS.crimson[50],
    borderWidth: 1,
    borderColor: INTERN_COLORS.crimson[200],
  },
  menuRowText: {
    flex: 1,
    fontSize: INTERN_FONT_SIZE.lg,
    color: INTERN_SEMANTIC.textPrimary,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
  },
  menuRowTextDanger: {
    color: INTERN_SEMANTIC.error,
  },
  valueBadge: {
    minWidth: 28,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: INTERN_RADIUS.full,
    backgroundColor: INTERN_COLORS.crimson[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: INTERN_SPACING.sm,
  },
  valueBadgeText: {
    color: INTERN_SEMANTIC.primary,
    fontSize: INTERN_FONT_SIZE.xs,
    fontWeight: INTERN_FONT_WEIGHT.bold,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: INTERN_SPACING.lg,
  },
  logoutCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.xl,
    padding: INTERN_SPACING.xl,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.18,
        shadowRadius: 20,
      },
      android: { elevation: 12 },
    }),
  },
  logoutIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: INTERN_COLORS.crimson[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: INTERN_SPACING.md,
  },
  logoutTitle: {
    fontSize: INTERN_FONT_SIZE.xl,
    fontWeight: INTERN_FONT_WEIGHT.extrabold,
    color: INTERN_SEMANTIC.textPrimary,
    marginBottom: INTERN_SPACING.xs,
  },
  logoutMessage: {
    fontSize: INTERN_FONT_SIZE.base,
    color: INTERN_SEMANTIC.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: INTERN_SPACING.lg,
  },
  logoutActions: {
    flexDirection: 'row',
    width: '100%',
    gap: INTERN_SPACING.sm,
  },
  logoutButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: INTERN_RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: INTERN_COLORS.neutral[100],
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
  },
  confirmButton: {
    backgroundColor: INTERN_SEMANTIC.primary,
  },
  cancelButtonText: {
    color: INTERN_SEMANTIC.textPrimary,
    fontSize: INTERN_FONT_SIZE.base,
    fontWeight: INTERN_FONT_WEIGHT.bold,
  },
  confirmButtonText: {
    color: INTERN_SEMANTIC.textInverse,
    fontSize: INTERN_FONT_SIZE.base,
    fontWeight: INTERN_FONT_WEIGHT.bold,
  },
});
