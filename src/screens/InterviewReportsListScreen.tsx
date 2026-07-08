import React, {useEffect, useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Image,
  BackHandler,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation, useFocusEffect} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../constants/theme';
import {useAppSelector} from '../store/hooks';
import {apiService} from '../services/api';
import {RootStackParamList, InterviewReportListItem} from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const InterviewReportsListScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const {token, user} = useAppSelector(state => state.auth);
  
  const [reports, setReports] = useState<InterviewReportListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiService.getAllInterviews(token || '');
      if (response.status === 200) {
        const currentUserId = user?.id;
        const filtered = currentUserId
          ? response.data.filter((item: InterviewReportListItem) => Number(item.user_id) === Number(currentUserId))
          : response.data;
        filtered.sort((a: InterviewReportListItem, b: InterviewReportListItem) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        setReports(filtered);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch interview reports');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchReports();
      const onBackPress = () => {
        navigation.navigate('MainTabs');
        return true;
      };
      const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => sub.remove();
    }, [token, user?.id])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchReports();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getScoreColor = (score: string) => {
    const numScore = parseFloat(score);
    if (numScore >= 70) return '#4CAF50';
    if (numScore >= 50) return '#FF9800';
    return '#F44336';
  };

  const renderReportItem = ({item, index}: {item: InterviewReportListItem; index: number}) => (
    <TouchableOpacity
      style={styles.reportCard}
      onPress={() => navigation.navigate('InterviewReportDetail', {interviewId: item.interview_id})}
      activeOpacity={0.7}>
      <View style={styles.cardHeader}>
        <View style={styles.serialNumberContainer}>
          <Text style={styles.serialNumber}>{index + 1}</Text>
        </View>
        <View style={styles.interviewIdContainer}>
          <Text style={styles.interviewIdLabel}>Interview ID</Text>
          <Text style={styles.interviewId} numberOfLines={1}>
            {item.interview_id}
          </Text>
        </View>
      </View>
      
      <View style={styles.cardBody}>
        <View style={styles.infoRow}>
          <Icon name="account" size={18} color={COLORS.textSecondary} />
          <Text style={styles.infoText}>{item.user_name}</Text>
        </View>
        
        <View style={styles.infoRow}>
          <Icon name="calendar" size={18} color={COLORS.textSecondary} />
          <Text style={styles.infoText}>{formatDate(item.created_at)}</Text>
        </View>
        
        {/* <View style={styles.scoreContainer}>
          <Text style={styles.scoreLabel}>Score</Text>
          <Text style={[styles.scoreValue, {color: getScoreColor(item.aggregate_score)}]}>
            {parseFloat(item.aggregate_score).toFixed(2)}%
          </Text>
        </View> */}
      </View>
      
      <View style={styles.cardFooter}>
        <TouchableOpacity
          style={styles.viewButton}
          onPress={() => navigation.navigate('InterviewReportDetail', {interviewId: item.interview_id})}>
          <Text style={styles.viewButtonText}>View Report</Text>
          <Icon name="chevron-right" size={20} color={COLORS.textWhite} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Icon name="file-document-outline" size={80} color={COLORS.textSecondary} />
      <Text style={styles.emptyTitle}>No Interview Reports</Text>
      <Text style={styles.emptySubtitle}>
        Complete an interview to see your reports here
      </Text>
    </View>
  );

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safeTop}>
        <View style={styles.topHeader}>
          <TouchableOpacity onPress={() => navigation.navigate('MainTabs')}>
            <Image source={require('../assets/back_.png')} style={styles.backIcon} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Interview Reports</Text>
          <View style={styles.placeholder} />
        </View>
      </SafeAreaView>

      <View style={styles.sheet}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.profile} />
            <Text style={styles.loadingText}>Loading reports...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <Icon name="alert-circle-outline" size={60} color="#F44336" />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={fetchReports}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={reports}
            renderItem={renderReportItem}
            keyExtractor={item => item.interview_id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={renderEmptyState}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[COLORS.profile]}
                tintColor={COLORS.profile}
              />
            }
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: COLORS.profile},
  safeTop: {backgroundColor: COLORS.profile},
  topHeader: {
    height: 60,
    backgroundColor: COLORS.profile,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.textWhite,
  },
  backIcon: {width: 24, height: 15},
  placeholder: {width: 24},
  sheet: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  errorText: {
    marginTop: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.profile,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.xl,
    borderRadius: BORDER_RADIUS.md,
  },
  retryButtonText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  listContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  reportCard: {
    backgroundColor: COLORS.textWhite,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    backgroundColor: '#F8F9FA',
    borderBottomWidth: 1,
    borderBottomColor: '#E9ECEF',
  },
  serialNumberContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.profile,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  serialNumber: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZES.sm,
    fontWeight: 'bold',
  },
  interviewIdContainer: {
    flex: 1,
  },
  interviewIdLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  interviewId: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  cardBody: {
    padding: SPACING.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  infoText: {
    marginLeft: SPACING.xs,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  scoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: '#E9ECEF',
  },
  scoreLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  scoreValue: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
  },
  cardFooter: {
    padding: SPACING.sm,
    paddingTop: 0,
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.profile,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
  },
  viewButtonText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    marginRight: SPACING.xs,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyTitle: {
    marginTop: SPACING.md,
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  emptySubtitle: {
    marginTop: SPACING.xs,
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: SPACING.xl,
  },
});

export default InterviewReportsListScreen;
