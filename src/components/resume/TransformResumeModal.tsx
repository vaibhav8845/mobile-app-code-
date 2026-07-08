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
  ScrollView,
} from 'react-native';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../../constants/theme';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import * as DocumentPicker from '@react-native-documents/picker';
import Toast from 'react-native-toast-message';

interface TransformResumeModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (title: string, slug: string, file: any, jobDescription?: string) => void;
  isLoading?: boolean;
}

const TransformResumeModal: React.FC<TransformResumeModalProps> = ({
  visible,
  onClose,
  onSubmit,
  isLoading = false,
}) => {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [titleError, setTitleError] = useState('');
  const [jobUrl, setJobUrl] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [activeTab, setActiveTab] = useState<'url' | 'manual'>('url');
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [isFetching, setIsFetching] = useState(false);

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
      setJobUrl('');
      setJobDescription('');
      setActiveTab('url');
      setSelectedFile(null);
      setIsFetching(false);
    }
  }, [visible]);

  const handleFetch = async () => {
    if (!jobUrl.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Invalid URL',
        text2: 'Please enter a valid job URL',
      });
      return;
    }

    setIsFetching(true);

    try {
      const response = await fetch('https://jdscraper.interviewaxis.com/extract', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: jobUrl }),
      });

      const data = await response.json();

      if (data.status === 'success') {
        setJobDescription(data.data.job_description);
        setActiveTab('manual');
        Toast.show({
          type: 'success',
          text1: 'Job Description Fetched',
          text2: 'Description loaded in manual tab',
        });
      } else {
        throw new Error('Failed to fetch job description');
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Fetch Failed',
        text2: 'Unable to fetch job description. Please try again.',
      });
    } finally {
      setIsFetching(false);
    }
  };

  const handleUpload = async () => {
    try {
      const result = await DocumentPicker.pick({
        type: [DocumentPicker.types.pdf, DocumentPicker.types.doc, DocumentPicker.types.docx],
        copyTo: 'cachesDirectory',
      });
      
      if (result && result[0]) {
        const file = result[0];
        setSelectedFile(file);
        Toast.show({
          type: 'success',
          text1: 'File Selected',
          text2: `${file.name} selected successfully`,
        });
      }
    } catch (err: any) {
      if (err.code === 'DOCUMENT_PICKER_CANCELED') {
      } else {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: 'Failed to pick document',
        });
      }
    }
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

  const handleSubmit = () => {
    // Validate title
    if (!title.trim()) {
      setTitleError('Title is required');
      return;
    }

    // Validate file upload
    if (!selectedFile) {
      Toast.show({
        type: 'error',
        text1: 'No File Selected',
        text2: 'Please upload a resume file first',
      });
      return;
    }

    setTitleError('');
    
    // Pass job description if available (when user is on manual tab or fetched from URL)
    const finalJobDescription = jobDescription.trim() || undefined;
    
    onSubmit(
      title.trim(), 
      slug || title.toLowerCase().replace(/\s+/g, '-'),
      selectedFile,
      finalJobDescription
    );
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
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled">
                {/* Header */}
                <View style={styles.header}>
                  <View style={styles.headerIconContainer}>
                    <Icon name="auto-fix" size={24} color={COLORS.primary} />
                  </View>
                  <Text style={styles.headerTitle}>Transform your resume</Text>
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
                  </View>

                  {/* Job Description Section */}
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Job Description</Text>
                    
                    {/* Tabs */}
                    <View style={styles.tabContainer}>
                      <TouchableOpacity
                        style={[styles.tab, activeTab === 'url' && styles.activeTab]}
                        onPress={() => setActiveTab('url')}
                        disabled={isLoading}>
                        <Text style={[styles.tabText, activeTab === 'url' && styles.activeTabText]}>
                          Add from Link
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.tab, activeTab === 'manual' && styles.activeTab]}
                        onPress={() => setActiveTab('manual')}
                        disabled={isLoading}>
                        <Text style={[styles.tabText, activeTab === 'manual' && styles.activeTabText]}>
                          Manual Entry
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Tab Content */}
                    {activeTab === 'url' ? (
                      <View style={styles.tabContent}>
                        <TextInput
                          style={styles.input}
                          placeholder="Enter job posting URL"
                          placeholderTextColor={COLORS.inputPlaceholder}
                          value={jobUrl}
                          onChangeText={setJobUrl}
                          editable={!isLoading && !isFetching}
                          autoCapitalize="none"
                          keyboardType="url"
                        />
                        <TouchableOpacity
                          style={[styles.fetchButton, (isFetching || isLoading) && styles.buttonDisabled]}
                          onPress={handleFetch}
                          disabled={isFetching || isLoading}>
                          {isFetching ? (
                            <ActivityIndicator size="small" color={COLORS.textWhite} />
                          ) : (
                            <Text style={styles.fetchButtonText}>Fetch JD</Text>
                          )}
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <View style={styles.tabContent}>
                        <TextInput
                          style={[styles.input, styles.textArea]}
                          placeholder="Paste job description here..."
                          placeholderTextColor={COLORS.inputPlaceholder}
                          value={jobDescription}
                          onChangeText={setJobDescription}
                          multiline
                          numberOfLines={6}
                          textAlignVertical="top"
                          editable={!isLoading}
                        />
                      </View>
                    )}
                  </View>

                  {/* Upload File Section */}
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Upload File</Text>
                    <TouchableOpacity
                      style={[styles.uploadButton, isLoading && styles.buttonDisabled]}
                      onPress={handleUpload}
                      disabled={isLoading}>
                      <Icon name="file-upload" size={24} color={COLORS.primary} />
                      <Text style={styles.uploadButtonText}>Choose file</Text>
                    </TouchableOpacity>
                    {selectedFile && (
                      <View style={styles.fileInfo}>
                        <Icon name="file-document" size={20} color={COLORS.success} />
                        <Text style={styles.fileName}>{selectedFile.name}</Text>
                        <TouchableOpacity
                          onPress={() => setSelectedFile(null)}
                          disabled={isLoading}>
                          <Icon name="close-circle" size={20} color={COLORS.error} />
                        </TouchableOpacity>
                      </View>
                    )}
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
              </ScrollView>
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
    maxWidth: 500,
    maxHeight: '90%',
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
  section: {
    marginTop: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  tab: {
    flex: 1,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  activeTabText: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  tabContent: {
    gap: SPACING.sm,
  },
  fetchButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.sm + 2,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  fetchButtonText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  textArea: {
    minHeight: 120,
    paddingTop: SPACING.sm + 2,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.primary + '15',
    borderWidth: 1,
    borderColor: COLORS.primary + '30',
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.md,
    borderStyle: 'dashed',
  },
  uploadButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary,
    fontWeight: '600',
  },
  fileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
    backgroundColor: COLORS.success + '15',
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.success + '30',
  },
  fileName: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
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

export default TransformResumeModal;
