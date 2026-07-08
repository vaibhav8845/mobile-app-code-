import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../../constants/theme';
import CustomInput from '../CustomInput';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface ResumeAwardItem {
  id?: string;
  title?: string;
  awarder?: string;
  date?: string;
  website?: string;
  summary?: string;
}

interface ResumeAwardsFormProps {
  awards: ResumeAwardItem[];
  onAdd: () => void;
  onUpdate: (index: number, field: keyof ResumeAwardItem, value: string) => void;
  onRemove: (index: number) => void;
}

const ResumeAwardsForm: React.FC<ResumeAwardsFormProps> = ({awards, onAdd, onUpdate, onRemove}) => {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.sectionTitle}>Awards</Text>
          <Text style={styles.sectionDescription}>
            Add awards or recognitions. Include title, awarder, date, website and a short summary.
          </Text>
        </View>
      </View>

      {awards.map((award, index) => (
        <View key={award.id || index} style={styles.card}>
          <View style={styles.row}>
            <View style={styles.field}>
              <CustomInput
                label="Title"
                value={award.title || ''}
                onChangeText={(text) => onUpdate(index, 'title', text)}
                placeholder="Title"
              />
            </View>
            <TouchableOpacity onPress={() => onRemove(index)} style={styles.removeButton}>
              <Icon name="close-circle" size={28} color={COLORS.error} />
            </TouchableOpacity>
          </View>

          <CustomInput
            label="Awarder"
            value={award.awarder || ''}
            onChangeText={(text) => onUpdate(index, 'awarder', text)}
            placeholder="Organization or person"
          />

          <View style={styles.rowSmall}>
            <View style={{flex: 1}}>
              <CustomInput
                label="Date"
                value={award.date || ''}
                onChangeText={(text) => onUpdate(index, 'date', text)}
                placeholder="March 2023"
              />
            </View>
            <View style={{flex: 1, marginLeft: SPACING.sm}}>
              <CustomInput
                label="Website"
                value={award.website || ''}
                onChangeText={(text) => onUpdate(index, 'website', text)}
                placeholder="https://example.com"
              />
            </View>
          </View>

          <CustomInput
            label="Summary"
            value={award.summary || ''}
            onChangeText={(text) => onUpdate(index, 'summary', text)}
            placeholder="Short summary"
            multiline
            numberOfLines={4}
          />
        </View>
      ))}

      <TouchableOpacity style={styles.addButton} onPress={onAdd}>
        <Icon name="plus-circle" size={24} color={COLORS.primary} />
        <Text style={styles.addButtonText}>Add Award</Text>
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
  rowSmall: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
    marginBottom: SPACING.sm,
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

export default ResumeAwardsForm;
