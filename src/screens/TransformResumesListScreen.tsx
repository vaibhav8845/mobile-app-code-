import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Platform,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../constants/theme';
import {RootStackParamList} from '../types';
import {RESUME_TEMPLATES} from '../constants/templates';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {useResumes, useDeleteResume, useCreateResume} from '../hooks/useResumes';
import Toast from 'react-native-toast-message';
import {TransformResumeModal} from '../components/resume';
import {apiService} from '../services/api';
import {useAIConsent} from '../hooks/useAIConsent';
import {ConsentModal} from '../components';
import {useAppSelector} from '../store/hooks';

// Utility function to format relative time
const getTimeAgo = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days > 1 ? 's' : ''} ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} month${months > 1 ? 's' : ''} ago`;
  const years = Math.floor(months / 12);
  return `${years} year${years > 1 ? 's' : ''} ago`;
};

// Helper function to parse extracted text as fallback when structured data is empty
const parseExtractedText = (text: string) => {
  const result = {
    basics: {
      fullName: '',
      headline: '',
      email: '',
      phone: '',
      location: '',
      website: '',
      summary: '',
      profiles: [] as any[],
    },
    experience: [] as any[],
    education: [] as any[],
    skills: [] as any[],
    interests: [] as any[],
  };

  if (!text) return result;

  // Extract name (usually first line or before common delimiters)
  const lines = text.split('\n').map(l => l.trim()).filter(l => l);
  if (lines.length > 0) {
    // First line often contains name
    const firstLine = lines[0];
    const nameParts = firstLine.split('|')[0].trim();
    result.basics.fullName = nameParts;
  }

  // Extract email
  const emailMatch = text.match(/[\w.-]+@[\w.-]+\.\w+/);
  if (emailMatch) {
    result.basics.email = emailMatch[0];
  }

  // Extract phone
  const phoneMatch = text.match(/(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\d{10}/);
  if (phoneMatch) {
    result.basics.phone = phoneMatch[0];
  }

  // Extract LinkedIn
  const linkedinMatch = text.match(/linked\.?in\.com\/in\/[\w-]+|linkedin\.com\/in\/[\w-]+/i);
  if (linkedinMatch) {
    result.basics.profiles.push({
      network: 'LinkedIn',
      url: linkedinMatch[0].startsWith('http') ? linkedinMatch[0] : `https://${linkedinMatch[0]}`,
      username: linkedinMatch[0].split('/in/')[1] || '',
    });
  }

  return result;
};

type TransformResumesListNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'TransformResumesList'
>;

