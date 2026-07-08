import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../../constants/theme';
import CustomInput from '../CustomInput';
import {ResumeSkill} from '../../types';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface ResumeSkillsFormProps {
  skills: ResumeSkill[];
  onAdd: () => void;
  onUpdate: (index: number, field: keyof ResumeSkill, value: any) => void;
  onRemove: (index: number) => void;
}

const SKILL_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Expert'] as const;

const ResumeSkillsForm: React.FC<ResumeSkillsFormProps> = ({
  skills,
  onAdd,
  onUpdate,
  onRemove,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.sectionTitle}>Skills</Text>
          <Text style={styles.sectionDescription}>
            Add your technical and professional skills.
          </Text>
        </View>
      </View>

      {skills.map((skill, index) => (
        <View key={skill.id} style={styles.skillCard}>
          <View style={styles.skillRow}>
            <View style={styles.skillNameField}>
              <CustomInput
                label="Skill Name"
                value={skill.name}
                onChangeText={(text) => onUpdate(index, 'name', text)}
                placeholder="JavaScript, Project Management, etc."
              />
            </View>
            <TouchableOpacity
              onPress={() => onRemove(index)}
              style={styles.removeButton}>
              <Icon name="close-circle" size={28} color={COLORS.error} />
            </TouchableOpacity>
          </View>

          <Text style={styles.levelLabel}>Proficiency Level</Text>
          <View style={styles.levelButtonsRow}>
            <View style={styles.levelSliderRow}>
              <TouchableOpacity
                style={styles.levelAdjustButton}
                onPress={() => {
                  const newVal = Math.max(1, (skill.levelValue || 2) - 1);
                  const levelName = SKILL_LEVELS[newVal - 1];
                  onUpdate(index, 'levelValue' as any, newVal);
                  onUpdate(index, 'level', levelName as any);
                }}>
                <Icon name="minus" size={18} color={COLORS.textPrimary} />
              </TouchableOpacity>

              <View style={styles.sliderTrack}>
                {/* Simple segmented track */}
                {[1,2,3,4].map((seg) => (
                  <View key={seg} style={[styles.sliderSegment, (skill.levelValue || 2) >= seg && styles.sliderSegmentActive]} />
                ))}
              </View>

              <TouchableOpacity
                style={styles.levelAdjustButton}
                onPress={() => {
                  const newVal = Math.min(4, (skill.levelValue || 2) + 1);
                  const levelName = SKILL_LEVELS[newVal - 1];
                  onUpdate(index, 'levelValue' as any, newVal);
                  onUpdate(index, 'level', levelName as any);
                }}>
                <Icon name="plus" size={18} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.levelNumber}>{skill.levelValue || 2}</Text>
          </View>

          <CustomInput
            label="Description"
            value={skill.description || ''}
            onChangeText={(text) => onUpdate(index, 'description' as any, text)}
            placeholder="Short description"
          />

          <CustomInput
            label="Keywords"
            value={(skill.keywords || []).join(', ')}
            onChangeText={(text) => onUpdate(index, 'keywords' as any, text.split(',').map(s => s.trim()).filter(Boolean))}
            placeholder="Add keywords separated by commas"
          />
        </View>
      ))}

      <TouchableOpacity style={styles.addButton} onPress={onAdd}>
        <Icon name="plus-circle" size={24} color={COLORS.primary} />
        <Text style={styles.addButtonText}>Add Skill</Text>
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
  skillCard: {
    backgroundColor: COLORS.backgroundGray,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  skillRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  skillNameField: {
    flex: 1,
  },
  removeButton: {
    paddingTop: 30,
  },
  levelLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
    marginTop: SPACING.xs,
  },
  levelButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  levelButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  levelButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  levelButtonText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  levelButtonTextActive: {
    color: COLORS.textWhite,
    fontWeight: '600',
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
  levelButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  levelSliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
  },
  levelAdjustButton: {
    padding: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  sliderTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: COLORS.divider,
  },
  sliderSegment: {
    flex: 1,
    height: '100%',
    backgroundColor: COLORS.divider,
  },
  sliderSegmentActive: {
    backgroundColor: COLORS.primary,
  },
  levelNumber: {
    marginLeft: SPACING.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
});

export default ResumeSkillsForm;
