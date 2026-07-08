import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Image,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../constants/theme';
import {RESUME_TEMPLATES, ResumeTemplate} from '../constants/templates';
import {MODIFY_RESUME_TEMPLATES} from '../constants/modifyTemplates';
import {STATIC_RESUME_DATA} from '../constants/staticResumeData';
import {RootStackParamList} from '../types';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

type TemplateSelectionNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'TemplateSelection'
>;

const {width, height} = Dimensions.get('window');

const TemplateSelectionScreen = () => {
  const navigation = useNavigation<TemplateSelectionNavigationProp>();
  const route = useRoute<RouteProp<RootStackParamList, 'TemplateSelection'>>();
  const heading = route?.params?.heading ?? 'Choose Template';
  const sub = route?.params?.randomName ?? 'Select a design for your resume';
  
  // Check if we're coming from Transform Resume flow
  const isTransformFlow = !!(route?.params?.file && route?.params?.title);
  const {title, slug, file, jobDescription} = route?.params || {};
  
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);

  const handleTemplateSelect = (template: ResumeTemplate | any) => {
    if (isTransformFlow) {
      // In transform flow, select the template
      setSelectedTemplate(template.id);
    } else {
      // In normal flow, open preview
      navigation.navigate('ResumePreview', {
        resumeData: STATIC_RESUME_DATA,
        template: template,
      });
    }
  };

  const handleContinue = () => {
    if (!selectedTemplate) return;
    
    // Navigate to ResumeModifier with all the data
    navigation.navigate('ResumeModifier', {
      title: title!,
      slug: slug!,
      file: file,
      jobDescription: jobDescription,
      templateId: selectedTemplate,
    });
  };

  const handleUseTemplate = (template: ResumeTemplate) => {
    navigation.navigate('ResumeBuilder', {templateId: template.id});
  };
  
  // Show modify templates for transform flow, regular templates otherwise
  const templatesToShow = isTransformFlow ? MODIFY_RESUME_TEMPLATES : RESUME_TEMPLATES;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{heading}</Text>
          <Text style={styles.headerSubtitle}>{sub}</Text>
        </View>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.templatesGrid}>
          {templatesToShow.map((template) => (
            <TouchableOpacity
              key={template.id}
              style={[
                styles.templateCard,
                isTransformFlow && selectedTemplate === template.id && styles.templateCardSelected,
              ]}
              onPress={() => handleTemplateSelect(template)}>
              <Image 
                source={template.thumbnail} 
                style={styles.templateImage}
                resizeMode="cover"
              />
              {isTransformFlow && selectedTemplate === template.id && (
                <View style={styles.selectedBadge}>
                  <Icon name="check-circle" size={32} color={COLORS.primary} />
                </View>
              )}
              <View style={styles.templateInfo}>
                <Text style={styles.templateName} numberOfLines={2}>
                  {template.name}
                </Text>
                {!!template.description && (
                  <Text style={styles.templateDescription} numberOfLines={1}>
                    {template.description}
                  </Text>
                )}
              </View>
              {!isTransformFlow && (
                <TouchableOpacity
                  style={[styles.previewButton, {backgroundColor: COLORS.primary}]}
                  onPress={() => handleTemplateSelect(template)}>
                  <Icon name="eye" size={16} color={COLORS.textWhite} />
                  <Text style={styles.previewButtonText}>Preview</Text>
                </TouchableOpacity>
              )}
              {isTransformFlow && selectedTemplate === template.id && (
                <View style={styles.selectedIndicator}>
                  <Text style={styles.selectedText}>Selected</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
      
      {/* Continue Button for Transform Flow */}
      {isTransformFlow && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={[
              styles.continueButton,
              !selectedTemplate && styles.continueButtonDisabled,
            ]}
            onPress={handleContinue}
            disabled={!selectedTemplate}>
            <Text style={styles.continueButtonText}>Continue</Text>
            <Icon name="arrow-right" size={20} color={COLORS.textWhite} />
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundGray,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    padding: SPACING.xs,
  },
  headerCenter: {
    flex: 1,
    marginHorizontal: SPACING.md,
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: SPACING.md,
  },
  templatesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
    justifyContent: 'space-between',
  },
  templateCard: {
    width: (width - SPACING.md * 3) / 2,
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    position: 'relative',
  },
  templateCardSelected: {
    borderColor: COLORS.primary,
    borderWidth: 3,
    shadowColor: COLORS.primary,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  templateImage: {
    width: '92%',
    height: 200,
    alignSelf: 'center',
    marginTop: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
  },
  selectedBadge: {
    position: 'absolute',
    top: SPACING.md,
    right: SPACING.md,
    backgroundColor: COLORS.background,
    borderRadius: 20,
    padding: 4,
    shadowColor: COLORS.shadow,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
    zIndex: 10,
  },
  templateInfo: {
    padding: SPACING.md,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.sm,
    minHeight: 80,
    justifyContent: 'center',
  },
  templateName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
    lineHeight: 22,
  },
  templateDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  selectedIndicator: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.xs,
    alignItems: 'center',
  },
  selectedText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
  previewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.sm,
    gap: SPACING.xs,
  },
  previewButtonText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
  footer: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  continueButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  continueButtonDisabled: {
    backgroundColor: COLORS.textSecondary,
    opacity: 0.5,
  },
  continueButtonText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
  },
});

export default TemplateSelectionScreen;
