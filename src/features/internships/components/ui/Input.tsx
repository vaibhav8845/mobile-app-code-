import React, { useState } from 'react';
import {
  View, TextInput, StyleSheet, Text,
  TouchableOpacity, type ViewStyle, type KeyboardTypeOptions,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  INTERN_SEMANTIC, INTERN_COLORS, INTERN_RADIUS,
  INTERN_FONT_SIZE, INTERN_FONT_WEIGHT, INTERN_SPACING,
} from '../../constants/ui.constants';

export interface InputProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  multiline?: boolean;
  numberOfLines?: number;
  error?: string;
  hint?: string;
  disabled?: boolean;
  containerStyle?: ViewStyle;
  leftIcon?: string;
  rightIcon?: string;
  onRightIconPress?: () => void;
  returnKeyType?: 'done' | 'go' | 'next' | 'search' | 'send';
  onSubmitEditing?: () => void;
  autoFocus?: boolean;
  maxLength?: number;
}

export function InternInput({
  label, placeholder, value, onChangeText,
  secureTextEntry = false, keyboardType = 'default', autoCapitalize = 'sentences',
  multiline = false, numberOfLines = 1,
  error, hint, disabled = false, containerStyle,
  leftIcon, rightIcon, onRightIconPress,
  returnKeyType, onSubmitEditing, autoFocus, maxLength,
}: InputProps) {
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const borderColor = error ? INTERN_SEMANTIC.error : focused ? INTERN_SEMANTIC.primary : INTERN_SEMANTIC.border;

  return (
    <View style={[s.container, containerStyle]}>
      {label && <Text style={s.label}>{label}</Text>}
      <View style={[
        s.inputWrap,
        { borderColor, height: multiline ? undefined : 52 },
        multiline && { paddingVertical: INTERN_SPACING.md, minHeight: 52 * numberOfLines },
        disabled && s.disabled,
      ]}>
        {leftIcon && (
          <Ionicons
            name={leftIcon}
            size={18}
            color={focused ? INTERN_SEMANTIC.primary : INTERN_SEMANTIC.textTertiary}
            style={s.leftIcon}
          />
        )}
        <TextInput
          style={[s.input, leftIcon && { paddingLeft: 0 }, multiline && { textAlignVertical: 'top' }]}
          placeholder={placeholder}
          placeholderTextColor={INTERN_SEMANTIC.textTertiary}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry && !showPassword}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          multiline={multiline}
          numberOfLines={numberOfLines}
          editable={!disabled}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          autoFocus={autoFocus}
          maxLength={maxLength}
        />
        {secureTextEntry && (
          <TouchableOpacity
            onPress={() => setShowPassword(v => !v)}
            style={s.rightIconBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={INTERN_SEMANTIC.textTertiary}
            />
          </TouchableOpacity>
        )}
        {!secureTextEntry && rightIcon && (
          <TouchableOpacity
            onPress={onRightIconPress}
            style={s.rightIconBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name={rightIcon} size={20} color={INTERN_SEMANTIC.textTertiary} />
          </TouchableOpacity>
        )}
      </View>
      {error ? <Text style={s.error}>{error}</Text>
        : hint ? <Text style={s.hint}>{hint}</Text>
        : null}
    </View>
  );
}

const s = StyleSheet.create({
  container: { marginBottom: INTERN_SPACING.base },
  label: {
    fontSize: INTERN_FONT_SIZE.sm,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
    color: INTERN_SEMANTIC.textPrimary,
    marginBottom: INTERN_SPACING.xs,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: INTERN_RADIUS.md,
    paddingHorizontal: INTERN_SPACING.base,
    backgroundColor: INTERN_SEMANTIC.surface,
  },
  leftIcon: { marginRight: INTERN_SPACING.sm },
  rightIconBtn: { padding: 2 },
  input: {
    flex: 1,
    fontSize: INTERN_FONT_SIZE.base,
    color: INTERN_SEMANTIC.textPrimary,
    fontWeight: INTERN_FONT_WEIGHT.regular,
  },
  disabled: { backgroundColor: INTERN_COLORS.neutral[100], opacity: 0.7 },
  error: { fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.error, marginTop: 4 },
  hint: { fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.textTertiary, marginTop: 4 },
});

export default InternInput;
