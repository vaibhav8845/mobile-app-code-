import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../../constants/theme';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface CreateResumeModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (title: string, slug: string) => void;
  isLoading?: boolean;
}

const CreateResumeModal: React.FC<CreateResumeModalProps> = ({
  visible,
  onClose,
  onSubmit,
  isLoading = false,
}) => {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [titleError, setTitleError] = useState('');

  // Auto-generate slug from title
  useEffect(() => {
    if (title) {
      const generatedSlug = title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
      setSlug(generatedSlug);
    } else {
      setSlug('');
    }
  }, [title]);

  // Reset form when modal opens/closes
  useEffect(() => {
    if (!visible) {
      setTitle('');
      setSlug('');
      setTitleError('');
    }
  }, [visible]);

  const handleSubmit = () => {
    // Validate
    if (!title.trim()) {
      setTitleError('Title is required');
      return;
    }
    setTitleError('');
    onSubmit(title.trim(), slug || title.toLowerCase().replace(/\s+/g, '-'));
  };

  const generateRandomSlug = () => {
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    if (title) {
      const baseSlug = title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
      setSlug(`${baseSlug}-${randomSuffix}`);
    } else {
      setSlug(`resume-${randomSuffix}`);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.overlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.keyboardView}>
            <View style={styles.modalContainer}>
              {/* Header */}
              <View style={styles.header}>
                <View style={styles.headerIconContainer}>
                  <Icon name="plus" size={24} color={COLORS.primary} />
                </View>
                <Text style={styles.headerTitle}>Create a new resume</Text>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={onClose}
                  disabled={isLoading}>
                  <Icon name="close" size={24} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Description */}
              <Text style={styles.description}>
                Start building your resume by giving it a name.
              </Text>

              {/* Form */}
              <View style={styles.form}>
                {/* Title Input */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Title</Text>
                  <TextInput
                    style={[styles.input, titleError ? styles.inputError : null]}
                    placeholderTextColor={COLORS.inputPlaceholder}
                    value={title}
                    onChangeText={(text) => {
                      setTitle(text);
                      if (titleError) setTitleError('');
                    }}
                    editable={!isLoading}
                    autoFocus
                  />
                  {titleError ? (
                    <Text style={styles.errorText}>{titleError}</Text>
                  ) : (
                    <Text style={styles.hint}>
                      Tip: You can name the resume referring to the position you are applying for.
                    </Text>
                  )}
                </View>

                {/* Slug Input */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Slug</Text>
                  <View style={styles.slugInputContainer}>
                    <TextInput
                      style={[styles.input, styles.slugInput]}
                      placeholderTextColor={COLORS.inputPlaceholder}
                      value={slug}
                      onChangeText={setSlug}
                      editable={!isLoading}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                    <TouchableOpacity
                      style={styles.generateButton}
                      onPress={generateRandomSlug}
                      disabled={isLoading}>
                      <Icon name="dice-multiple" size={20} color={COLORS.primary} />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.hint}>
                    URL-friendly identifier. Auto-generated from title.
                  </Text>
                </View>
              </View>

              {/* Actions */}
              <View style={styles.actions}>
                <TouchableOpacity
                  style={[styles.createButton, isLoading && styles.buttonDisabled]}
                  onPress={handleSubmit}
                  disabled={isLoading}>
                  {isLoading ? (
                    <ActivityIndicator size="small" color={COLORS.textWhite} />
                  ) : (
                    <Text style={styles.createButtonText}>Create</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  keyboardView: {
    width: '100%',
    maxWidth: 400,
  },
  modalContainer: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    shadowColor: COLORS.shadow,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  headerIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  headerTitle: {
    flex: 1,
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  closeButton: {
    padding: SPACING.xs,
  },
  description: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  form: {
    gap: SPACING.md,
  },
  inputGroup: {
    marginBottom: SPACING.sm,
  },
  label: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  input: {
    backgroundColor: COLORS.inputBackground,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    fontSize: FONT_SIZES.md,
    color: COLORS.textPrimary,
  },
  inputError: {
    borderColor: COLORS.error,
  },
  slugInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  slugInput: {
    flex: 1,
  },
  generateButton: {
    width: 44,
    height: 44,
    backgroundColor: COLORS.primary + '15',
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary + '30',
  },
  hint: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  errorText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.error,
    marginTop: SPACING.xs,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: SPACING.lg,
  },
  createButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm + 2,
    borderRadius: BORDER_RADIUS.md,
    minWidth: 100,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  createButtonText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
});

export default CreateResumeModal;
