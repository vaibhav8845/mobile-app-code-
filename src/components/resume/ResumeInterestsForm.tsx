import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../../constants/theme';
import CustomInput from '../CustomInput';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface InterestItem {
  id?: string;
  name?: string;
  keywords?: string[];
}

interface ResumeInterestsFormProps {
  interests: InterestItem[];
  onAdd: () => void;
  onUpdate: (index: number, field: 'name' | 'keywords', value: any) => void;
  onRemove: (index: number) => void;
}

const ResumeInterestsForm: React.FC<ResumeInterestsFormProps> = ({interests, onAdd, onUpdate, onRemove}) => {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.sectionTitle}>Interests</Text>
          <Text style={styles.sectionDescription}>
            Add your interests or hobbies. You can add keywords for each interest.
          </Text>
        </View>
      </View>

      {interests.map((interest, index) => (
        <View key={interest.id || index} style={styles.card}>
          <View style={styles.row}>
            <View style={styles.field}>
              <CustomInput
                label="Title"
                value={interest.name || ''}
                onChangeText={(text) => onUpdate(index, 'name', text)}
                placeholder="e.g. Blogging, Hiking"
              />
            </View>
            <TouchableOpacity onPress={() => onRemove(index)} style={styles.removeButton}>
              <Icon name="close-circle" size={28} color={COLORS.error} />
            </TouchableOpacity>
          </View>

          <CustomInput
            label="Keywords"
            value={(interest.keywords || []).join(', ')}
            onChangeText={(text) => onUpdate(index, 'keywords', text.split(',').map(s => s.trim()).filter(Boolean))}
            placeholder="Add keywords separated by commas"
          />
        </View>
      ))}

      <TouchableOpacity style={styles.addButton} onPress={onAdd}>
        <Icon name="plus-circle" size={24} color={COLORS.primary} />
        <Text style={styles.addButtonText}>Add Interest</Text>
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
});

export default ResumeInterestsForm;
