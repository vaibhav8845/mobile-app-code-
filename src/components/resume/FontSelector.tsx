import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity, ScrollView} from 'react-native';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../../constants/theme';
import {FONT_FAMILIES} from '../../constants/templates';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface FontSelectorProps {
  selectedFont: string;
  onSelectFont: (font: string) => void;
}

const FontSelector: React.FC<FontSelectorProps> = ({selectedFont, onSelectFont}) => {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Font Family</Text>
      <ScrollView style={styles.fontsContainer} nestedScrollEnabled>
        {FONT_FAMILIES.map((font) => (
          <TouchableOpacity
            key={font}
            style={[
              styles.fontOption,
              selectedFont === font && styles.fontOptionSelected,
            ]}
            onPress={() => onSelectFont(font)}>
            <Text style={[styles.fontText, {fontFamily: font}]}>{font}</Text>
            {selectedFont === font && (
              <Icon name="check-circle" size={20} color={COLORS.primary} />
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.md,
  },
  label: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  fontsContainer: {
    maxHeight: 200,
  },
  fontOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  fontOptionSelected: {
    borderColor: COLORS.primary,
    borderWidth: 2,
    backgroundColor: COLORS.primary + '10',
  },
  fontText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textPrimary,
  },
});

export default FontSelector;
