import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../../constants/theme';
import CustomInput from '../CustomInput';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface CertificationItem {
  id?: string;
  name?: string;
  issuer?: string;
  date?: string;
  url?: string;
  summary?: string;
}

interface ResumeCertificationsFormProps {
  certifications: CertificationItem[];
  onAdd: () => void;
  onUpdate: (index: number, field: keyof CertificationItem, value: string) => void;
  onRemove: (index: number) => void;
}

const ResumeCertificationsForm: React.FC<ResumeCertificationsFormProps> = ({certifications, onAdd, onUpdate, onRemove}) => {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.sectionTitle}>Certifications</Text>
          <Text style={styles.sectionDescription}>
            Add certifications. Include name, issuer, date, website and a short summary.
          </Text>
        </View>
      </View>

      {certifications.map((cert, index) => (
        <View key={cert.id || index} style={styles.card}>
          <View style={styles.row}>
            <View style={styles.field}>
              <CustomInput
                label="Name"
                value={cert.name || ''}
                onChangeText={(text) => onUpdate(index, 'name', text)}
                placeholder="Certificate name"
              />
            </View>
            <TouchableOpacity onPress={() => onRemove(index)} style={styles.removeButton}>
              <Icon name="close-circle" size={28} color={COLORS.error} />
            </TouchableOpacity>
          </View>

          <CustomInput
            label="Issuer"
            value={cert.issuer || ''}
            onChangeText={(text) => onUpdate(index, 'issuer', text)}
            placeholder="Organization or issuer"
          />

          <View style={styles.rowSmall}>
            <View style={{flex: 1}}>
              <CustomInput
                label="Date"
                value={cert.date || ''}
                onChangeText={(text) => onUpdate(index, 'date', text)}
                placeholder="March 2023"
              />
            </View>
            <View style={{flex: 1, marginLeft: SPACING.sm}}>
              <CustomInput
                label="Website"
                value={cert.url || ''}
                onChangeText={(text) => onUpdate(index, 'url', text)}
                placeholder="https://example.com"
              />
            </View>
          </View>

          <CustomInput
            label="Summary"
            value={cert.summary || ''}
            onChangeText={(text) => onUpdate(index, 'summary', text)}
            placeholder="Short summary"
            multiline
            numberOfLines={4}
          />
        </View>
      ))}

      <TouchableOpacity style={styles.addButton} onPress={onAdd}>
        <Icon name="plus-circle" size={24} color={COLORS.primary} />
        <Text style={styles.addButtonText}>Add Certification</Text>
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

export default ResumeCertificationsForm;
