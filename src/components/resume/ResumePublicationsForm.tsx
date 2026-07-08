import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../../constants/theme';
import CustomInput from '../CustomInput';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface PublicationItem {
  id?: string;
  name?: string;
  publisher?: string;
  date?: string;
  url?: string;
  summary?: string;
}

interface ResumePublicationsFormProps {
  publications: PublicationItem[];
  onAdd: () => void;
  onUpdate: (index: number, field: keyof PublicationItem, value: string) => void;
  onRemove: (index: number) => void;
}

const ResumePublicationsForm: React.FC<ResumePublicationsFormProps> = ({publications, onAdd, onUpdate, onRemove}) => {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.sectionTitle}>Publications</Text>
          <Text style={styles.sectionDescription}>
            Add publications or articles. Include name, publisher, date, website and a short summary.
          </Text>
        </View>
      </View>

      {publications.map((pub, index) => (
        <View key={pub.id || index} style={styles.card}>
          <View style={styles.row}>
            <View style={styles.field}>
              <CustomInput
                label="Name"
                value={pub.name || ''}
                onChangeText={(text) => onUpdate(index, 'name', text)}
                placeholder="Publication name"
              />
            </View>
            <TouchableOpacity onPress={() => onRemove(index)} style={styles.removeButton}>
              <Icon name="close-circle" size={28} color={COLORS.error} />
            </TouchableOpacity>
          </View>

          <CustomInput
            label="Publisher"
            value={pub.publisher || ''}
            onChangeText={(text) => onUpdate(index, 'publisher', text)}
            placeholder="Publisher"
          />

          <View style={styles.rowSmall}>
            <View style={{flex: 1}}>
              <CustomInput
                label="Date"
                value={pub.date || ''}
                onChangeText={(text) => onUpdate(index, 'date', text)}
                placeholder="March 2023"
              />
            </View>
            <View style={{flex: 1, marginLeft: SPACING.sm}}>
              <CustomInput
                label="Website"
                value={pub.url || ''}
                onChangeText={(text) => onUpdate(index, 'url', text)}
                placeholder="https://example.com"
              />
            </View>
          </View>

          <CustomInput
            label="Summary"
            value={pub.summary || ''}
            onChangeText={(text) => onUpdate(index, 'summary', text)}
            placeholder="Short summary"
            multiline
            numberOfLines={4}
          />
        </View>
      ))}

      <TouchableOpacity style={styles.addButton} onPress={onAdd}>
        <Icon name="plus-circle" size={24} color={COLORS.primary} />
        <Text style={styles.addButtonText}>Add Publication</Text>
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
  addButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.primary,
  },
});

export default ResumePublicationsForm;
