import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  ActivityIndicator,
  StatusBar,
  Platform,
  Modal,
} from 'react-native';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {COLORS, SPACING, FONT_SIZES} from '../constants/theme';
import CustomButton from '../components/CustomButton';
import BackButton from '../components/BackButton';
import RazorpayCheckout from 'react-native-razorpay';
import {useAppSelector, useAppDispatch} from '../store/hooks';
import {updateUser} from '../store/authSlice';
import {apiService} from '../services/api';
import Toast from 'react-native-toast-message';
import Icon from 'react-native-vector-icons/Ionicons';
import {RootStackParamList} from '../types';

const RAZORPAY_KEY = 'rzp_live_CJ34Elan7mTaeU';

interface Plan {
  id: number;
  plan_name: string;
  plan_order: number;
  credits: number;
  description: string;
  original_plan: string;
  amount: number;
  validity: string;
  default_interview: number;
  custom_interview: number;
  resume_builder: number;
  resume_modifier: number;
  resume_transform: number;
  quiz_game: number;
}

// Per-plan color palette based on order
const getPlanColors = (order: number) => {
  const palettes = [
    {bg: '#FFF7F7', border: '#D9A5A7', accent: COLORS.primary, tag: '#F7E8E9'},
    {bg: '#FFF4F5', border: '#C9777B', accent: COLORS.primaryDark, tag: '#F3DCDD'},
    {bg: '#FFF9F9', border: '#E3B8BA', accent: COLORS.primaryLight, tag: '#FAEAEB'},
  ];
  return palettes[(order - 1) % palettes.length];
};

// ─── Plan Card ────────────────────────────────────────────────────────────────