const TransformResumesListScreen = () => {
  const navigation = useNavigation<TransformResumesListNavigationProp>();
  const [builderAuthComplete, setBuilderAuthComplete] = useState(false);
  const [showTransformModal, setShowTransformModal] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const {hasConsented, saveConsent} = useAIConsent();
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [pendingTransform, setPendingTransform] = useState<any>(null);
  const token = useAppSelector(state => state.auth.token);
  
  // Fetch resumes using React Query
  const { data: resumes, isLoading, refetch } = useResumes(true);
  const deleteResumeMutation = useDeleteResume();
  const createResumeMutation = useCreateResume();

  // Initialize builder auth
  useEffect(() => {
    const initializeBuilderAuth = async () => {
      try {
        setBuilderAuthComplete(true);
      } catch (error: any) {
        setBuilderAuthComplete(true);
      }
    };

    initializeBuilderAuth();
  }, []);

  const handleRefresh = async () => {
    try {
      await refetch();
    } catch (error) {
    }
  };

  const handleCreateNew = () => {
    setShowTransformModal(true);
  };

  const handleTransformResume = async (
    title: string,
    slug: string,
    file: any,
    jobDescription?: string
  ) => {
    if (!hasConsented) {
      setPendingTransform({ title, slug, file, jobDescription });
      setShowConsentModal(true);
      return;
    }
    setIsProcessing(true);

    try {
      console.log('📄 File details:', JSON.stringify({
        uri: file.uri,
        name: file.name,
        type: file.type,
      }));
      
      // Step 1: Create the blank resume to get an ID
      const createResult = await createResumeMutation.mutateAsync({
        title,
        slug,
        visibility: 'private',
      });
      const createdResumeId: string | undefined =
        createResult?.data?.id || createResult?.id;

      // Step 2: Process the resume file with job description
      const processResult = await apiService.processResumeComplete(
        file,
        token,
        jobDescription || ''
      );

      // Transform the extracted data
      const rawData = processResult.data?.data || processResult.data;
      const sections = rawData?.sections || {};
      
      // Helper function to combine arrays from multiple sources
      const combineArrays = (...arrays: any[]): any[] => {
        const combined: any[] = [];
        for (const arr of arrays) {
          if (Array.isArray(arr) && arr.length > 0) {
            combined.push(...arr);
          }
        }
        return combined;
      };

      // Helper: safely extract a URL string from either a plain string or a {href, label} object
      const extractUrl = (url: any): string => {
        if (typeof url === 'string') return url;
        return (url?.href) || '';
      };

      // Deep sanitize: recursively replace null/undefined with '' to prevent API validation failures
      const deepSanitize = (val: any): any => {
        if (val === null || val === undefined) return '';
        if (typeof val === 'number' || typeof val === 'boolean') return val;
        if (Array.isArray(val)) return val.map(deepSanitize);
        if (typeof val === 'object') {
          const result: Record<string, any> = {};
          for (const key of Object.keys(val)) {
            result[key] = deepSanitize(val[key]);
          }
          return result;
        }
        return val;
      };
      
      // Extract data from multiple possible locations
      const experienceData = combineArrays(
        sections?.experience?.items,
        sections?.work?.items,
        rawData?.work,
        rawData?.experience
      );
      
      const educationData = combineArrays(
        sections?.education?.items,
        rawData?.education
      );
      
      const skillsData = combineArrays(
        sections?.skills?.items,
        rawData?.skills
      );
      
      const projectsData = combineArrays(sections?.projects?.items, rawData?.projects);
      const certificationsData = combineArrays(sections?.certifications?.items, rawData?.certificates, rawData?.certifications);
      const awardsData = combineArrays(sections?.awards?.items, rawData?.awards);
      const publicationsData = combineArrays(sections?.publications?.items, rawData?.publications);
      const volunteerData = combineArrays(sections?.volunteer?.items, rawData?.volunteer);
      const referencesData = combineArrays(sections?.references?.items, rawData?.references);
      const interestsData = combineArrays(sections?.interests?.items, rawData?.interests);
      const languagesData = combineArrays(sections?.languages?.items, rawData?.languages);
      
      // FALLBACK: If structured data is empty but we have extracted text, parse it
      let parsedFromText: ReturnType<typeof parseExtractedText> | null = null;
      const hasEmptyStructuredData = experienceData.length === 0 && educationData.length === 0;
      
      if (hasEmptyStructuredData && processResult.extracted_text) {
        parsedFromText = parseExtractedText(processResult.extracted_text);
      }
      
      // Get basics from multiple possible locations
      const basicsData = rawData?.basics || {};

      // Normalize letter-spaced names from PDFs e.g. "J A G R I T I   S H A R M A"
      const normalizeName = (raw: string): string => {
        if (!raw) return '';
        const tokens = raw.split(/\s+/).filter(Boolean);
        const singleCharCount = tokens.filter((t: string) => t.length === 1).length;
        if (tokens.length > 1 && singleCharCount > tokens.length / 2) {
          return raw.replace(/([A-Za-z]) (?=[A-Za-z])/g, '$1').replace(/\s+/g, ' ').trim();
        }
        return raw.replace(/\s+/g, ' ').trim();
      };

      // Use parsed text data as fallback for basics
      const finalBasics = {
        fullName: normalizeName(basicsData?.name || parsedFromText?.basics?.fullName || ''),
        headline: basicsData?.label || basicsData?.headline || parsedFromText?.basics?.headline || '',
        email: basicsData?.email || parsedFromText?.basics?.email || '',
        phone: basicsData?.phone ? String(basicsData.phone) : (parsedFromText?.basics?.phone || ''),
        location: basicsData?.location?.address || basicsData?.location || parsedFromText?.basics?.location || '',
        website: extractUrl(basicsData?.url) || parsedFromText?.basics?.website || '',
        summary: sections?.summary?.content || basicsData?.summary || parsedFromText?.basics?.summary || '',
        profiles: basicsData?.profiles?.length > 0 ? basicsData.profiles : (parsedFromText?.basics?.profiles || []),
      };
      
      // Use structured data if available, otherwise use parsed text data
      const finalExperience = experienceData.length > 0 ? experienceData : (parsedFromText?.experience || []);
      const finalEducation = educationData.length > 0 ? educationData : (parsedFromText?.education || []);
      const finalSkills = skillsData.length > 0 ? skillsData : (parsedFromText?.skills || []);
      const finalInterests = interestsData.length > 0 ? interestsData : (parsedFromText?.interests || []);
      
      const transformedData = {
        basics: finalBasics,
        education: finalEducation.map((edu: any, index: number) => {
          const dateString = edu.date || edu.dateRange || '';
          const dateParts = typeof dateString === 'string' ? dateString.split(' - ') : [];
          return {
            id: edu.id || `edu-${index}`,
            institution: edu.institution || '',
            degree: edu.studyType || edu.degree || '',
            field: edu.area || edu.field || '',
            location: edu.location || '',
            website: extractUrl(edu.url),
            dateRange: dateString,
            startDate: dateParts[0] || edu.startDate || '',
            endDate: dateParts[1] || edu.endDate || '',
            current: (typeof dateString === 'string' && dateString.includes('Present')) || edu.current || false,
            gpa: edu.score || edu.gpa || '',
            description: edu.summary || edu.description || '',
          };
        }),
        experience: finalExperience.map((exp: any, index: number) => {
          const dateString = exp.date || exp.dateRange || '';
          const dateParts = typeof dateString === 'string' ? dateString.split(' - ') : [];
          
          // Handle missions array - convert to description string
          let description = exp.summary || exp.description || '';
          if (Array.isArray(exp.missions) && exp.missions.length > 0) {
            description = exp.missions.map((m: string) => `• ${m}`).join('\n');
          }
          
          return {
            id: exp.id || `exp-${index}`,
            company: exp.company || exp.name || '',
            position: exp.position || exp.title || '',
            location: exp.location || '',
            website: extractUrl(exp.url),
            dateRange: dateString,
            startDate: dateParts[0] || exp.startDate || '',
            endDate: dateParts[1] || exp.endDate || 'Present',
            current: (typeof dateString === 'string' && dateString.toLowerCase().includes('present')) || exp.current || false,
            description,
          };
        }),
        skills: finalSkills.map((skill: any, index: number) => ({
          id: skill.id || `skill-${index}`,
          name: skill.name || '',
          level: typeof skill.level === 'string' ? skill.level : (skill.level >= 4 ? 'Expert' : skill.level >= 3 ? 'Advanced' : skill.level >= 2 ? 'Intermediate' : 'Beginner'),
          keywords: skill.keywords || [],
        })),
        languages: languagesData.map((lang: any) => ({
          name: lang.name || '',
          description: lang.description || '',
          level: lang.level || 1,
        })),
        projects: projectsData.map((proj: any, index: number) => ({
          id: proj.id || `proj-${index}`,
          name: proj.name || '',
          description: proj.summary || proj.description || '',
          keywords: proj.keywords || [],
          url: extractUrl(proj.url),
          dateRange: proj.date || '',
        })),
        certifications: certificationsData.map((cert: any, index: number) => ({
          id: cert.id || `cert-${index}`,
          name: cert.name || '',
          issuer: cert.issuer || '',
          date: cert.date || '',
          url: extractUrl(cert.url),
        })),
        awards: awardsData.map((award: any, index: number) => ({
          id: award.id || `award-${index}`,
          title: award.title || award.name || '',
          awarder: award.awarder || '',
          date: award.date || '',
          website: extractUrl(award.url),
          summary: award.summary || award.description || '',
        })),
        publications: publicationsData.map((pub: any, index: number) => ({
          id: pub.id || `pub-${index}`,
          name: pub.name || pub.title || '',
          publisher: pub.publisher || '',
          date: pub.date || '',
          url: extractUrl(pub.url),
          summary: pub.summary || pub.description || '',
        })),
        volunteer: volunteerData.map((vol: any, index: number) => ({
          id: vol.id || `vol-${index}`,
          organization: vol.organization || vol.name || '',
          position: vol.position || '',
          date: vol.date || '',
          location: vol.location || '',
          website: extractUrl(vol.url),
          summary: vol.summary || vol.description || '',
        })),
        references: referencesData.map((ref: any, index: number) => ({
          id: ref.id || `ref-${index}`,
          name: ref.name || '',
          description: ref.description || '',
          summary: ref.summary || '',
          website: extractUrl(ref.url),
        })),
        interests: finalInterests.map((it: any) => ({
          name: it.name || '',
          keywords: Array.isArray(it.keywords) ? it.keywords : [],
        })),
      };
      
      // Close modal and navigate to resume builder directly
      setShowTransformModal(false);
      setIsProcessing(false);
      
      Toast.show({
        type: 'success',
        text1: 'Resume Transformed',
        text2: 'Opening resume builder...',
      });

      // Sanitize all null/undefined values to '' before passing to builder
      // This prevents Zod validation failures from null fields in the API response
      const sanitizedTransformedData = deepSanitize(transformedData);

      // Filter out empty placeholder entries that have no meaningful data
      // These are created by the extraction API with all-empty fields
      const filterEmpty = (arr: any[], keyFields: string[]) =>
        arr.filter((item: any) => keyFields.some(f => {
          const val = item[f];
          return typeof val === 'string' ? val.trim() !== '' : !!val;
        }));
      sanitizedTransformedData.experience = filterEmpty(sanitizedTransformedData.experience || [], ['company', 'position']);
      sanitizedTransformedData.education = filterEmpty(sanitizedTransformedData.education || [], ['institution', 'field']);
      sanitizedTransformedData.skills = filterEmpty(sanitizedTransformedData.skills || [], ['name']);
      sanitizedTransformedData.certifications = filterEmpty(sanitizedTransformedData.certifications || [], ['name']);
      sanitizedTransformedData.projects = filterEmpty(sanitizedTransformedData.projects || [], ['name']);
      sanitizedTransformedData.publications = filterEmpty(sanitizedTransformedData.publications || [], ['name']);
      sanitizedTransformedData.volunteer = filterEmpty(sanitizedTransformedData.volunteer || [], ['organization', 'position']);
      sanitizedTransformedData.awards = filterEmpty(sanitizedTransformedData.awards || [], ['title']);
      sanitizedTransformedData.languages = filterEmpty(sanitizedTransformedData.languages || [], ['name']);
      sanitizedTransformedData.references = filterEmpty(sanitizedTransformedData.references || [], ['name']);

      // Navigate to ResumeBuilder with resumeId + extracted data
      // The builder will use PATCH to save the full data on that resume ID
      navigation.navigate('ResumeBuilder', {
        resumeId: createdResumeId,
        extractedData: sanitizedTransformedData,
        extractedText: processResult.extracted_text,
        sourceAction: 'resume_transform', // 💳 Pass source for credit deduction
      } as any);

    } catch (error: any) {
      setIsProcessing(false);
      Toast.show({
        type: 'error',
        text1: 'Transform Failed',
        text2: error.message || 'Failed to transform resume',
      });
    }
  };

  const handleEditResume = (resumeId: string) => {
    navigation.navigate('ResumeBuilder', {resumeId, sourceAction: 'resume_transform'});
  };

  const handleDeleteResume = (resumeId: string, resumeName: string) => {
    Alert.alert(
      'Delete Resume',
      `Are you sure you want to delete "${resumeName}"?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteResumeMutation.mutate(resumeId, {
              onSuccess: () => {
                Toast.show({
                  type: 'success',
                  text1: 'Success',
                  text2: 'Resume deleted successfully',
                });
              },
              onError: (error: any) => {
                Toast.show({
                  type: 'error',
                  text1: 'Error',
                  text2: error.message || 'Failed to delete resume',
                });
              },
            });
          },
        },
      ],
    );
  };

  // Get template name from metadata
  const getTemplateName = (templateKey: string): string => {
    const template = RESUME_TEMPLATES.find(t => 
      t.id.toLowerCase() === templateKey.toLowerCase()
    );
    return template?.name || templateKey;
  };

  // Render loading state
  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Transform Your Resume</Text>
            <Text style={styles.headerSubtitle}>Upload and transform resumes</Text>
          </View>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading resumes...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Transform Your Resume</Text>
          <Text style={styles.headerSubtitle}>Upload and transform resumes</Text>
        </View>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl 
            refreshing={isLoading} 
            onRefresh={handleRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }>
        {/* Transform Resume Card */}
        <TouchableOpacity style={styles.transformCard} onPress={handleCreateNew}>
          <View style={styles.transformIconContainer}>
            <Icon name="file-swap-outline" size={48} color={COLORS.primary} />
          </View>
          <Text style={styles.transformCardTitle}>Transform Your Resume</Text>
          <Text style={styles.transformCardSubtitle}>
            Upload your existing resume to transform it
          </Text>
        </TouchableOpacity>

        {/* My Resumes Section - without template cards */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            My Resumes{resumes && <Text> ({resumes.length})</Text>}
          </Text>
          
          {resumes && resumes.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Icon name="file-document-outline" size={64} color={COLORS.textSecondary} />
              <Text style={styles.emptyTitle}>No Resumes Yet</Text>
              <Text style={styles.emptyMessage}>
                Transform your first resume to get started
              </Text>
            </View>
          ) : (
            <View style={styles.resumesGrid}>
              {resumes?.map((resume) => (
                <TouchableOpacity
                  key={resume.id}
                  style={styles.resumeCard}
                  onPress={() => handleEditResume(resume.id)}>
                  <View style={styles.resumeThumbnail}>
                    <View style={styles.resumePreview}>
                      <Icon name="file-document-outline" size={48} color={COLORS.textSecondary} />
                    </View>
                  </View>
                  <View style={styles.resumeInfo}>
                    <Text style={styles.resumeName} numberOfLines={2}>
                      {resume.title || 'Untitled Resume'}
                    </Text>
                    <Text style={styles.resumeTemplate}>
                      {getTemplateName(resume.data.metadata.template)}
                    </Text>
                    <View style={styles.resumeFooter}>
                      <Icon name="clock-outline" size={14} color={COLORS.textSecondary} />
                      <Text style={styles.resumeTime}>
                        {getTimeAgo(resume.updatedAt)}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.resumeActions}>
                    <TouchableOpacity 
                      style={styles.actionButton}
                      onPress={() => handleEditResume(resume.id)}>
                      <Icon name="pencil" size={20} color={COLORS.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.actionButton}
                      onPress={(e) => {
                        e.stopPropagation();
                        handleDeleteResume(
                          resume.id, 
                          resume.title || resume.data.basics.name || 'this resume'
                        );
                      }}
                      disabled={deleteResumeMutation.isPending}>
                      <Icon 
                        name={deleteResumeMutation.isPending ? "loading" : "delete-outline"} 
                        size={20} 
                        color={COLORS.error} 
                      />
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* Transform Resume Modal */}
      <TransformResumeModal
        visible={showTransformModal}
        onClose={() => setShowTransformModal(false)}
        onSubmit={handleTransformResume}
        isLoading={isProcessing}
      />

      <ConsentModal
        isVisible={showConsentModal}
        onAccept={async () => {
          await saveConsent(true);
          setShowConsentModal(false);
          if (pendingTransform) {
            handleTransformResume(
              pendingTransform.title,
              pendingTransform.slug,
              pendingTransform.file,
              pendingTransform.jobDescription
            );
            setPendingTransform(null);
          }
        }}
        onDecline={() => {
          setShowConsentModal(false);
          setPendingTransform(null);
          Alert.alert(
            'Consent Required',
            'You must agree to the data processing terms to use the AI resume features.',
            [{ text: 'OK' }]
          );
        }}
      />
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
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    marginHorizontal: SPACING.md,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 44,
    height: 44,
  },
  content: {
    flex: 1,
    padding: SPACING.md,
  },
  transformCard: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    marginBottom: SPACING.lg,
  },
  transformIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  transformCardTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  transformCardSubtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  resumesGrid: {
    gap: SPACING.md,
  },
  resumeCard: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  resumeThumbnail: {
    marginRight: SPACING.md,
  },
  resumePreview: {
    width: 60,
    height: 80,
    backgroundColor: COLORS.backgroundGray,
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  resumeInfo: {
    flex: 1,
  },
  resumeName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  resumeTemplate: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  resumeFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  resumeTime: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  resumeActions: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  actionButton: {
    padding: SPACING.xs,
  },
  bottomPadding: {
    height: SPACING.xl,
  },
  // Loading state styles
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  // Empty state styles
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    marginTop: SPACING.md,
  },
  emptyTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  emptyMessage: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});

export default TransformResumesListScreen;
