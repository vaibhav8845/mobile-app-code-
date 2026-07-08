import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../../constants/theme';
import CustomInput from '../CustomInput';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface ResumeLanguagesFormProps {
  languages: Array<string | {name: string; description?: string; level?: number}>;
  onAdd: () => void;
  onUpdate: (index: number, field: 'name' | 'description' | 'level', value: any) => void;
  onRemove: (index: number) => void;
}

const ResumeLanguagesForm: React.FC<ResumeLanguagesFormProps> = ({
  languages,
  onAdd,
  onUpdate,
  onRemove,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.sectionTitle}>Languages</Text>
          <Text style={styles.sectionDescription}>
            Add languages you speak, a short description, and set a level (1-5).
          </Text>
        </View>
      </View>

      {languages.map((lang, index) => {
  const name = typeof lang === 'string' ? lang : lang?.name || '';
  const desc = typeof lang === 'string' ? '' : lang?.description || '';
  const lvl = typeof lang === 'string' ? 1 : lang?.level || 1;
        return (
          <View key={index} style={styles.card}>
            <View style={styles.row}>
              <View style={styles.field}> 
                <CustomInput
                  label="Language"
                  value={name}
                  onChangeText={(text) => onUpdate(index, 'name', text)}
                  placeholder="English, Spanish, etc."
                />
              </View>

              <TouchableOpacity onPress={() => onRemove(index)} style={styles.removeButton}>
                <Icon name="close-circle" size={28} color={COLORS.error} />
              </TouchableOpacity>
            </View>

            <CustomInput
              label="Description"
              value={desc}
              onChangeText={(text) => onUpdate(index, 'description', text)}
              placeholder="Short description (e.g. Native, Professional)"
            />

            <Text style={styles.levelLabel}>Level</Text>
            <View style={styles.levelButtonsRow}>
              <View style={styles.levelSliderRow}>
                <TouchableOpacity
                  style={styles.levelAdjustButton}
                  onPress={() => onUpdate(index, 'level', Math.max(1, lvl - 1))}>
                  <Icon name="minus" size={18} color={COLORS.textPrimary} />
                </TouchableOpacity>

                <View style={styles.sliderTrack}>
                  {[1,2,3,4,5].map((seg) => (
                    <View key={seg} style={[styles.sliderSegment, lvl >= seg && styles.sliderSegmentActive]} />
                  ))}
                </View>

                <TouchableOpacity
                  style={styles.levelAdjustButton}
                  onPress={() => onUpdate(index, 'level', Math.min(5, lvl + 1))}>
                  <Icon name="plus" size={18} color={COLORS.textPrimary} />
                </TouchableOpacity>
              </View>
              <Text style={styles.levelNumber}>{lvl}</Text>
            </View>
          </View>
        );
      })}

      <TouchableOpacity style={styles.addButton} onPress={onAdd}>
        <Icon name="plus-circle" size={24} color={COLORS.primary} />
        <Text style={styles.addButtonText}>Add Language</Text>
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
  },
  card: {
    backgroundColor: COLORS.backgroundGray,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  field: {
    flex: 1,
  },
  removeButton: {
    paddingTop: 30,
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
  levelLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
    marginTop: SPACING.xs,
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

export default ResumeLanguagesForm;
