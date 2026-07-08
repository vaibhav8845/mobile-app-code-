import React from 'react';
import { View, Text, Animated, StyleSheet, TouchableOpacity } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useInternUIStore } from '../../store/ui.store';
import { INTERN_COLORS, INTERN_FONT_SIZE, INTERN_FONT_WEIGHT, INTERN_RADIUS, INTERN_SEMANTIC, INTERN_SHADOW, INTERN_SPACING } from '../../constants/ui.constants';

export default function InternToastManager(): React.ReactElement {
  const insets = useSafeAreaInsets();
  const toasts = useInternUIStore((state) => state.toasts);
  const removeToast = useInternUIStore((state) => state.removeToast);

  return (
    <View pointerEvents="box-none" style={[styles.container, { paddingTop: Math.max(insets.top, 12) }]}>
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onRemove={() => removeToast(toast.id)} />
      ))}
    </View>
  );
}

function ToastItem({ toast, onRemove }: { toast: any; onRemove: () => void }): React.ReactElement {
  const slideAnim = React.useRef(new Animated.Value(-24)).current;
  const opacityAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, { toValue: 0, duration: 280, useNativeDriver: true }),
      Animated.timing(opacityAnim, { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();
    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: -18, duration: 220, useNativeDriver: true }),
        Animated.timing(opacityAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]).start(onRemove);
    }, toast.duration || 3000);
    return () => clearTimeout(timer);
  }, [onRemove, opacityAnim, slideAnim, toast.duration]);

  const lowerMessage = String(toast.message ?? '').toLowerCase();

  const getTone = () => {
    switch (toast.type) {
      case 'success':
        return {
          title: lowerMessage.includes('save')
            ? 'Saved Successfully'
            : lowerMessage.includes('upload')
              ? 'Uploaded Successfully'
              : lowerMessage.includes('delete')
                ? 'Deleted Successfully'
                : lowerMessage.includes('update')
                  ? 'Updated Successfully'
                  : 'Success',
          icon: 'checkmark-circle',
          iconColor: INTERN_COLORS.success[600],
          accent: INTERN_COLORS.success[500],
          background: '#F3FCF6',
          border: '#BEE8C9',
        };
      case 'error':
        return {
          title: 'Something Went Wrong',
          icon: 'alert-circle',
          iconColor: INTERN_SEMANTIC.error,
          accent: INTERN_COLORS.crimson[500],
          background: '#FFF5F5',
          border: INTERN_COLORS.crimson[200],
        };
      case 'warning':
        return {
          title: 'Check This',
          icon: 'warning',
          iconColor: INTERN_COLORS.warning[600],
          accent: INTERN_COLORS.warning[500],
          background: '#FFF9ED',
          border: INTERN_COLORS.warning[100],
        };
      default:
        return {
          title: 'Update',
          icon: 'information-circle',
          iconColor: INTERN_COLORS.info[600],
          accent: INTERN_COLORS.info[500],
          background: '#EFF6FF',
          border: INTERN_COLORS.info[100],
        };
    }
  };

  const tone = getTone();

  return (
    <Animated.View style={[
      styles.toast,
      {
        backgroundColor: tone.background,
        borderColor: tone.border,
        opacity: opacityAnim,
        transform: [{ translateY: slideAnim }],
      },
    ]}>
      <View style={[styles.accentBar, { backgroundColor: tone.accent }]} />
      <View style={[styles.iconWrap, { backgroundColor: `${tone.accent}18` }]}>
        <Ionicons name={tone.icon} size={20} color={tone.iconColor} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>{tone.title}</Text>
        <Text style={styles.text}>{toast.message}</Text>
      </View>
      <TouchableOpacity onPress={onRemove} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Ionicons name="close" size={18} color={INTERN_SEMANTIC.textTertiary} />
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999,
    paddingHorizontal: INTERN_SPACING.base,
  },
  toast: {
    marginTop: INTERN_SPACING.sm,
    minHeight: 74,
    borderRadius: INTERN_RADIUS.lg,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    ...INTERN_SHADOW.lg,
  },
  accentBar: {
    alignSelf: 'stretch',
    width: 4,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: INTERN_SPACING.md,
    marginRight: INTERN_SPACING.sm,
  },
  content: {
    flex: 1,
    paddingVertical: INTERN_SPACING.md,
    paddingRight: INTERN_SPACING.sm,
  },
  title: {
    fontSize: INTERN_FONT_SIZE.sm,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.textPrimary,
    marginBottom: 2,
  },
  text: {
    fontSize: INTERN_FONT_SIZE.sm,
    lineHeight: INTERN_FONT_SIZE.sm * 1.45,
    color: INTERN_SEMANTIC.textSecondary,
  },
});
