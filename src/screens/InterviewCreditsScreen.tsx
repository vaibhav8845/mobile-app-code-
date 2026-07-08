import React, {useState, useCallback} from 'react';
import {View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, ActivityIndicator} from 'react-native';
import {useNavigation, useFocusEffect} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../constants/theme';
import {RootStackParamList} from '../types';
import {useAppSelector, useAppDispatch} from '../store/hooks';
import {updateUser} from '../store/authSlice';
import {apiService} from '../services/api';

type NavProp = NativeStackNavigationProp<RootStackParamList, 'InterviewCredits'>;

const InterviewCreditsScreen = () => {
  const navigation = useNavigation<NavProp>();
  const insets = useSafeAreaInsets();
  const {user} = useAppSelector(state => state.auth);
  const token = useAppSelector(state => state.auth.token);
  const dispatch = useAppDispatch();
  const [credits, setCredits] = useState<string>(user?.credits || '0');
  const [isLoading, setIsLoading] = useState(true);

  // Fetch fresh credits from profile API when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      const fetchCredits = async () => {
        if (!token) {
          setIsLoading(false);
          return;
        }

        try {
          setIsLoading(true);
          const resp: any = await apiService.getUserProfile(token);
          
          if (!mounted) return;
          
          if (resp && resp.data && resp.data.credits != null) {
            const creditAmount = String(resp.data.credits);
            setCredits(creditAmount);
            
            // Update user in Redux with fresh credits and granular limits
            if (user) {
              const updatedUser = {
                ...user, 
                credits: creditAmount,
                default_interview: resp.data.default_interview ?? 0,
                custom_interview: resp.data.custom_interview ?? 0,
                resume_builder: resp.data.resume_builder ?? 0,
                resume_modifier: resp.data.resume_modifier ?? 0,
                resume_transform: resp.data.resume_transform ?? 0,
                quiz_game: resp.data.quiz_game ?? 0,
              };
              dispatch(updateUser(updatedUser));
            }
          } else {
            // Fallback to user credits from Redux
            setCredits(user?.credits || '0');
          }
        } catch (err: any) {
          // Fallback to user credits from Redux on error
          setCredits(user?.credits || '0');
        } finally {
          if (mounted) {
            setIsLoading(false);
          }
        }
      };

      fetchCredits();

      return () => {
        mounted = false;
      };
    }, [token, dispatch])
  );

  // Format credits to remove decimal places if it's a whole number
  const formatCredits = (creditValue: string) => {
    const num = parseFloat(creditValue);
    if (isNaN(num)) return '0';
    return num % 1 === 0 ? Math.floor(num).toString() : num.toFixed(2);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{paddingBottom: SPACING.xl}}>
      <View style={[styles.header, {paddingTop: insets.top + SPACING.sm}]}>        
        <Text style={styles.title}>
          Master Credits:{' '}
          {isLoading ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <Text style={styles.credit}>{formatCredits(credits)}</Text>
          )}
        </Text>
        
        {/* 📊 Feature Specific Limits - Small horizontal badges */}
        <View style={styles.limitRow}>
           <View style={styles.limitBadge}>
             <Text style={styles.limitLabel}>Default IV</Text>
             <Text style={styles.limitValue}>{user?.default_interview ?? 0}</Text>
           </View>
           <View style={styles.limitBadge}>
             <Text style={styles.limitLabel}>Custom IV</Text>
             <Text style={styles.limitValue}>{user?.custom_interview ?? 0}</Text>
           </View>
        </View>
      </View>

      <View style={styles.card}>
        <Image source={require('../assets/option_interview.png')} style={styles.icon} />
        <Text style={styles.cardTitle}>Start Your Interview</Text>
        <Text style={styles.cardText}>Start your interview practice with initial free credits to assess your skills and gain valuable insights into your performance.</Text>
        <TouchableOpacity style={styles.primary} onPress={() => navigation.navigate('InterviewType')}>
          <Text style={styles.primaryText}>Get Started</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundGray,
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    alignItems: 'center',
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  limitRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  limitBadge: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  limitLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6B7280',
    marginRight: 4,
  },
  limitValue: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
  },
  credit: {
    color: COLORS.primary,
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
  },
  card: {
    backgroundColor: COLORS.background,
    margin: SPACING.md,
    padding: SPACING.xl,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  icon: {
    width: 100,
    height: 100,
    marginBottom: SPACING.lg,
  },
  cardTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  cardText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.xl,
  },
  primary: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xxl,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.full,
    width: '100%',
    alignItems: 'center',
  },
  primaryText: {
    color: COLORS.background,
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
  },
});

export default InterviewCreditsScreen;
