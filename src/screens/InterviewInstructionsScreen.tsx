import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants/theme';
import { RootStackParamList } from '../types';
import { useAppSelector } from '../store/hooks';
import { apiService } from '../services/api';
import { useAIConsent } from '../hooks/useAIConsent';
import { ConsentModal } from '../components';
import { Alert, Modal } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

type NavProp = NativeStackNavigationProp<RootStackParamList, 'InterviewInstructions'>;
type RouteProps = RouteProp<RootStackParamList, 'InterviewInstructions'>;

export const INSTRUCTIONS: string[] = [
  '1. Find a calm and quiet environment free from distractions.',
  '2. Ensure your pronunciation is clear and easy to understand while answering.',
  '3. Make sure your internet connection is stable throughout the interview.',
  '4. Speak at a moderate pace to ensure clarity.',
  '5. You are permitted to skip up to 5 questions during the interview.',
  '6. You will have 2 minutes to respond to each question once it is provided by the bot.',
  '7. After completing your answer, click the submit button.',
  '8. Click the next button for next question after you have submitted each answer.',
  '9. You are not allowed to return to previous questions; doing so will result in the termination of your interview.',
  '10. Once the bot finishes asking question, the mike will automatically get unmute after 5 seconds for the user to start answering.',
  '11. Opening a new tab will result in the termination of your interview.',
  '12. Report will be generated automatically upon the completion of the interview after submitting the last answer.',
];

const InterviewInstructionsScreen = () => {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<RouteProps>();
  const insets = useSafeAreaInsets();
  const token = useAppSelector(state => state.auth.token);
  const {hasConsented, saveConsent} = useAIConsent();
  const [showConsentModal, setShowConsentModal] = React.useState(false);
  const [showSelectionModal, setShowSelectionModal] = React.useState(false);

  const { categoryId, subcategoryId, selectedTechnologies, selectedTechnologyIds, level, customFields } = route.params;

  const handleStart = async () => {
    if (!hasConsented) {
      setShowConsentModal(true);
      return;
    }
    setShowSelectionModal(true);
  };

  const navigateToInterview = async (type: 'video' | 'static') => {
    setShowSelectionModal(false);

    const selectedFields = customFields || {
      domain: 'Information Technology',
      technology: selectedTechnologies, // Now an array
      technologyIds: selectedTechnologyIds, // Array of IDs
      level: level,
    };

    // Call checkCredits API to deduct credit when interview starts
    if (token) {
      try {
        const creditResponse = await apiService.checkCredits(token);
      } catch (error: any) {
      }
    }

    if (type === 'video') {
      navigation.navigate('InterviewVideo', {
        selectedFields,
      });
    } else {
      navigation.navigate('InterviewAudio', {
        selectedFields,
      });
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: SPACING.xl }}>
      <View style={[styles.header, { paddingTop: insets.top + SPACING.sm }]}>
        <Text style={styles.title}>Instructions</Text>
      </View>
      <View style={styles.instructionsBox}>
        {INSTRUCTIONS.map((t: string, i: number) => (
          <Text key={i} style={styles.instructionText}>
            {t}
          </Text>
        ))}
      </View>
      <View style={styles.actionsRow}>
        <TouchableOpacity style={styles.prevButton} onPress={() => navigation.goBack()}>
          <Text style={{ color: COLORS.textWhite }}>Previous</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.startButton}
          onPress={handleStart}
        >
          <Text style={{ color: COLORS.textWhite }}>Next</Text>
        </TouchableOpacity>
      </View>

      <ConsentModal
        isVisible={showConsentModal}
        onAccept={async () => {
          await saveConsent(true);
          setShowConsentModal(false);
          handleStart();
        }}
        onDecline={() => {
          setShowConsentModal(false);
          Alert.alert(
            'Consent Required',
            'You must agree to the data processing terms to use the AI mock interview feature.',
            [{ text: 'OK' }]
          );
        }}
      />

      <Modal
        visible={showSelectionModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowSelectionModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Choose Interview Format</Text>
            <Text style={styles.modalSubtitle}>Select how you would like to conduct your interview</Text>
            
            <View style={styles.optionsContainer}>
              <TouchableOpacity 
                style={styles.optionCard}
                onPress={() => navigateToInterview('video')}
              >
                <View style={[styles.iconContainer, { backgroundColor: '#E3F2FD' }]}>
                  <Icon name="videocam" size={32} color="#1976D2" />
                </View>
                <Text style={styles.optionTitle}>Video Interview</Text>
                <Text style={styles.optionDescription}>Live video interaction with AI interviewer</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.optionCard}
                onPress={() => navigateToInterview('static')}
              >
                <View style={[styles.iconContainer, { backgroundColor: '#E8F5E9' }]}>
                  <Icon name="mic" size={32} color="#388E3C" />
                </View>
                <Text style={styles.optionTitle}>Static Interview</Text>
                <Text style={styles.optionDescription}>Audio-based interaction with static background</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity 
              style={styles.cancelButton}
              onPress={() => setShowSelectionModal(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.backgroundGray },
  header: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm },
  title: { fontSize: FONT_SIZES.xxl, fontWeight: '700', color: COLORS.textPrimary },
  instructionsBox: { backgroundColor: COLORS.background, margin: SPACING.md, padding: SPACING.md, borderRadius: BORDER_RADIUS.md },
  instructionText: { marginBottom: SPACING.sm, color: COLORS.textSecondary },
  actionsRow: { flexDirection: 'row', justifyContent: 'flex-end', marginHorizontal: SPACING.md, marginTop: SPACING.md, gap: SPACING.md },
  prevButton: { backgroundColor: '#D0531B', padding: SPACING.sm, borderRadius: BORDER_RADIUS.md, paddingHorizontal: SPACING.lg },
  startButton: { backgroundColor: COLORS.primary, padding: SPACING.sm, borderRadius: BORDER_RADIUS.md, paddingHorizontal: SPACING.lg, marginLeft: SPACING.md },
  disabledButton: { opacity: 0.6 },
  
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  modalContent: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.xl,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  modalSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xl,
  },
  optionsContainer: {
    width: '100%',
    gap: SPACING.md,
  },
  optionCard: {
    backgroundColor: COLORS.backgroundGray,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    flexDirection: 'column',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  optionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  cancelButton: {
    marginTop: SPACING.xl,
    padding: SPACING.sm,
  },
  cancelButtonText: {
    color: COLORS.textSecondary,
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
  },
});

export default InterviewInstructionsScreen;