const PlanCard: React.FC<{
  plan: Plan;
  isSelected: boolean;
  onSelect: (id: string) => void;
}> = ({plan, isSelected, onSelect}) => {
  const isRecommended = plan.plan_name === 'Plan2' || plan.credits === 70;
  const colors = getPlanColors(plan.plan_order);
  const savings = Number(plan.original_plan) - plan.amount;
  const savingsPct = Math.round((savings / Number(plan.original_plan)) * 100);

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => onSelect(String(plan.id))}
      style={[
        styles.card,
        {
          backgroundColor: isSelected ? colors.bg : '#FFFFFF',
          borderColor: isSelected ? colors.accent : '#E8ECF0',
          borderWidth: isSelected ? 2 : 1.5,
        },
      ]}>

      {/* Badge Row */}
      <View style={styles.cardBadgeRow}>
        {isRecommended && (
          <View style={[styles.recoBadge, {backgroundColor: colors.accent}]}>
            <Icon name="star" size={10} color="#FFF" />
            <Text style={styles.recoText}>Recommended</Text>
          </View>
        )}
        {savingsPct > 0 && (
          <View style={[styles.savingsBadge, {backgroundColor: colors.tag}]}>
            <Text style={[styles.savingsBadgeText, {color: colors.accent}]}>
              Save {savingsPct}%
            </Text>
          </View>
        )}
        {isSelected && (
          <View style={[styles.selectedBadge, {backgroundColor: colors.accent}]}>
            <Icon name="checkmark" size={10} color="#FFF" />
            <Text style={styles.selectedText}>Selected</Text>
          </View>
        )}
      </View>

      {/* Credits */}
      <View style={styles.creditsRow}>
        <Text style={[styles.creditsNumber, {color: colors.accent}]}>
          {plan.credits}
        </Text>
        <Text style={styles.creditsUnit}>Credits</Text>
      </View>

      <Text style={styles.planDescription}>{plan.description}</Text>

      <View style={[styles.divider, {backgroundColor: colors.border + '50'}]} />

      {/* Feature Pills */}
      <View style={styles.featuresWrap}>
        {plan.default_interview > 0 && (
          <View style={[styles.pill, {backgroundColor: colors.tag}]}>
            <Icon name="mic-outline" size={11} color={colors.accent} />
            <Text style={[styles.pillText, {color: colors.accent}]}>
              {plan.default_interview} Default Interview{plan.default_interview > 1 ? 's' : ''}
            </Text>
          </View>
        )}
        {plan.custom_interview > 0 && (
          <View style={[styles.pill, {backgroundColor: colors.tag}]}>
            <Icon name="create-outline" size={11} color={colors.accent} />
            <Text style={[styles.pillText, {color: colors.accent}]}>
              {plan.custom_interview} Custom Interview{plan.custom_interview > 1 ? 's' : ''}
            </Text>
          </View>
        )}
        {plan.resume_builder > 0 && (
          <View style={[styles.pill, {backgroundColor: colors.tag}]}>
            <Icon name="document-text-outline" size={11} color={colors.accent} />
            <Text style={[styles.pillText, {color: colors.accent}]}>
              {plan.resume_builder} Resume Builder
            </Text>
          </View>
        )}
        {plan.resume_modifier > 0 && (
          <View style={[styles.pill, {backgroundColor: colors.tag}]}>
            <Icon name="pencil-outline" size={11} color={colors.accent} />
            <Text style={[styles.pillText, {color: colors.accent}]}>
              {plan.resume_modifier} Resume Modifier
            </Text>
          </View>
        )}
        {plan.resume_transform > 0 && (
          <View style={[styles.pill, {backgroundColor: colors.tag}]}>
            <Icon name="swap-horizontal-outline" size={11} color={colors.accent} />
            <Text style={[styles.pillText, {color: colors.accent}]}>
              {plan.resume_transform} Resume Transform
            </Text>
          </View>
        )}
        {plan.quiz_game > 0 && (
          <View style={[styles.pill, {backgroundColor: colors.tag}]}>
            <Icon name="game-controller-outline" size={11} color={colors.accent} />
            <Text style={[styles.pillText, {color: colors.accent}]}>
              {plan.quiz_game} Quiz Game{plan.quiz_game > 1 ? 's' : ''}
            </Text>
          </View>
        )}
      </View>

      {/* Pricing */}
      <View style={[styles.pricingBlock, {backgroundColor: colors.tag + '80'}]}>
        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Original Plan</Text>
          <Text style={styles.priceStrike}>₹{plan.original_plan}</Text>
        </View>
        <View style={[styles.priceRow, {marginBottom: 0}]}>
          <Text style={styles.priceLabel}>Launch Offer</Text>
          <Text style={[styles.priceOffer, {color: colors.accent}]}>₹{plan.amount}</Text>
        </View>
      </View>

      {/* Validity */}
      <View style={[styles.validityBar, {backgroundColor: colors.tag}]}>
        <Icon name="time-outline" size={12} color={colors.accent} />
        <Text style={[styles.validityText, {color: colors.accent}]}>
          Valid: {plan.validity}
          {plan.plan_name === 'Plan3' ? '  •  Plans can change anytime' : ''}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

