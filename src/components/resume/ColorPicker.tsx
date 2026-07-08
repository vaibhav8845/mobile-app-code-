import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity, ScrollView} from 'react-native';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../../constants/theme';
import {THEME_COLORS} from '../../constants/templates';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface ColorPickerProps {
  selectedColor: string;
  onSelectColor: (color: string) => void;
}

const ColorPicker: React.FC<ColorPickerProps> = ({selectedColor, onSelectColor}) => {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Theme Color</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.colorsContainer}>
          {THEME_COLORS.map((themeColor) => (
            <TouchableOpacity
              key={themeColor.color}
              style={[
                styles.colorOption,
                {backgroundColor: themeColor.color},
                selectedColor === themeColor.color && styles.colorOptionSelected,
              ]}
              onPress={() => onSelectColor(themeColor.color)}>
              {selectedColor === themeColor.color && (
                <Icon name="check" size={20} color="#FFFFFF" />
              )}
            </TouchableOpacity>
          ))}
        </View>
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
  colorsContainer: {
    flexDirection: 'row',
    gap: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  colorOption: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorOptionSelected: {
    borderColor: COLORS.textPrimary,
    borderWidth: 3,
  },
});

export default ColorPicker;
