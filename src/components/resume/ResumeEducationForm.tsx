import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../../constants/theme';
import CustomInput from '../CustomInput';
import CustomCheckbox from '../CustomCheckbox';
import {ResumeEducation} from '../../types';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface ResumeEducationFormProps {
  education: ResumeEducation[];
  onAdd: () => void;
  onUpdate: (index: number, field: keyof ResumeEducation, value: any) => void;
  onRemove: (index: number) => void;
}

const ResumeEducationForm: React.FC<ResumeEducationFormProps> = ({
  education,
  onAdd,
  onUpdate,
  onRemove,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.sectionTitle}>Education</Text>
          <Text style={styles.sectionDescription}>
            Add your educational background.
          </Text>
        </View>
      </View>

      {education.map((edu, index) => (
        <View key={edu.id} style={styles.educationCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Education {index + 1}</Text>
            <TouchableOpacity
              onPress={() => onRemove(index)}
              style={styles.removeButton}>
              <Icon name="delete-outline" size={24} color={COLORS.error} />
            </TouchableOpacity>
          </View>

          <CustomInput
            label="Institution"
            value={edu.institution}
            onChangeText={(text) => onUpdate(index, 'institution', text)}
            placeholder="Stanford University"
          />

          <CustomInput
            label="Type of Study"
            value={edu.degree}
            onChangeText={(text) => onUpdate(index, 'degree', text)}
            placeholder="Bachelor of Science"
          />

          <CustomInput
            label="Area of Study"
            value={edu.field}
            onChangeText={(text) => onUpdate(index, 'field', text)}
            placeholder="Computer Science"
          />

          <CustomInput
            label="Score"
            value={edu.gpa || ''}
            onChangeText={(text) => onUpdate(index, 'gpa', text)}
            placeholder="9.2 GPA"
            keyboardType="decimal-pad"
          />

          <CustomInput
            label="Date or Date Range"
            value={(edu as any).dateRange || ''}
            onChangeText={(text) => onUpdate(index, 'dateRange' as any, text)}
            placeholder="March 2018 - May 2022"
          />

          <CustomInput
            label="Website"
            value={(edu as any).website || ''}
            onChangeText={(text) => onUpdate(index, 'website' as any, text)}
            placeholder="https://example.edu"
            autoCapitalize="none"
            keyboardType="url"
          />

          <CustomInput
            label="Description"
            value={edu.description}
            onChangeText={(text) => onUpdate(index, 'description', text)}
            placeholder="Relevant coursework, achievements, activities..."
            multiline
            numberOfLines={4}
            style={styles.textArea}
          />
        </View>
      ))}

      <TouchableOpacity style={styles.addButton} onPress={onAdd}>
        <Icon name="plus-circle" size={24} color={COLORS.primary} />
        <Text style={styles.addButtonText}>Add Education</Text>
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
  educationCard: {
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
  row: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  // legacy two-column helpers removed because mobile layout uses single-column
  halfWidth: {
    flex: 1,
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

export default ResumeEducationForm;