// ─── Main Screen ──────────────────────────────────────────────────────────────

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const SubscriptionScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const dispatch = useAppDispatch();
  const {user, token} = useAppSelector(state => state.auth);
  const insets = useSafeAreaInsets();

  const [plans, setPlans] = useState<Plan[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showCouponInput, setShowCouponInput] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [verifyingCoupon, setVerifyingCoupon] = useState(false);
  const [discount, setDiscount] = useState(0);
  const [successModal, setSuccessModal] = useState({
    visible: false,
    amount: 0,
    paymentId: '',
  });

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      setLoadingPlans(true);
      const response = await apiService.getPlans();
      if (response.data && Array.isArray(response.data)) {
        const sortedPlans = [...response.data].sort((a, b) => a.plan_order - b.plan_order);
        setPlans(sortedPlans);
        if (sortedPlans.length > 0) {
          const recommended = sortedPlans.find(p => p.plan_name === 'Plan2') || sortedPlans[0];
          setSelectedPlanId(String(recommended.id));
        }
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Fetch Error',
        text2: 'Unable to load subscription plans',
      });
    } finally {
      setLoadingPlans(false);
    }
  };

  const handleSelectPlan = (planId: string) => {
    setSelectedPlanId(planId);
    setAppliedCoupon(null);
    setDiscount(0);
    setCouponCode('');
  };

  // ── Coupon Handlers (original logic preserved exactly) ──

  const handleVerifyCoupon = async () => {
    if (!couponCode.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Invalid Coupon',
        text2: 'Please enter a coupon code',
      });
      return;
    }

    if (!token) {
      Toast.show({
        type: 'error',
        text1: 'Authentication Required',
        text2: 'Please login to apply coupon',
      });
      return;
    }

    setVerifyingCoupon(true);

    try {
      const response = await apiService.verifyCoupon(token, couponCode.trim());
      if (response.success || response.data) {
        setAppliedCoupon(couponCode.trim());
        const discountAmount = response.data?.discount || 0;
        setDiscount(discountAmount);
        Toast.show({
          type: 'success',
          text1: 'Coupon Applied! 🎉',
          text2: `You saved ₹${discountAmount}`,
        });
      } else {
        Toast.show({
          type: 'error',
          text1: 'Invalid Coupon',
          text2: response.message || 'This coupon code is not valid',
        });
      }
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: 'Verification Failed',
        text2: error.message || 'Unable to verify coupon. Please try again.',
      });
    } finally {
      setVerifyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setDiscount(0);
    setCouponCode('');
    Toast.show({
      type: 'info',
      text1: 'Coupon Removed',
      text2: 'Coupon has been removed from your order',
    });
  };

  // ── Payment Handler (original logic preserved exactly) ──

  const handleProceed = async () => {
    const selectedPlan = plans.find(plan => String(plan.id) === selectedPlanId);

    if (!selectedPlan) {
      Alert.alert('Error', 'Please select a plan to proceed.');
      return;
    }

    if (!token) {
      Alert.alert('Error', 'Please login to continue with payment.');
      return;
    }

    setIsProcessing(true);

    const finalAmount = Math.max(0, selectedPlan.amount - discount);

    const options = {
      description: `InterviewAxis - ${selectedPlan.credits} Credits`,
      image: 'https://interviewaxis.com/logo.png',
      currency: 'INR',
      key: RAZORPAY_KEY,
      amount: finalAmount * 100,
      name: 'InterviewAxis',
      prefill: {
        email: user?.email || '',
        contact: '',
        name: user?.name || '',
      },
      theme: {color: COLORS.primary},
      notes: {
        plan_id: String(selectedPlan.id),
        plan_name: selectedPlan.plan_name,
        credits: String(selectedPlan.credits),
        coupon: appliedCoupon || '',
      },
    };

    try {
      const razorpayData = await RazorpayCheckout.open(options);
      try {
        const addCreditsResponse = await apiService.addCredits(token, {
          razorpay_payment_id: razorpayData.razorpay_payment_id,
          plan_name: selectedPlan.plan_name,
        });

        if (addCreditsResponse.success || addCreditsResponse.data) {
          try {
            const profileResponse: any = await apiService.getUserProfile(token);
            if (user && profileResponse && profileResponse.data) {
              const freshUserData = {
                ...profileResponse.data,
                credits: String(profileResponse.data.credits || '0'),
              };
              dispatch(updateUser(freshUserData));
            }
          } catch (creditError) {
            if (user && addCreditsResponse.data?.total_credits) {
              const newCredits = String(addCreditsResponse.data.total_credits);
              const updatedUser = {...user, credits: newCredits};
              dispatch(updateUser(updatedUser));
            }
          }

          setSuccessModal({visible: true, amount: finalAmount, paymentId: razorpayData.razorpay_payment_id}); /*
            'Payment Successful! 🎉',
            `Your payment of ₹${finalAmount} was successful.\n\nPayment ID: ${razorpayData.razorpay_payment_id}\n\nYour credits have been added to your account.`,
            [{text: 'OK', onPress: () => navigation.navigate('MainTabs', {screen: 'Profile'})}],
          */
        } else {
          throw new Error(addCreditsResponse.message || 'Failed to add credits');
        }
      } catch (apiError: any) {
        Alert.alert(
          'Credits Update Failed',
          'Payment was successful but there was an issue updating your credits. Please contact support.',
          [{text: 'OK'}],
        );
      }
    } catch (error: any) {
      if (error.code !== 0) {
        Alert.alert('Payment Failed', error.description || 'Something went wrong.', [{text: 'OK'}]);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const selectedPlan = plans.find(plan => String(plan.id) === selectedPlanId);
  const finalAmount = selectedPlan ? Math.max(0, selectedPlan.amount - discount) : 0;

  const handleSuccessModalClose = () => {
    setSuccessModal(prev => ({...prev, visible: false}));
    navigation.navigate('MainTabs', {screen: 'Profile'});
  };

  // ── Loading ──
  if (loadingPlans) {
    return (
      <View style={styles.root}>
        <SafeAreaView edges={['top']} style={styles.headerSafeArea}>
          <View style={styles.header}>
            <BackButton />
            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle}>Choose a Plan</Text>
              <Text style={styles.headerSub}>Simple. Transparent. No hidden fees.</Text>
            </View>
            <View style={{width: 40}} />
          </View>
        </SafeAreaView>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading plans...</Text>
        </View>
      </View>
    );
  }

  // ── Main ──
  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Fixed Header */}
      <SafeAreaView edges={['top']} style={styles.headerSafeArea}>
        <View style={styles.header}>
          <BackButton />
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Choose a Plan</Text>
            <Text style={styles.headerSub}>Simple. Transparent. No hidden fees.</Text>
          </View>
          <View style={{width: 40}} />
        </View>
      </SafeAreaView>

      {/* Scrollable content below header */}
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {paddingBottom: 160 + insets.bottom},
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">

        {plans.map(plan => (
          <PlanCard
            key={plan.id}
            plan={plan}
            isSelected={selectedPlanId === String(plan.id)}
            onSelect={handleSelectPlan}
          />
        ))}

        {/* ── Coupon Section ── */}
        <TouchableOpacity
          style={styles.couponToggle}
          activeOpacity={0.7}
          onPress={() => setShowCouponInput(!showCouponInput)}>
          <Icon
            name={showCouponInput ? 'chevron-up-circle-outline' : 'pricetag-outline'}
            size={17}
            color={COLORS.primary}
          />
          <Text style={styles.couponToggleText}>
            {showCouponInput ? 'Hide coupon code' : 'Have a coupon code?'}
          </Text>
        </TouchableOpacity>

        {showCouponInput && (
          <View style={styles.couponBox}>
            {appliedCoupon ? (
              /* Applied state */
              <View style={styles.appliedCouponContainer}>
                <View style={styles.appliedCouponBadge}>
                  <Icon name="checkmark-circle" size={20} color="#4CAF50" />
                  <Text style={styles.appliedCouponText}>{appliedCoupon}</Text>
                  <Text style={styles.discountText}>-₹{discount}</Text>
                </View>
                <TouchableOpacity
                  onPress={handleRemoveCoupon}
                  hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
                  <Icon name="close-circle" size={24} color={COLORS.error} />
                </TouchableOpacity>
              </View>
            ) : (
              /* Input state */
              <View style={styles.couponInputContainer}>
                <TextInput
                  style={styles.couponInput}
                  placeholder="Enter coupon code"
                  placeholderTextColor={COLORS.inputPlaceholder}
                  value={couponCode}
                  onChangeText={setCouponCode}
                  autoCapitalize="characters"
                  editable={!verifyingCoupon}
                />
                <TouchableOpacity
                  style={[
                    styles.applyButton,
                    verifyingCoupon && styles.applyButtonDisabled,
                  ]}
                  onPress={handleVerifyCoupon}
                  disabled={verifyingCoupon}>
                  {verifyingCoupon ? (
                    <ActivityIndicator size="small" color={COLORS.textWhite} />
                  ) : (
                    <Text style={styles.applyButtonText}>Apply</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {discount > 0 && (
              <View style={styles.savingsContainer}>
                <Icon name="pricetag" size={14} color="#4CAF50" />
                <Text style={styles.savingsText}>
                  You're saving ₹{discount} with this coupon!
                </Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Fixed Bottom Bar */}
      <View style={[styles.bottomBar, {paddingBottom: insets.bottom + 14}]}>
        {selectedPlan && (
          <View style={styles.orderSummary}>
            <View>
              <Text style={styles.summaryLabel}>Selected Plan</Text>
              <Text style={styles.summaryPlanName}>
                {selectedPlan.credits} Credits
              </Text>
            </View>
            <View style={{alignItems: 'flex-end'}}>
              {discount > 0 && (
                <Text style={styles.summaryOriginal}>₹{selectedPlan.amount}</Text>
              )}
              <Text style={styles.summaryFinal}>₹{finalAmount}</Text>
            </View>
          </View>
        )}

        <TouchableOpacity
          style={[
            styles.proceedBtn,
            (!selectedPlanId || isProcessing) && styles.proceedBtnDisabled,
          ]}
          onPress={handleProceed}
          disabled={isProcessing || !selectedPlanId}
          activeOpacity={0.88}>
          {isProcessing ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <>
              <Icon name="lock-closed-outline" size={15} color="#FFF" style={{marginRight: 8}} />
              <Text style={styles.proceedBtnText}>
                Pay Securely · ₹{finalAmount}
              </Text>
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.secureNote}>
          🔒 Secured by Razorpay · 256-bit SSL
        </Text>
      </View>

      <Modal
        visible={successModal.visible}
        transparent
        animationType="fade"
        onRequestClose={handleSuccessModalClose}>
        <View style={styles.successBackdrop}>
          <View style={styles.successCard}>
            <View style={styles.successGlow}>
              <View style={styles.successIconCircle}>
                <Icon name="checkmark" size={38} color="#FFFFFF" />
              </View>
            </View>

            <Text style={styles.successTitle}>Payment Successful</Text>
            <Text style={styles.successMessage}>
              Your credits have been added to your account.
            </Text>

            <View style={styles.successAmountBox}>
              <Text style={styles.successAmountLabel}>Amount Paid</Text>
              <Text style={styles.successAmount}>Rs. {successModal.amount}</Text>
            </View>

            <View style={styles.successDetailRow}>
              <Text style={styles.successDetailLabel}>Payment ID</Text>
              <Text style={styles.successDetailValue} numberOfLines={1}>
                {successModal.paymentId}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.successButton}
              activeOpacity={0.88}
              onPress={handleSuccessModalClose}>
              <Text style={styles.successButtonText}>View Profile</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F4F6FA',
  },

  // Header
  headerSafeArea: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEF0F5',
    ...Platform.select({
      android: {elevation: 4},
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.06,
        shadowRadius: 8,
        shadowOffset: {width: 0, height: 2},
      },
    }),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1A202C',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 11,
    color: '#8A97A8',
    marginTop: 2,
  },

  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 15,
    color: '#8A97A8',
  },

  // Scroll
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 20,
  },

  // Plan Card
  card: {
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    ...Platform.select({
      android: {elevation: 3},
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.07,
        shadowRadius: 12,
        shadowOffset: {width: 0, height: 4},
      },
    }),
  },
  cardBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 14,
    minHeight: 24,
  },
  recoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  recoText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '700',
  },
  savingsBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  savingsBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  selectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  selectedText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '700',
  },
  creditsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    marginBottom: 4,
  },
  creditsNumber: {
    fontSize: 38,
    fontWeight: '800',
    letterSpacing: -1,
  },
  creditsUnit: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4A5568',
    marginBottom: 6,
  },
  planDescription: {
    fontSize: 13,
    color: '#718096',
    marginBottom: 14,
    lineHeight: 19,
  },
  divider: {
    height: 1,
    marginBottom: 14,
    borderRadius: 1,
  },
  featuresWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 16,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  pricingBlock: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  priceLabel: {
    fontSize: 13,
    color: '#718096',
  },
  priceStrike: {
    fontSize: 14,
    color: '#A0AEC0',
    textDecorationLine: 'line-through',
  },
  priceOffer: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  validityBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  validityText: {
    fontSize: 11,
    fontWeight: '500',
  },

  // Coupon
  couponToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 14,
  },
  couponToggleText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  couponBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: '#E8ECF0',
    ...Platform.select({
      android: {elevation: 2},
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 8,
        shadowOffset: {width: 0, height: 2},
      },
    }),
  },
  couponInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  couponInput: {
    flex: 1,
    backgroundColor: COLORS.inputBackground,
    borderWidth: 1.5,
    borderColor: COLORS.inputBorder,
    borderRadius: 12,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.textPrimary,
    fontWeight: '600',
    letterSpacing: 1,
  },
  applyButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: 12,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyButtonDisabled: {
    backgroundColor: COLORS.textSecondary,
  },
  applyButtonText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
  },
  appliedCouponContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#E8F5E9',
    padding: SPACING.md,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#4CAF50',
  },
  appliedCouponBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  appliedCouponText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: '#2E7D32',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  discountText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: '#4CAF50',
  },
  savingsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  savingsText: {
    fontSize: FONT_SIZES.sm,
    color: '#4CAF50',
    fontWeight: '500',
  },

  // Bottom Bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#EEF0F5',
    ...Platform.select({
      android: {elevation: 12},
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.10,
        shadowRadius: 16,
        shadowOffset: {width: 0, height: -4},
      },
    }),
  },
  orderSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#8A97A8',
  },
  summaryPlanName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A202C',
  },
  summaryOriginal: {
    fontSize: 12,
    color: '#A0AEC0',
    textDecorationLine: 'line-through',
  },
  summaryFinal: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: -0.5,
  },
  proceedBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      android: {elevation: 4},
      ios: {
        shadowColor: COLORS.primary,
        shadowOpacity: 0.4,
        shadowRadius: 12,
        shadowOffset: {width: 0, height: 4},
      },
    }),
  },
  proceedBtnDisabled: {
    backgroundColor: '#CBD5E0',
    ...Platform.select({
      ios: {shadowOpacity: 0},
    }),
  },
  proceedBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  secureNote: {
    textAlign: 'center',
    fontSize: 11,
    color: '#A0AEC0',
    marginTop: 10,
  },
  successBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.62)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  successCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F4D7D9',
    ...Platform.select({
      android: {elevation: 18},
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.18,
        shadowRadius: 24,
        shadowOffset: {width: 0, height: 12},
      },
    }),
  },
  successGlow: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: '#F7E8E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  successIconCircle: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  successMessage: {
    fontSize: 14,
    lineHeight: 20,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 18,
  },
  successAmountBox: {
    width: '100%',
    borderRadius: 18,
    backgroundColor: '#FFF7F7',
    borderWidth: 1,
    borderColor: '#F3DCDD',
    paddingVertical: 16,
    paddingHorizontal: 14,
    alignItems: 'center',
    marginBottom: 14,
  },
  successAmountLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#8A97A8',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  successAmount: {
    fontSize: 30,
    fontWeight: '900',
    color: COLORS.primary,
  },
  successDetailRow: {
    width: '100%',
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    padding: 12,
    marginBottom: 20,
  },
  successDetailLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#8A97A8',
    marginBottom: 4,
  },
  successDetailValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1F2937',
  },
  successButton: {
    width: '100%',
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      android: {elevation: 4},
      ios: {
        shadowColor: COLORS.primary,
        shadowOpacity: 0.35,
        shadowRadius: 12,
        shadowOffset: {width: 0, height: 6},
      },
    }),
  },
  successButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});

export default SubscriptionScreen;
