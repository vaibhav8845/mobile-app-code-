import React, { useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useInternAuthStore } from '../../store/auth.store';
import { useInternUIStore } from '../../store/ui.store';
import { InternScreenHeader } from '../../components/layout';
import {
  INTERN_COLORS,
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_RADIUS,
  INTERN_SEMANTIC,
  INTERN_SHADOW,
  INTERN_SPACING,
} from '../../constants/ui.constants';
import type { InternAppScreenProps } from '../../navigation/types';

type Props = InternAppScreenProps<'InternSettings'>;

const ACCOUNT_DELETION_URL = 'https://www.interviewaxis.com/delaccount';

export default function SettingsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const user = useInternAuthStore(state => state.user);
  const logout = useInternAuthStore(state => state.logout);
  const addToast = useInternUIStore(state => state.addToast);
  const [notifJobs, setNotifJobs] = useState(true);
  const [notifApps, setNotifApps] = useState(true);
  const [notifInterviews, setNotifInterviews] = useState(true);
  const [notifMarketing, setNotifMarketing] = useState(false);
  const isCompact = width < 390;

  const handleLogout = () => {
    addToast('Signing you out...', 'info');
    logout().catch(() => {
      addToast('Could not sign out properly.', 'error');
    });
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'You can raise your deletion request from our account deletion page. Open it now?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Open Page',
          onPress: async () => {
            try {
              await Linking.openURL(ACCOUNT_DELETION_URL);
            } catch {
              addToast('Could not open the account deletion page.', 'error');
            }
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <InternScreenHeader
        title="Settings"
        subtitle="Manage your account, alerts, and privacy preferences"
        leftAction={{ icon: 'chevron-back', label: 'Back', onPress: () => navigation.goBack() }}
      />

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + INTERN_SPACING['2xl'], paddingTop: INTERN_SPACING.sm }}
        showsVerticalScrollIndicator={false}>
        <SectionHeader title="Account" />
        <View style={styles.card}>
          <RowItem compact={isCompact} icon="person-outline" label="Edit Profile" onPress={() => navigation.navigate('InternEditProfile')} />
          <RowItem compact={isCompact} icon="document-outline" label="My Resume" onPress={() => navigation.navigate('InternResumeUpload')} />
          <RowItem compact={isCompact} icon="document-text-outline" label="Assessments" onPress={() => navigation.navigate('InternAssessments')} />
          <RowItem compact={isCompact} icon="school-outline" label="Campus Drives" onPress={() => navigation.navigate('InternCampusDrives')} />
          <RowItem compact={isCompact} icon="mail-outline" label="Email" value={user?.email} />
        </View>

        <SectionHeader title="Notifications" />
        <View style={styles.card}>
          <ToggleRow icon="briefcase-outline" label="New job matches" value={notifJobs} onToggle={setNotifJobs} />
          <ToggleRow icon="document-text-outline" label="Application updates" value={notifApps} onToggle={setNotifApps} />
          <ToggleRow icon="videocam-outline" label="Interview reminders" value={notifInterviews} onToggle={setNotifInterviews} />
          <ToggleRow icon="megaphone-outline" label="Promotions and tips" value={notifMarketing} onToggle={setNotifMarketing} />
        </View>

        <SectionHeader title="Privacy and Security" />
        <View style={styles.card}>
          <RowItem compact={isCompact} icon="lock-closed-outline" label="Change Password" onPress={() => {}} />
          <RowItem compact={isCompact} icon="shield-outline" label="Two-factor Authentication" onPress={() => {}} />
          <RowItem compact={isCompact} icon="eye-off-outline" label="Profile Visibility" onPress={() => {}} />
          <RowItem compact={isCompact} icon="trash-outline" label="Delete Account" onPress={handleDeleteAccount} />
        </View>

        <SectionHeader title="Support" />
        <View style={styles.card}>
          <RowItem compact={isCompact} icon="help-circle-outline" label="Help Center" onPress={() => {}} />
          <RowItem compact={isCompact} icon="chatbubble-outline" label="Contact Support" onPress={() => navigation.navigate('InternChats')} />
          <RowItem compact={isCompact} icon="star-outline" label="Rate the App" onPress={() => {}} />
          <RowItem compact={isCompact} icon="information-circle-outline" label="About" value="v1.0.0" />
        </View>

        <View style={styles.logoutWrap}>
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
            <Ionicons name="log-out-outline" size={20} color={INTERN_SEMANTIC.error} />
            <Text style={styles.logoutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.versionText}>Interview Axis v1.0.0{'\n'}2026 Interview Axis</Text>
      </ScrollView>
    </View>
  );
}

