import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import {
  INTERN_SEMANTIC, INTERN_COLORS, INTERN_RADIUS,
  INTERN_FONT_SIZE, INTERN_FONT_WEIGHT, INTERN_SPACING, INTERN_SHADOW,
} from '../../constants/ui.constants';
import { InternBadge } from './Badge';

export interface OpportunityItem {
  id: string;
  title: string;
  company?: { name?: string; logoUrl?: string };
  locations?: string[];
  type?: string;
  workMode?: string;
  stipendAmount?: number | string;
  salaryMin?: number;
  duration?: string;
  skills?: { id?: string; name: string }[];
  applicationDeadline?: string;
  postedDate?: string;
  isRemote?: boolean;
  isSaved?: boolean;
  hasApplied?: boolean;
  isApplied?: boolean;
}

interface OpportunityCardProps {
  item: OpportunityItem;
  onPress: () => void;
  onSave?: () => void;
  compact?: boolean;
}

const TYPE_LABEL: Record<string, string> = {
  INTERNSHIP: 'Internship',
  FRESHER_JOB: 'Fresher',
  FULL_TIME: 'Full-time',
};

const TYPE_VARIANT: Record<string, 'info' | 'navy' | 'success'> = {
  INTERNSHIP: 'info',
  FRESHER_JOB: 'navy',
  FULL_TIME: 'success',
};

function CompanyLogo({ url, name }: { url?: string; name?: string }) {
  if (url) {
    return <Image source={{ uri: url }} style={s.logo} resizeMode="cover" />;
  }

  return (
    <LinearGradient colors={[INTERN_COLORS.navy[700], INTERN_COLORS.navy[500]]} style={s.logo}>
      <Text style={s.logoText}>{String(name ?? '?').charAt(0).toUpperCase()}</Text>
    </LinearGradient>
  );
}

function daysLeft(deadline?: string): number | null {
  if (!deadline) return null;
  return Math.ceil((new Date(deadline).getTime() - Date.now()) / 86400000);
}

export function InternOpportunityCard({ item, onPress, onSave, compact = false }: OpportunityCardProps) {
  const applied = Boolean(item.hasApplied ?? item.isApplied);
  const stipend = item.stipendAmount
    ? `Rs ${Number(item.stipendAmount).toLocaleString('en-IN')}/mo`
    : item.salaryMin
      ? `Rs ${(Number(item.salaryMin) / 100000).toFixed(1)} LPA`
      : null;

  const days = daysLeft(item.applicationDeadline);
  const expiringSoon = days !== null && days >= 0 && days <= 5;
  const expired = days !== null && days < 0;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.88} style={s.card}>
      <View style={s.header}>
        <CompanyLogo url={item.company?.logoUrl} name={item.company?.name} />
        <View style={s.headerText}>
          <Text style={s.title} numberOfLines={1}>{item.title}</Text>
          <Text style={s.company} numberOfLines={1}>{item.company?.name ?? '-'}</Text>
        </View>
        {onSave && (
          <TouchableOpacity
            onPress={onSave}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={s.saveBtn}>
            <Ionicons
              name={item.isSaved ? 'bookmark' : 'bookmark-outline'}
              size={20}
              color={item.isSaved ? INTERN_SEMANTIC.primary : INTERN_SEMANTIC.textTertiary}
            />
          </TouchableOpacity>
        )}
      </View>

      <View style={s.metaRow}>
        {item.locations?.[0] && (
          <View style={s.metaItem}>
            <Ionicons name="location-outline" size={12} color={INTERN_SEMANTIC.textTertiary} />
            <Text style={s.metaText}>{item.isRemote || item.workMode === 'REMOTE' ? 'Remote' : item.locations[0]}</Text>
          </View>
        )}
        {item.duration && (
          <View style={s.metaItem}>
            <Ionicons name="time-outline" size={12} color={INTERN_SEMANTIC.textTertiary} />
            <Text style={s.metaText}>{item.duration}</Text>
          </View>
        )}
        {stipend && <Text style={s.stipend}>{stipend}</Text>}
      </View>

      {!compact && (
        <View style={s.footer}>
          <View style={s.chips}>
            {applied && (
              <InternBadge
                label="Applied"
                variant="success"
              />
            )}
            {item.type && (
              <InternBadge
                label={TYPE_LABEL[item.type] ?? item.type}
                variant={TYPE_VARIANT[item.type] ?? 'default'}
              />
            )}
            {item.skills?.slice(0, 2).map(sk => (
              <View key={sk.id ?? sk.name} style={s.skillChip}>
                <Text style={s.skillText}>{sk.name}</Text>
              </View>
            ))}
          </View>
          {days !== null && !expired && (
            <Text style={[s.deadline, expiringSoon && s.deadlineUrgent]}>
              {expiringSoon ? `${days}d left!` : `${days}d left`}
            </Text>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.lg,
    padding: INTERN_SPACING.base,
    marginBottom: INTERN_SPACING.md,
    ...INTERN_SHADOW.md,
  },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: INTERN_SPACING.sm },
  logo: {
    width: 48,
    height: 48,
    borderRadius: INTERN_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoText: { color: '#fff', fontSize: INTERN_FONT_SIZE.md, fontWeight: INTERN_FONT_WEIGHT.bold },
  headerText: { flex: 1, marginLeft: INTERN_SPACING.md },
  title: { fontSize: INTERN_FONT_SIZE.base, fontWeight: INTERN_FONT_WEIGHT.semibold, color: INTERN_SEMANTIC.textPrimary },
  company: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary, marginTop: 2 },
  saveBtn: { padding: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: INTERN_SPACING.md, marginBottom: INTERN_SPACING.sm },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  metaText: { fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.textTertiary },
  stipend: {
    fontSize: INTERN_FONT_SIZE.sm,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
    color: INTERN_COLORS.success[600],
    marginLeft: 'auto',
  },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chips: { flexDirection: 'row', gap: INTERN_SPACING.xs, flexWrap: 'wrap', flex: 1 },
  skillChip: {
    backgroundColor: INTERN_COLORS.navy[50],
    borderRadius: INTERN_RADIUS.full,
    paddingHorizontal: INTERN_SPACING.sm,
    paddingVertical: 3,
  },
  skillText: { fontSize: INTERN_FONT_SIZE.xs, color: INTERN_COLORS.navy[700], fontWeight: INTERN_FONT_WEIGHT.medium },
  deadline: { fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.textTertiary, fontWeight: INTERN_FONT_WEIGHT.medium },
  deadlineUrgent: { color: INTERN_SEMANTIC.error, fontWeight: INTERN_FONT_WEIGHT.semibold },
});

export default InternOpportunityCard;
