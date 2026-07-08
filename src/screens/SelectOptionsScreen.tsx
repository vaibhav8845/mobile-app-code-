import React from 'react';
import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Platform,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../constants/theme';
import {RootStackParamList} from '../types';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

type SelectOptionsNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'SelectOptions'
>;

const SelectOptionsScreen = () => {
  const navigation = useNavigation<SelectOptionsNavigationProp>();
  const insets = useSafeAreaInsets();

  const handleResume = () => {
    navigation.navigate('MainTabs', {screen: 'Resume'} as any);
  };
  const handleInterview = () => {
    navigation.navigate('MainTabs', {screen: 'Interview'} as any);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{paddingBottom: SPACING.xl}}>
      <View
        style={[
          styles.header,
          {paddingTop: insets.top + SPACING.sm, paddingBottom: SPACING.md},
        ]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Options</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.body}>
        <Text style={styles.description}>
          Choose how you would like to continue your journey today.
        </Text>

         <TouchableOpacity
          style={[styles.optionCard, styles.interviewOption]}
          activeOpacity={0.92}
          onPress={handleInterview}>
          <Image
            source={require('../assets/option_interview.png')}
            style={styles.optionImage}
            resizeMode="contain"
          />
          <Text style={styles.optionTitle}>Interview</Text>
          <Text style={styles.optionText}>
            Skill assessment, customized questions, real-time feedback,
            detailed analytics, historical data, course recommendations, credit
            management.
          </Text>
          <View style={[styles.callToAction, styles.interviewCTA]}>
            <Text style={[styles.callToActionText, styles.interviewCTAText]}>
              Get Started
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.optionCard, styles.resumeOption]}
          activeOpacity={0.92}
          onPress={handleResume}>
          <Image
            source={require('../assets/option_resume.png')}
            style={styles.optionImage}
            resizeMode="contain"
          />
          <Text style={styles.optionTitle}>Build Your Resume</Text>
          <Text style={styles.optionText}>
            Professional templates, easy editing, customizable sections,
            industry-specific suggestions, step-by-step guide, export options,
            online storage.
          </Text>
          <View style={[styles.callToAction, styles.resumeCTA]}>
            <Text style={[styles.callToActionText, styles.resumeCTAText]}>
              Build Now
            </Text>
          </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BORDER_RADIUS.md,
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
    height: 44,
  },
  body: {
    marginHorizontal: SPACING.md,
    marginTop: SPACING.lg,
  },
  description: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  optionCard: {
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    backgroundColor: COLORS.background,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.shadow,
        shadowOffset: {width: 0, height: 8},
        shadowOpacity: 0.08,
        shadowRadius: 12,
      },
      android: {
        elevation: 3,
      },
      default: {},
    }),
  },
  resumeOption: {
    borderColor: '#F97316',
    backgroundColor: '#FFF7F1',
  },
  interviewOption: {
    borderColor: '#111827',
    backgroundColor: '#F3F4F6',
  },
  optionImage: {
    width: 80,
    height: 80,
    marginBottom: SPACING.md,
  },
  optionTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  optionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  callToAction: {
    alignSelf: 'flex-start',
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  resumeCTA: {
    backgroundColor: '#F9731620',
  },
  interviewCTA: {
    backgroundColor: '#11182720',
  },
  callToActionText: {
    fontWeight: '600',
    fontSize: FONT_SIZES.md,
  },
  resumeCTAText: {
    color: '#C2410C',
  },
  interviewCTAText: {
    color: COLORS.secondary,
  },
});

export default SelectOptionsScreen;
