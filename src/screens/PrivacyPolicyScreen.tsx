import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {COLORS, SPACING, FONT_SIZES} from '../constants/theme';
import {RootStackParamList} from '../types';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const PrivacyPolicyScreen = () => {
  const navigation = useNavigation<NavigationProp>();

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={COLORS.textWhite} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Privacy Policy</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.effectiveDate}>Effective date: 20th of Feb, 2025</Text>

        <Text style={styles.paragraph}>
          Interviewaxis.com is committed to protecting your privacy. This Privacy Policy explains how we collect, use and safeguard your information when you visit our website, including any other media form, media channel, mobile website, or mobile application related or connected thereto the Site. Please read this privacy policy carefully. If you do not agree with the terms of this privacy policy, please do not access the site.
        </Text>

        <Text style={styles.sectionTitle}>Information We Collect</Text>
        <Text style={styles.subTitle}>Personal Data:</Text>
        <Text style={styles.paragraph}>
          Personally identifiable information, such as your name, email address, phone number, and any other information that you voluntarily provide to us when you register on the Site, participate in a mock interview, or otherwise contact us.
        </Text>

        <Text style={styles.subTitle}>Usage Data:</Text>
        <Text style={styles.paragraph}>
          Non-personal information about how you interact with our website, such as your IP address, browser type, domain names, access times, and referring website addresses. This information is used for the operation of the service, to maintain the quality of the service, and to provide general statistics regarding use of the Interviewaxis.com website.
        </Text>

        <Text style={styles.sectionTitle}>Use of Information</Text>
        <Text style={styles.paragraph}>
          We may use the information we collect in the following ways:
        </Text>
        <Text style={styles.bulletPoint}>• To operate and maintain the Site;</Text>
        <Text style={styles.bulletPoint}>• To personalize your experience on the Site and to deliver customized content;</Text>
        <Text style={styles.bulletPoint}>• To send you administrative communications, such as administrative emails, confirmation emails, technical notices, updates on policies, or security alerts;</Text>
        <Text style={styles.bulletPoint}>• To respond to your comments or inquiries;</Text>
        <Text style={styles.bulletPoint}>• To provide you with user support;</Text>
        <Text style={styles.bulletPoint}>• To track and measure advertising on the Site;</Text>
        <Text style={styles.bulletPoint}>• To protect, investigate, and deter against unauthorized or illegal activity.</Text>

        <Text style={styles.sectionTitle}>Disclosure of Information</Text>
        <Text style={styles.paragraph}>
          We may disclose your information to third parties only in the following circumstances:
        </Text>
        <Text style={styles.bulletPoint}>• With your consent;</Text>
        <Text style={styles.bulletPoint}>• To comply with legal obligations;</Text>
        <Text style={styles.bulletPoint}>• To protect and defend our rights and property.</Text>

        <Text style={styles.sectionTitle}>AI Data Processing & Third-Party Sharing</Text>
        <Text style={styles.paragraph}>
          To provide core features such as AI-powered mock interviews and intelligent resume building, our app utilizes advanced AI services including OpenAI and Google Gemini.
        </Text>
        
        <Text style={styles.subTitle}>1. What data we collect and share:</Text>
        <Text style={styles.bulletPoint}>• Resume Content: Information such as work history, education, skills, and contact details provided during resume generation or modification.</Text>
        <Text style={styles.bulletPoint}>• Interview Responses: Your text, audio, and video responses during mock interviews, which are analyzed to provide feedback.</Text>
        <Text style={styles.bulletPoint}>• Profile Information: Basic account details required to personalize the AI experience.</Text>
        
        <Text style={styles.subTitle}>2. How we collect this data:</Text>
        <Text style={styles.paragraph}>
          We collect this data directly from you when you upload a resume, type responses, or record audio/video during an interview session within the app.
        </Text>

        <Text style={styles.subTitle}>3. All uses of this data:</Text>
        <Text style={styles.bulletPoint}>• To generate tailored interview questions based on your background.</Text>
        <Text style={styles.bulletPoint}>• To evaluate your performance and provide constructive feedback.</Text>
        <Text style={styles.bulletPoint}>• To suggest improvements for your resume and professional profile.</Text>
        <Text style={styles.bulletPoint}>• To improve the accuracy and relevance of our AI-driven features.</Text>

        <Text style={styles.subTitle}>4. Third-Party AI Providers & Data Protection:</Text>
        <Text style={styles.paragraph}>
          Your data is shared with OpenAI and Google Gemini. We confirm that these third-party AI services provide data protection and security standards that are equal to or exceed our own. They are contractually prohibited from using your personal data to train their models or for any purpose other than providing the requested AI service to you.
        </Text>

        <Text style={styles.sectionTitle}>User Rights & Consent</Text>
        <Text style={styles.paragraph}>
          We require your explicit consent before any of your personal data is shared with AI services. You will be presented with a consent dialog within the app before accessing AI-powered features. You have the right to withdraw your consent at any time through the app settings, though this may disable certain functionalities like AI-driven interviews.
        </Text>

        <Text style={styles.sectionTitle}>Security of Information</Text>
        <Text style={styles.paragraph}>
          We use commercially reasonable methods to protect your personal information from unauthorized access or disclosure. However, we cannot guarantee the security of information transmitted over the internet.
        </Text>

        <Text style={styles.sectionTitle}>Third-Party Links</Text>
        <Text style={styles.paragraph}>
          The Site may contain links to third-party websites. We have no control over the privacy practices or the content of these websites. As such, we are not responsible for the content or the privacy policies of those third-party websites.
        </Text>

        <Text style={styles.sectionTitle}>Changes to This Privacy Policy</Text>
        <Text style={styles.paragraph}>
          We may update this Privacy Policy from time to time in order to reflect, for example, changes to our practices or for other operational, legal, or regulatory reasons.
        </Text>

        <Text style={styles.sectionTitle}>Contact Us</Text>
        <Text style={styles.paragraph}>
          If you have any questions about this Privacy Policy, please contact us at: info@interviewaxis.com
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.profile,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.textWhite,
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
  },
  effectiveDate: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  subTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  paragraph: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    lineHeight: 24,
    marginBottom: SPACING.sm,
  },
  bulletPoint: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    lineHeight: 24,
    marginLeft: SPACING.md,
    marginBottom: SPACING.xs,
  },
});

export default PrivacyPolicyScreen;
