import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../../constants/theme';
import CustomInput from '../CustomInput';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface ReferenceItem {
  id?: string;
  name?: string;
  description?: string;
  website?: string;
  summary?: string;
}

interface ResumeReferencesFormProps {
  references: ReferenceItem[];
  onAdd: () => void;
  onUpdate: (index: number, field: keyof ReferenceItem, value: string) => void;
  onRemove: (index: number) => void;
}

const ResumeReferencesForm: React.FC<ResumeReferencesFormProps> = ({references, onAdd, onUpdate, onRemove}) => {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.sectionTitle}>References</Text>
          <Text style={styles.sectionDescription}>
            Add professional references. Include name, description, website and a short summary.
          </Text>
        </View>
      </View>

      {references.map((ref, index) => (
        <View key={ref.id || index} style={styles.card}>
          <View style={styles.row}>
            <View style={styles.field}>
              <CustomInput
                label="Name"
                value={ref.name || ''}
                onChangeText={(text) => onUpdate(index, 'name', text)}
                placeholder="Name"
              />
            </View>
            <TouchableOpacity onPress={() => onRemove(index)} style={styles.removeButton}>
              <Icon name="close-circle" size={28} color={COLORS.error} />
            </TouchableOpacity>
          </View>

          <CustomInput
            label="Description"
            value={ref.description || ''}
            onChangeText={(text) => onUpdate(index, 'description', text)}
            placeholder="Relationship, role or title"
          />

          <CustomInput
            label="Website"
            value={ref.website || ''}
            onChangeText={(text) => onUpdate(index, 'website', text)}
            placeholder="https://example.com"
          />

          <CustomInput
            label="Summary"
            value={ref.summary || ''}
            onChangeText={(text) => onUpdate(index, 'summary', text)}
            placeholder="Short summary"
            multiline
            numberOfLines={4}
          />
        </View>
      ))}

      <TouchableOpacity style={styles.addButton} onPress={onAdd}>
        <Icon name="plus-circle" size={24} color={COLORS.primary} />
        <Text style={styles.addButtonText}>Add Reference</Text>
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
  header: {marginBottom: SPACING.md},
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
  row: {flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm},
  field: {flex: 1},
  removeButton: {paddingTop: 30},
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
  addButtonText: {fontSize: FONT_SIZES.md, fontWeight: '600', color: COLORS.primary},
});

export default ResumeReferencesForm;
