import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../../constants/theme';
import CustomInput from '../CustomInput';
// Removed CustomCheckbox to match web layout (no "I currently work here" checkbox)
import {ResumeExperience} from '../../types';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface ResumeExperienceFormProps {
  experiences: ResumeExperience[];
  onAdd: () => void;
  onUpdate: (index: number, field: keyof ResumeExperience, value: any) => void;
  onRemove: (index: number) => void;
}

const ResumeExperienceForm: React.FC<ResumeExperienceFormProps> = ({
  experiences,
  onAdd,
  onUpdate,
  onRemove,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.sectionTitle}>Work Experience</Text>
          <Text style={styles.sectionDescription}>
            Add your work experience, starting with the most recent.
          </Text>
        </View>
      </View>

      {experiences.map((exp, index) => (
        <View key={exp.id} style={styles.experienceCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Experience {index + 1}</Text>
            <TouchableOpacity
              onPress={() => onRemove(index)}
              style={styles.removeButton}>
              <Icon name="delete-outline" size={24} color={COLORS.error} />
            </TouchableOpacity>
          </View>

          <CustomInput
            label="Company"
            value={exp.company}
            onChangeText={(text) => onUpdate(index, 'company', text)}
            placeholder="Google Inc."
          />

          <CustomInput
            label="Position"
            value={exp.position}
            onChangeText={(text) => onUpdate(index, 'position', text)}
            placeholder="Software Engineer"
          />

          <CustomInput
            label="Date or Date Range"
            value={(exp as any).dateRange || ''}
            onChangeText={(text) => onUpdate(index, 'dateRange' as any, text)}
            placeholder="March 2023 - Present"
          />

          <CustomInput
            label="Location"
            value={exp.location}
            onChangeText={(text) => onUpdate(index, 'location', text)}
            placeholder="San Francisco, CA"
          />

          <CustomInput
            label="Website"
            value={(exp as any).website || ''}
            onChangeText={(text) => onUpdate(index, 'website' as any, text)}
            placeholder="https://example.com"
            autoCapitalize="none"
            keyboardType="url"
          />

          <CustomInput
            label="Summary"
            value={exp.description}
            onChangeText={(text) => onUpdate(index, 'description', text)}
            placeholder="Describe your responsibilities and achievements..."
            multiline
            numberOfLines={6}
            style={styles.textArea}
          />
        </View>
      ))}

      <TouchableOpacity style={styles.addButton} onPress={onAdd}>
        <Icon name="plus-circle" size={24} color={COLORS.primary} />
        <Text style={styles.addButtonText}>Add Experience</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  sectionDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  experienceCard: {
    backgroundColor: COLORS.backgroundGray,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  cardTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  removeButton: {
    padding: SPACING.xs,
  },
  dateRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  dateLabel: {
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  dateField: {
    flex: 1,
  },
  checkboxContainer: {
    marginVertical: SPACING.sm,
  },
  textArea: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    gap: SPACING.xs,
  },
  addButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.primary,
  },
});

export default ResumeExperienceForm;