function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionHeader}>{title}</Text>;
}

function RowItem({ icon, label, value, onPress, compact }: { icon: string; label: string; value?: string; onPress?: () => void; compact?: boolean }) {
  return (
    <TouchableOpacity style={styles.rowItem} onPress={onPress} activeOpacity={onPress ? 0.75 : 1} disabled={!onPress}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={20} color={INTERN_SEMANTIC.primary} />
      </View>
      <Text style={styles.rowLabel}>{label}</Text>
      {value ? <Text style={[styles.rowValue, compact && styles.rowValueCompact]}>{value}</Text> : onPress ? <Ionicons name="chevron-forward" size={16} color={INTERN_SEMANTIC.textTertiary} /> : null}
    </TouchableOpacity>
  );
}

function ToggleRow({ icon, label, value, onToggle }: { icon: string; label: string; value: boolean; onToggle: (value: boolean) => void }) {
  return (
    <View style={styles.rowItem}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={20} color={INTERN_SEMANTIC.primary} />
      </View>
      <Text style={[styles.rowLabel, styles.toggleLabel]}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: INTERN_SEMANTIC.border, true: INTERN_SEMANTIC.primary }}
        thumbColor="#fff"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  sectionHeader: {
    fontSize: INTERN_FONT_SIZE.xs,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
    color: INTERN_SEMANTIC.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: INTERN_SPACING.base,
    paddingTop: INTERN_SPACING.xl,
    paddingBottom: INTERN_SPACING.sm,
  },
  card: { backgroundColor: INTERN_SEMANTIC.surface, marginHorizontal: INTERN_SPACING.base, borderRadius: INTERN_RADIUS.lg, overflow: 'hidden', ...INTERN_SHADOW.sm },
  rowItem: { flexDirection: 'row', alignItems: 'center', padding: INTERN_SPACING.base, borderBottomWidth: 1, borderBottomColor: INTERN_SEMANTIC.divider },
  rowIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: INTERN_COLORS.navy[50], alignItems: 'center', justifyContent: 'center', marginRight: INTERN_SPACING.md },
  rowLabel: { flex: 1, fontSize: INTERN_FONT_SIZE.base, color: INTERN_SEMANTIC.textPrimary },
  toggleLabel: { flex: 1 },
  rowValue: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textTertiary },
  rowValueCompact: { flexShrink: 1, textAlign: 'right' },
  logoutWrap: { paddingHorizontal: INTERN_SPACING.base, marginTop: INTERN_SPACING.md },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: INTERN_SPACING.sm,
    backgroundColor: INTERN_COLORS.crimson[50],
    borderRadius: INTERN_RADIUS.lg,
    padding: INTERN_SPACING.base,
    borderWidth: 1.5,
    borderColor: INTERN_COLORS.crimson[200],
  },
  logoutText: { fontSize: INTERN_FONT_SIZE.base, fontWeight: INTERN_FONT_WEIGHT.semibold, color: INTERN_SEMANTIC.error },
  versionText: { textAlign: 'center', fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.textTertiary, marginTop: INTERN_SPACING.xl, lineHeight: INTERN_FONT_SIZE.xs * 1.8 },
});
