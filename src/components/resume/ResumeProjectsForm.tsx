import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../../constants/theme';
import CustomInput from '../CustomInput';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface ProjectItem {
  id?: string;
  name?: string;
  role?: string;
  dateRange?: string;
  url?: string;
  description?: string;
  keywords?: string[];
}

interface ResumeProjectsFormProps {
  projects: ProjectItem[];
  onAdd: () => void;
  onUpdate: (index: number, field: keyof ProjectItem, value: any) => void;
  onRemove: (index: number) => void;
}

const ResumeProjectsForm: React.FC<ResumeProjectsFormProps> = ({projects, onAdd, onUpdate, onRemove}) => {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.sectionTitle}>Projects</Text>
          <Text style={styles.sectionDescription}>
            Add projects. Include name, role, date range, website, summary and keywords.
          </Text>
        </View>
      </View>

      {projects.map((project, index) => (
        <View key={project.id || index} style={styles.card}>
          <View style={styles.row}>
            <View style={styles.field}>
              <CustomInput
                label="Name"
                value={project.name || ''}
                onChangeText={(text) => onUpdate(index, 'name', text)}
                placeholder="Project name"
              />
            </View>
            <TouchableOpacity onPress={() => onRemove(index)} style={styles.removeButton}>
              <Icon name="close-circle" size={28} color={COLORS.error} />
            </TouchableOpacity>
          </View>

          <CustomInput
            label="Role"
            value={project.role || ''}
            onChangeText={(text) => onUpdate(index, 'role', text)}
            placeholder="Your role in the project"
          />

          <CustomInput
            label="Date or Date Range"
            value={project.dateRange || ''}
            onChangeText={(text) => onUpdate(index, 'dateRange', text)}
            placeholder="March 2023 - Present"
          />

          <CustomInput
            label="Website"
            value={project.url || ''}
            onChangeText={(text) => onUpdate(index, 'url', text)}
            placeholder="https://example.com"
          />

          <CustomInput
            label="Summary"
            value={project.description || ''}
            onChangeText={(text) => onUpdate(index, 'description', text)}
            placeholder="Short summary"
            multiline
            numberOfLines={4}
          />

          {/* Keywords field (matches web) */}
          <CustomInput
            label="Keywords"
            value={(project.keywords || []).join(', ')}
            onChangeText={(text) => onUpdate(index, 'keywords', text.split(',').map(s => s.trim()).filter(Boolean))}
            placeholder="React, Node.js, Docker"
          />
        </View>
      ))}

      <TouchableOpacity style={styles.addButton} onPress={onAdd}>
        <Icon name="plus-circle" size={24} color={COLORS.primary} />
        <Text style={styles.addButtonText}>Add Project</Text>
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

export default ResumeProjectsForm;
