import React, {useState} from 'react';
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
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {COLORS, SPACING, FONT_SIZES} from '../constants/theme';
import {RootStackParamList} from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface FAQItem {
  id: number;
  question: string;
  answer: string;
}

const FAQScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const faqData: FAQItem[] = [
    {
      id: 1,
      question: 'Does InterviewAxis offer a free trial?',
      answer: 'Yes, InterviewAxis offers a free trial period for new users to explore our platform and experience mock interviews.',
    },
    {
      id: 2,
      question: 'What industries does InterviewAxis cover?',
      answer: 'InterviewAxis covers a wide range of industries including technology, finance, healthcare, marketing, and many more. We provide industry-specific interview questions and scenarios.',
    },
    {
      id: 3,
      question: 'Does InterviewAxis provide real-time feedback during interviews?',
      answer: 'Yes, InterviewAxis provides real-time feedback during mock interviews, including suggestions for improvement, body language tips, and detailed analysis of your responses.',
    },
    {
      id: 4,
      question: 'How can I reach customer support?',
      answer: 'You can reach our customer support team through email at info@interviewaxis.com, or through the help section in the app. We typically respond within 24 hours.',
    },
    {
      id: 5,
      question: 'Does InterviewAxis provide tools for resume building?',
      answer: 'Yes, InterviewAxis includes comprehensive resume building tools with multiple templates, customization options, and AI-powered suggestions to help you create professional resumes.',
    },
    {
      id: 6,
      question: 'How does InterviewAxis help me improve my interview skills over time?',
      answer: 'InterviewAxis tracks your progress over time, provides detailed analytics on your performance, offers personalized improvement suggestions, and allows you to practice with increasingly challenging scenarios.',
    },
  ];

  const toggleExpanded = (id: number) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={COLORS.textWhite} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Help & Support</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Frequently Asked Questions</Text>
        <Text style={styles.subtitle}>
          Here are the most frequently asked questions you may check before getting started
        </Text>

        {faqData.map((item) => (
          <View key={item.id} style={styles.faqItem}>
            <TouchableOpacity
              style={styles.questionContainer}
              onPress={() => toggleExpanded(item.id)}>
              <Text style={styles.question}>{item.question}</Text>
              <Icon
                name={expandedId === item.id ? 'chevron-up' : 'chevron-down'}
                size={24}
                color={COLORS.textSecondary}
              />
            </TouchableOpacity>
            {expandedId === item.id && (
              <View style={styles.answerContainer}>
                <Text style={styles.answer}>{item.answer}</Text>
              </View>
            )}
          </View>
        ))}

        <View style={styles.contactSection}>
          <Text style={styles.contactTitle}>Still need help?</Text>
          <Text style={styles.contactText}>
            If you have any other questions or need assistance, please contact us at:
          </Text>
          <Text style={styles.contactEmail}>info@interviewaxis.com</Text>
          <Text style={styles.contactPhone}>+91 7798925200</Text>
        </View>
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
  title: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xl,
  },
  faqItem: {
    backgroundColor: COLORS.backgroundGray,
    borderRadius: 8,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  questionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
  },
  question: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.textPrimary,
    lineHeight: 24,
  },
  answerContainer: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  answer: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    lineHeight: 24,
  },
  contactSection: {
    backgroundColor: COLORS.backgroundGray,
    borderRadius: 8,
    padding: SPACING.lg,
    marginTop: SPACING.md,
    marginBottom: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  contactTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  contactText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
    lineHeight: 24,
  },
  contactEmail: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.profile,
    marginBottom: SPACING.xs,
  },
  contactPhone: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.profile,
  },
});

export default FAQScreen;
