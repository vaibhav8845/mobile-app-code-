import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../../constants/theme';
import CustomInput from '../CustomInput';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface VolunteerItem {
  id?: string;
  organization?: string;
  position?: string;
  date?: string;
  location?: string;
  website?: string;
  summary?: string;
}

interface ResumeVolunteerFormProps {
  volunteer: VolunteerItem[];
  onAdd: () => void;
  onUpdate: (index: number, field: keyof VolunteerItem, value: string) => void;
  onRemove: (index: number) => void;
}

const ResumeVolunteerForm: React.FC<ResumeVolunteerFormProps> = ({volunteer, onAdd, onUpdate, onRemove}) => {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.sectionTitle}>Volunteering</Text>
          <Text style={styles.sectionDescription}>
            Add volunteer experiences. Include organization, position, date range, location, website and a short summary.
          </Text>
        </View>
      </View>

      {volunteer.map((vol, index) => (
        <View key={vol.id || index} style={styles.card}>
          <View style={styles.row}>
            <View style={styles.field}>
              <CustomInput
                label="Organization"
                value={vol.organization || ''}
                onChangeText={(text) => onUpdate(index, 'organization', text)}
                placeholder="Organization"
              />
            </View>
            <TouchableOpacity onPress={() => onRemove(index)} style={styles.removeButton}>
              <Icon name="close-circle" size={28} color={COLORS.error} />
            </TouchableOpacity>
          </View>

          <CustomInput
            label="Position"
            value={vol.position || ''}
            onChangeText={(text) => onUpdate(index, 'position', text)}
            placeholder="Position"
          />

          <View style={styles.rowSmall}>
            <View style={{flex: 1}}>
              <CustomInput
                label="Date or Date Range"
                value={vol.date || ''}
                onChangeText={(text) => onUpdate(index, 'date', text)}
                placeholder="March 2023 - Present"
              />
            </View>
            <View style={{flex: 1, marginLeft: SPACING.sm}}>
              <CustomInput
                label="Location"
                value={vol.location || ''}
                onChangeText={(text) => onUpdate(index, 'location', text)}
                placeholder="Location"
              />
            </View>
          </View>

          <CustomInput
            label="Website"
            value={vol.website || ''}
            onChangeText={(text) => onUpdate(index, 'website', text)}
            placeholder="https://example.com"
          />

          <CustomInput
            label="Summary"
            value={vol.summary || ''}
            onChangeText={(text) => onUpdate(index, 'summary', text)}
            placeholder="Short summary"
            multiline
            numberOfLines={4}
          />
        </View>
      ))}

      <TouchableOpacity style={styles.addButton} onPress={onAdd}>
        <Icon name="plus-circle" size={24} color={COLORS.primary} />
        <Text style={styles.addButtonText}>Add Volunteering</Text>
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
  rowSmall: {flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm, marginBottom: SPACING.sm},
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

export default ResumeVolunteerForm;
