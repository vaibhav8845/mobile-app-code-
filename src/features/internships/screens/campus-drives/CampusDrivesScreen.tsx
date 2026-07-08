import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { internCampusDrivesService } from '../../services/api/campus-drives.service';
import { InternBadge, InternEmptyState, InternSkeletonOpportunityCard } from '../../components/ui';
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
import type { CampusDrive } from '../../types/campus-drive.types';
import type { InternAppScreenProps } from '../../navigation/types';

type Props = InternAppScreenProps<'InternCampusDrives'>;

export default function CampusDrivesScreen({ navigation }: Props) {
  const [drives, setDrives] = useState<CampusDrive[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDrives = useCallback(async () => {
    try {
      const response = await internCampusDrivesService.getCampusDrives(1, 50, { upcoming: true });
      setDrives(response.data ?? []);
    } catch {
      setDrives([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDrives();
  }, [fetchDrives]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <InternScreenHeader
        title="Campus Drives"
        subtitle="Discover campus-specific hiring drives and register before deadlines"
      />

      {loading ? (
        <FlatList
          data={[1, 2, 3]}
          keyExtractor={item => String(item)}
          contentContainerStyle={styles.list}
          renderItem={() => <InternSkeletonOpportunityCard />}
        />
      ) : (
        <FlatList
          data={drives}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => {
              setRefreshing(true);
              fetchDrives();
            }} tintColor={INTERN_SEMANTIC.primary} />
          }
          ListEmptyComponent={(
            <InternEmptyState
              icon="school-outline"
              title="No campus drives right now"
              description="As soon as new institute or campus hiring drives open, you will see them here."
            />
          )}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('InternCampusDriveDetail', { driveId: item.id })}>
              <View style={styles.headerRow}>
                <View style={styles.iconWrap}>
                  <Ionicons name="school-outline" size={20} color={INTERN_SEMANTIC.primary} />
                </View>
                <View style={styles.textWrap}>
                  <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
                  <Text style={styles.company}>{item.company?.name ?? 'Campus drive'}</Text>
                </View>
                <InternBadge label={String(item.status ?? 'UPCOMING').replace(/_/g, ' ')} variant="navy" />
              </View>
              <Text style={styles.description} numberOfLines={3}>{item.description}</Text>
              <View style={styles.metaRow}>
                <Meta label={`Drive ${formatDate(item.driveDate ?? item.startDate)}`} />
                <Meta label={`Deadline ${formatDate(item.registrationDeadline)}`} />
                {item.totalRegistered != null ? <Meta label={`${item.totalRegistered} registered`} /> : null}
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

function Meta({ label }: { label: string }) {
  return (
    <View style={styles.metaItem}>
      <Text style={styles.metaText}>{label}</Text>
    </View>
  );
}

function formatDate(value?: string) {
  if (!value) return '-';
  const date = new Date(value);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  list: { padding: INTERN_SPACING.base, paddingBottom: INTERN_SPACING['3xl'] },
  card: {
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.lg,
    padding: INTERN_SPACING.base,
    marginBottom: INTERN_SPACING.md,
    ...INTERN_SHADOW.sm,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: INTERN_SPACING.sm },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: INTERN_COLORS.navy[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: { flex: 1 },
  title: { fontSize: INTERN_FONT_SIZE.base, fontWeight: INTERN_FONT_WEIGHT.semibold, color: INTERN_SEMANTIC.textPrimary },
  company: { marginTop: 2, fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary },
  description: {
    marginTop: INTERN_SPACING.md,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textSecondary,
    lineHeight: INTERN_FONT_SIZE.sm * 1.55,
  },
  metaRow: { flexDirection: 'row', gap: INTERN_SPACING.sm, flexWrap: 'wrap', marginTop: INTERN_SPACING.md },
  metaItem: {
    paddingHorizontal: INTERN_SPACING.sm,
    paddingVertical: 6,
    backgroundColor: INTERN_COLORS.navy[50],
    borderRadius: INTERN_RADIUS.full,
  },
  metaText: { fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.textTertiary },
});
