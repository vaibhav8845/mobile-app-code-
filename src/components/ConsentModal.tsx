import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import {COLORS, SPACING, FONT_SIZES} from '../constants/theme';
import Icon from 'react-native-vector-icons/Ionicons';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {RootStackParamList} from '../types';

const {width} = Dimensions.get('window');

interface ConsentModalProps {
  isVisible: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

const ConsentModal: React.FC<ConsentModalProps> = ({
  isVisible,
  onAccept,
  onDecline,
}) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const handleViewPrivacyPolicy = () => {
    onDecline(); // Close modal first
    navigation.navigate('PrivacyPolicy');
  };
  return (
    <Modal
      visible={isVisible}
      transparent={true}
      animationType="fade"
      statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View style={styles.iconContainer}>
              <Icon name="shield-checkmark-outline" size={32} color={COLORS.primary} />
            </View>
            <Text style={styles.title}>AI Data Consent</Text>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            <Text style={styles.description}>
              To provide you with the best interview preparation experience, our app uses advanced AI services (like OpenAI and Google Gemini).
            </Text>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>What data is shared?</Text>
              <View style={styles.bulletItem}>
                <Icon name="checkmark-circle" size={18} color={COLORS.primary} />
                <Text style={styles.bulletText}>Resume details and professional background</Text>
              </View>
              <View style={styles.bulletItem}>
                <Icon name="checkmark-circle" size={18} color={COLORS.primary} />
                <Text style={styles.bulletText}>Your interview answers and voice recordings</Text>
              </View>
              <View style={styles.bulletItem}>
                <Icon name="checkmark-circle" size={18} color={COLORS.primary} />
                <Text style={styles.bulletText}>Video recordings for analysis (if enabled)</Text>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Who is it shared with?</Text>
              <Text style={styles.text}>
                Your data is securely sent to our AI partners (OpenAI and Google Gemini) solely for the purpose of generating interview questions, evaluating your responses, and providing feedback.
              </Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Your Privacy Matters</Text>
              <Text style={styles.text}>
                We do not sell your personal data. All third-party AI services we use provide data protection standards equivalent to our own. You can withdraw your consent at any time in your profile settings.
              </Text>
            </View>

            <TouchableOpacity 
              style={styles.privacyLink} 
              onPress={handleViewPrivacyPolicy}>
              <Text style={styles.privacyLinkText}>Read our full Privacy Policy</Text>
              <Icon name="arrow-forward" size={14} color={COLORS.primary} />
            </TouchableOpacity>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity 
              style={styles.declineButton} 
              onPress={onDecline}>
              <Text style={styles.declineButtonText}>Decline</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.acceptButton} 
              onPress={onAccept}>
              <Text style={styles.acceptButtonText}>I Agree & Proceed</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  container: {
    backgroundColor: COLORS.background,
    borderRadius: 20,
    width: '100%',
    maxHeight: '80%',
    padding: SPACING.lg,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary + '15', // 15% opacity
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  title: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  content: {
    marginBottom: SPACING.lg,
  },
  description: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    lineHeight: 22,
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  section: {
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  text: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  bulletItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  bulletText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginLeft: SPACING.sm,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  declineButton: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  declineButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  acceptButton: {
    flex: 2,
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: 12,
    alignItems: 'center',
  },
  acceptButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textWhite,
    fontWeight: '600',
  },
  privacyLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
    padding: SPACING.xs,
  },
  privacyLinkText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '600',
    marginRight: 4,
    textDecorationLine: 'underline',
  },
});

export default ConsentModal;
