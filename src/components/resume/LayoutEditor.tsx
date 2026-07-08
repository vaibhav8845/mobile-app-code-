import React, {useState} from 'react';
import {View, Text, StyleSheet, TouchableOpacity, ScrollView} from 'react-native';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../../constants/theme';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface LayoutEditorProps {
  layout: string[][][]; // pages -> [main[], sidebar[]]
  onChange: (newLayout: string[][][]) => void;
}

const ALL_SECTIONS = ['basics','summary','experience','education','skills','awards','certifications','projects','publications','volunteer','languages','interests','profiles','references','custom'];

const LABELS: Record<string,string> = {
  basics: 'Basics',
  summary: 'Summary',
  experience: 'Experience',
  education: 'Education',
  skills: 'Skills',
  awards: 'Awards',
  certifications: 'Certifications',
  projects: 'Projects',
  publications: 'Publications',
  volunteer: 'Volunteering',
  languages: 'Languages',
  interests: 'Interests',
  profiles: 'Profiles',
  references: 'References',
  custom: 'Custom',
};

const LayoutEditor: React.FC<LayoutEditorProps> = ({layout, onChange}) => {
  const page = (layout && layout[0]) || [['basics'], ['summary','experience','education','skills']];
  const [main, setMain] = useState<string[]>([...(page[0] || [])]);
  const [sidebar, setSidebar] = useState<string[]>([...(page[1] || [])]);
  const [selectedAdd, setSelectedAdd] = useState<string>('');

  const moveUp = (col: 'main'|'sidebar', idx: number) => {
    const arr = col === 'main' ? [...main] : [...sidebar];
    if (idx <= 0) return;
    const tmp = arr[idx-1]; arr[idx-1] = arr[idx]; arr[idx] = tmp;
    col === 'main' ? setMain(arr) : setSidebar(arr);
  };
  const moveDown = (col: 'main'|'sidebar', idx: number) => {
    const arr = col === 'main' ? [...main] : [...sidebar];
    if (idx >= arr.length-1) return;
    const tmp = arr[idx+1]; arr[idx+1] = arr[idx]; arr[idx] = tmp;
    col === 'main' ? setMain(arr) : setSidebar(arr);
  };
  const moveToOther = (col: 'main'|'sidebar', idx: number) => {
    if (col === 'main') {
      const item = main[idx];
      setMain(prev => prev.filter((_,i)=>i!==idx));
      setSidebar(prev => [...prev, item]);
    } else {
      const item = sidebar[idx];
      setSidebar(prev => prev.filter((_,i)=>i!==idx));
      setMain(prev => [...prev, item]);
    }
  };
  const removeFrom = (col: 'main'|'sidebar', idx: number) => {
    col === 'main' ? setMain(prev => prev.filter((_,i)=>i!==idx)) : setSidebar(prev => prev.filter((_,i)=>i!==idx));
  };

  const addSection = (target: 'main'|'sidebar') => {
    if (!selectedAdd) return;
    // avoid duplicates
    if (main.includes(selectedAdd) || sidebar.includes(selectedAdd)) return;
    if (target === 'main') setMain(prev => [...prev, selectedAdd]); else setSidebar(prev => [...prev, selectedAdd]);
    setSelectedAdd('');
  };

  const handleSave = () => {
    const newLayout = [[main, sidebar]];
    onChange(newLayout);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Layout</Text>
      <Text style={styles.desc}>Drag to reorder (use arrows). Move between columns to change section placement.</Text>
      <View style={styles.columnsRow}>
        <View style={styles.column}>
          <Text style={styles.columnTitle}>Main</Text>
          <ScrollView>
            {main.map((id, idx) => (
              <View key={id} style={styles.itemRow}>
                <Text style={styles.itemLabel}>{LABELS[id] || id}</Text>
                <View style={styles.itemControls}>
                  <TouchableOpacity onPress={() => moveUp('main', idx)} style={styles.iconButton}><Icon name="arrow-up" size={18} color={COLORS.textPrimary} /></TouchableOpacity>
                  <TouchableOpacity onPress={() => moveDown('main', idx)} style={styles.iconButton}><Icon name="arrow-down" size={18} color={COLORS.textPrimary} /></TouchableOpacity>
                  <TouchableOpacity onPress={() => moveToOther('main', idx)} style={styles.iconButton}><Icon name="arrow-right" size={18} color={COLORS.textPrimary} /></TouchableOpacity>
                  <TouchableOpacity onPress={() => removeFrom('main', idx)} style={styles.iconButton}><Icon name="close" size={18} color={COLORS.error} /></TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
          <View style={styles.addRow}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pickerRow}>
              {ALL_SECTIONS.map(s => (
                <TouchableOpacity key={s} style={[styles.chip, selectedAdd===s && styles.chipActive]} onPress={() => setSelectedAdd(s)}>
                  <Text style={[styles.chipText, selectedAdd===s && styles.chipTextActive]}>{LABELS[s]||s}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.addBtn} onPress={()=>addSection('main')}><Icon name="plus" size={18} color="#fff" /></TouchableOpacity>
          </View>
        </View>

        <View style={styles.column}>
          <Text style={styles.columnTitle}>Sidebar</Text>
          <ScrollView>
            {sidebar.map((id, idx) => (
              <View key={id} style={styles.itemRow}>
                <Text style={styles.itemLabel}>{LABELS[id] || id}</Text>
                <View style={styles.itemControls}>
                  <TouchableOpacity onPress={() => moveUp('sidebar', idx)} style={styles.iconButton}><Icon name="arrow-up" size={18} color={COLORS.textPrimary} /></TouchableOpacity>
                  <TouchableOpacity onPress={() => moveDown('sidebar', idx)} style={styles.iconButton}><Icon name="arrow-down" size={18} color={COLORS.textPrimary} /></TouchableOpacity>
                  <TouchableOpacity onPress={() => moveToOther('sidebar', idx)} style={styles.iconButton}><Icon name="arrow-left" size={18} color={COLORS.textPrimary} /></TouchableOpacity>
                  <TouchableOpacity onPress={() => removeFrom('sidebar', idx)} style={styles.iconButton}><Icon name="close" size={18} color={COLORS.error} /></TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
          <View style={styles.addRow}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pickerRow}>
              {ALL_SECTIONS.map(s => (
                <TouchableOpacity key={s} style={[styles.chip, selectedAdd===s && styles.chipActive]} onPress={() => setSelectedAdd(s)}>
                  <Text style={[styles.chipText, selectedAdd===s && styles.chipTextActive]}>{LABELS[s]||s}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.addBtn} onPress={()=>addSection('sidebar')}><Icon name="plus" size={18} color="#fff" /></TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity style={[styles.saveButton]} onPress={handleSave}><Text style={{color:'#fff'}}>Save Layout</Text></TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {backgroundColor: COLORS.background, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.md},
  title: {fontSize: FONT_SIZES.xl, fontWeight: '700', color: COLORS.textPrimary, marginBottom: SPACING.sm},
  desc: {color: COLORS.textSecondary, marginBottom: SPACING.md},
  columnsRow: {flexDirection: 'row', gap: SPACING.md},
  column: {flex:1, backgroundColor: COLORS.backgroundGray, borderRadius: BORDER_RADIUS.md, padding: SPACING.md, minHeight: 140},
  columnTitle: {fontWeight: '700', color: COLORS.textPrimary, marginBottom: SPACING.sm},
  itemRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: SPACING.xs},
  itemLabel: {fontSize: FONT_SIZES.md, color: COLORS.textPrimary},
  itemControls: {flexDirection:'row', gap: SPACING.xs},
  iconButton: {padding: SPACING.xs},
  addRow: {flexDirection: 'row', alignItems:'center', marginTop: SPACING.sm},
  picker: {flex:1, color: COLORS.textPrimary},
  pickerRow: {gap: SPACING.xs},
  chip: {paddingHorizontal: SPACING.sm, paddingVertical: SPACING.xs, backgroundColor: COLORS.background, borderRadius: BORDER_RADIUS.md, marginRight: SPACING.xs, borderWidth:1, borderColor: COLORS.border},
  chipActive: {backgroundColor: COLORS.primary},
  chipText: {color: COLORS.textPrimary},
  chipTextActive: {color: '#fff'},
  addBtn: {marginLeft: SPACING.sm, backgroundColor: COLORS.primary, padding: SPACING.sm, borderRadius: BORDER_RADIUS.sm},
  actionsRow: {marginTop: SPACING.md, flexDirection:'row', justifyContent:'flex-end'},
  saveButton: {backgroundColor: COLORS.primary, paddingVertical: SPACING.sm, paddingHorizontal: SPACING.lg, borderRadius: BORDER_RADIUS.md},
});

export default LayoutEditor;
