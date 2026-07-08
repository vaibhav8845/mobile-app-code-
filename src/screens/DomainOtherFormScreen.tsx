import React, {useState} from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {BORDER_RADIUS, COLORS, FONT_SIZES, SPACING} from '../constants/theme';
import {RootStackParamList} from '../types';

type NavProp = NativeStackNavigationProp<RootStackParamList, 'DomainOtherForm'>;

const DomainOtherFormScreen = () => {
  const navigation = useNavigation<NavProp>();
  const insets = useSafeAreaInsets();
  const [jobDescription, setJobDescription] = useState('');
  const [experience, setExperience] = useState('');
  const [technology, setTechnology] = useState('');

  const handleNext = () => {
    const trimmedJobDescription = jobDescription.trim();
    const trimmedExperience = experience.trim();
    const trimmedTechnology = technology.trim();

    if (!trimmedJobDescription || !trimmedExperience) {
      Alert.alert('Missing Details', 'Please enter job description and experience.');
      return;
    }

    const selectedTechnology = trimmedTechnology || 'Custom Interview';

    navigation.navigate('InterviewInstructions', {
      categoryId: 8,
      subcategoryId: 0,
      selectedTechnologies: [selectedTechnology],
      selectedTechnologyIds: [0],
      level: 'custom',
      customFields: {
        domain: 'Others',
        technology: [selectedTechnology],
        technologyIds: [0],
        level: 'custom',
        experience: trimmedExperience,
        jobDescription: trimmedJobDescription,
        industryId: 8,
        interviewType: 'custom',
      },
    });
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, {paddingTop: insets.top + SPACING.md}]}>
        <Text style={styles.title}>Custom Interview</Text>

        <View style={styles.form}>
          <Text style={styles.label}>Job Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={jobDescription}
            onChangeText={setJobDescription}
            placeholder="Paste job description here"
            placeholderTextColor={COLORS.textSecondary}
            multiline
            textAlignVertical="top"
          />

          <Text style={styles.label}>Experience</Text>
          <TextInput
            style={styles.input}
            value={experience}
            onChangeText={setExperience}
            placeholder="Example: 2 years"
            placeholderTextColor={COLORS.textSecondary}
          />

          <Text style={styles.label}>Technology or Role</Text>
          <TextInput
            style={styles.input}
            value={technology}
            onChangeText={setTechnology}
            placeholder="Example: React Native Developer"
            placeholderTextColor={COLORS.textSecondary}
          />
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.prevButton} onPress={() => navigation.goBack()}>
            <Text style={styles.buttonText}>Previous</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
            <Text style={styles.buttonText}>Next</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: COLORS.backgroundGray},
  content: {padding: SPACING.md, paddingBottom: SPACING.xl},
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.lg,
  },
  form: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
  },
  label: {
    color: COLORS.textPrimary,
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    marginBottom: SPACING.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    color: COLORS.textPrimary,
    fontSize: FONT_SIZES.md,
    marginBottom: SPACING.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.background,
  },
  textArea: {
    minHeight: 160,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: SPACING.md,
    marginTop: SPACING.lg,
  },
  prevButton: {
    backgroundColor: '#D0531B',
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.lg,
  },
  nextButton: {
    backgroundColor: COLORS.primary,
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.lg,
  },
  buttonText: {color: COLORS.textWhite, fontWeight: '600'},
});

export default DomainOtherFormScreen;
