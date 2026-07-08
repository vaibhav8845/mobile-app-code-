import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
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
import {useResumes, useDeleteResume, useDownloadResume, useCreateResume} from '../hooks/useResumes';
import {useBuilderAuthentication} from '../hooks/useBuilderAuth';
import Toast from 'react-native-toast-message';
import CreateResumeModal from '../components/resume/CreateResumeModal';
import RNFS from 'react-native-fs';
import FileViewer from 'react-native-file-viewer';
import Share from 'react-native-share';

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

type ResumesListNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'ResumesList'
>;

const {width} = Dimensions.get('window');
const cardWidth = (width - SPACING.md * 3) / 2;

const ResumesListScreen = () => {
  const navigation = useNavigation<ResumesListNavigationProp>();
  const [builderAuthComplete, setBuilderAuthComplete] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  
  // Builder authentication hook (for builder-specific features like editing)
  // const {authenticateWithBuilder, isAuthenticating, isAuthenticated} = useBuilderAuthentication();
  
  // Fetch resumes using React Query - uses main auth token, not builder auth
  // So we enable it immediately (true) instead of waiting for builderAuthComplete
  const { data: resumes, isLoading, isError, error, refetch } = useResumes(true);
  const deleteResumeMutation = useDeleteResume();
  const downloadResumeMutation = useDownloadResume();
  const createResumeMutation = useCreateResume();

  // Authenticate with builder API on component mount (for builder-specific features)
  useEffect(() => {
    const initializeBuilderAuth = async () => {
      try {
        // console.log('🚀 Initializing builder authentication...');
        // await authenticateWithBuilder();
        setBuilderAuthComplete(true);
      } catch (error: any) {
        // Don't show error toast - builder auth is optional for viewing resumes
        // Still set to true to allow builder features to work if needed
        setBuilderAuthComplete(true);
      }
    };

    initializeBuilderAuth();
  }, []);

  const handleRefresh = async () => {
    try {
      // Re-authenticate with builder before fetching resumes
      // await authenticateWithBuilder();
      await refetch();
    } catch (error) {
    }
  };

  const handleCreateNew = () => {
    setShowCreateModal(true);
  };

  const handleCreateResume = async (title: string, slug: string) => {
    try {
      const result = await createResumeMutation.mutateAsync({
        title,
        slug,
        visibility: 'private',
      });
      
      setShowCreateModal(false);
      
      Toast.show({
        type: 'success',
        text1: 'Success',
        text2: 'Resume created successfully!',
      });
      
      // Navigate to edit the newly created resume
      const newId = result?.data?.id || result?.id;
      if (newId) {
        navigation.navigate('ResumeBuilder', {resumeId: newId});
      }
    } catch (error: any) {

      const apiMessage = error?.body?.message || error?.message || '';
      let errorMessage = 'Failed to create resume. Please try again.';

      if (apiMessage === 'ResumeSlugAlreadyExists') {
        errorMessage = 'This slug is already taken. Please choose a different one.';
      } else if (apiMessage) {
        errorMessage = apiMessage;
      }

      Toast.show({
        type: 'error',
        text1: 'Create Failed',
        text2: errorMessage,
        visibilityTime: 4000,
      });
    }
  };

  const handleEditResume = (resumeId: string) => {
    navigation.navigate('ResumeBuilder', {resumeId});
  };

  const handleDownloadResume = (resumeId: string, resumeName: string) => {
    downloadResumeMutation.mutate(resumeId, {
      onSuccess: async (response) => {
        
        // Check if response contains a URL to download
        const downloadUrl = response?.url || response?.data?.url || response?.downloadUrl;
        
        if (downloadUrl) {
          try {
            const fileName = `${resumeName.replace(/\s+/g, '_')}_${Date.now()}.pdf`;
            
            if (Platform.OS === 'android') {
              // Download to Downloads folder on Android
              const downloadsPath = `${RNFS.DownloadDirectoryPath}/${fileName}`;
              
              // Download the file
              const downloadResult = await RNFS.downloadFile({
                fromUrl: downloadUrl,
                toFile: downloadsPath,
              }).promise;
              
              if (downloadResult.statusCode === 200) {
                Toast.show({
                  type: 'success',
                  text1: 'Resume Downloaded',
                  text2: `Saved to Downloads: ${fileName}`,
                });
                
                // Open the PDF for preview
                try {
                  await FileViewer.open(downloadsPath, {
                    showOpenWithDialog: false,
                    displayName: fileName,
                  });
                } catch (openError) {
                  Alert.alert(
                    'Resume Downloaded',
                    `Your resume has been saved to Downloads folder.\n\nFile: ${fileName}`,
                    [{text: 'OK'}]
                  );
                }
              } else {
                throw new Error('Download failed');
              }
            } else {
              // For iOS, use Share sheet
              const cachePath = `${RNFS.CachesDirectoryPath}/${fileName}`;
              
              const downloadResult = await RNFS.downloadFile({
                fromUrl: downloadUrl,
                toFile: cachePath,
              }).promise;
              
              if (downloadResult.statusCode === 200) {
                await Share.open({
                  url: cachePath,
                  type: 'application/pdf',
                  title: 'Save Resume PDF',
                  failOnCancel: false,
                });
                
                Toast.show({
                  type: 'success',
                  text1: 'Success',
                  text2: `${resumeName} downloaded successfully`,
                });
              } else {
                throw new Error('Download failed');
              }
            }
          } catch (downloadError: any) {
            Toast.show({
              type: 'error',
              text1: 'Download Failed',
              text2: downloadError.message || 'Failed to download resume file',
            });
          }
        } else {
          // If no URL, just show success (API might have triggered email or other action)
          Toast.show({
            type: 'success',
            text1: 'Success',
            text2: `${resumeName} downloaded successfully`,
          });
        }
      },
      onError: (error: any) => {
        Toast.show({
          type: 'error',
          text1: 'Download Failed',
          text2: error.message || 'Failed to download resume',
        });
      },
    });
  };

  const [deletingId, setDeletingId] = useState<string | null>(null);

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
            setDeletingId(resumeId);
            deleteResumeMutation.mutate(resumeId, {
              onSuccess: () => {
                setDeletingId(null);
                Toast.show({
                  type: 'success',
                  text1: 'Success',
                  text2: 'Resume deleted successfully',
                });
              },
              onError: (error: any) => {
                setDeletingId(null);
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

  // Render loading state - only wait for resume loading, not builder auth
  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>My Resumes</Text>
            <Text style={styles.headerSubtitle}>Manage your resumes</Text>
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

  // Render error state
  // if (isError) {
  //   return (
  //     <SafeAreaView style={styles.container}>
  //       <View style={styles.header}>
  //         <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
  //           <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
  //         </TouchableOpacity>
  //         <View style={styles.headerCenter}>
  //           <Text style={styles.headerTitle}>My Resumes</Text>
  //           <Text style={styles.headerSubtitle}>Manage your resumes</Text>
  //         </View>
  //         <TouchableOpacity onPress={handleCreateNew} style={styles.createButton}>
  //           <Icon name="plus" size={24} color={COLORS.textWhite} />
  //         </TouchableOpacity>
  //       </View>
  //       <View style={styles.errorContainer}>
  //         <Icon name="alert-circle-outline" size={64} color={COLORS.error} />
  //         <Text style={styles.errorTitle}>Failed to Load Resumes</Text>
  //         <Text style={styles.errorMessage}>
  //           {error?.message || 'An error occurred while fetching your resumes'}
  //         </Text>
  //         <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
  //           <Text style={styles.retryButtonText}>Retry</Text>
  //         </TouchableOpacity>
  //       </View>
  //     </SafeAreaView>
  //   );
  // }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>My Resumes</Text>
          <Text style={styles.headerSubtitle}>Manage your resumes</Text>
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
        {/* Create New Card */}
        <TouchableOpacity style={styles.createCard} onPress={handleCreateNew}>
          <View style={styles.createIconContainer}>
            <Icon name="plus" size={48} color={COLORS.primary} />
          </View>
          <Text style={styles.createCardTitle}>Create New Resume</Text>
          <Text style={styles.createCardSubtitle}>
            Start building from scratch
          </Text>
        </TouchableOpacity>

        {/* Templates Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Browse Templates</Text>
            <TouchableOpacity onPress={() => navigation.navigate('TemplateSelection')}>
              <Text style={styles.viewAllButton}>View All</Text>
            </TouchableOpacity>
          </View>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.templatesContainer}>
            {RESUME_TEMPLATES.slice(0, 4).map((template) => (
              <TouchableOpacity
                key={template.id}
                style={styles.templateCard}>
                <Image 
                  source={template.thumbnail}
                  style={styles.templateImage}
                  resizeMode="cover"
                />
                <Text style={styles.templateName}>{template.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* My Resumes Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {`My Resumes${resumes ? ` (${resumes.length})` : ''}`}
          </Text>
          
          {resumes && resumes.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Icon name="file-document-outline" size={64} color={COLORS.textSecondary} />
              <Text style={styles.emptyTitle}>No Resumes Yet</Text>
              <Text style={styles.emptyMessage}>
                Create your first resume to get started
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
                      {resume.title 
                      // || resume.data.basics.name 
                      || 'Untitled Resume'}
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
                    {/* <TouchableOpacity 
                      style={styles.actionButton}
                      onPress={() => handleDownloadResume(
                        resume.id, 
                        resume.title || resume.data.basics.name || 'Resume'
                      )}
                      disabled={downloadResumeMutation.isPending}>
                      <Icon 
                        name={downloadResumeMutation.isPending ? "loading" : "download"} 
                        size={20} 
                        color={COLORS.textSecondary} 
                      />
                    </TouchableOpacity> */}
                    <TouchableOpacity 
                      style={styles.actionButton}
                      onPress={() => {
                        handleDeleteResume(
                          resume.id, 
                          resume.title || resume.data.basics.name || 'this resume'
                        );
                      }}
                      disabled={deletingId === resume.id}>
                      {deletingId === resume.id ? (
                        <ActivityIndicator size="small" color={COLORS.error} />
                      ) : (
                        <Icon name="delete-outline" size={20} color={COLORS.error} />
                      )}
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* Create Resume Modal */}
      <CreateResumeModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateResume}
        isLoading={createResumeMutation.isPending}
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
  createCard: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    marginBottom: SPACING.lg,
  },
  createIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  createCardTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  createCardSubtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  viewAllButton: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary,
    fontWeight: '600',
  },
  templatesContainer: {
    gap: SPACING.md,
  },
  templateCard: {
    width: 120,
    alignItems: 'center',
  },
  templateImage: {
    width: 120,
    height: 160,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  templatePreview: {
    width: 120,
    height: 160,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    justifyContent: 'center',
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  templateLines: {
    gap: SPACING.xs,
  },
  templateLine: {
    height: 8,
    backgroundColor: COLORS.textSecondary + '40',
    borderRadius: 4,
    width: '100%',
  },
  templateName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.textPrimary,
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
    alignItems: 'center',
  },
  resumeName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  resumeTemplate: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  resumeFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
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
  // Error state styles
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  errorTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  errorMessage: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
  },
  retryButtonText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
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

export default ResumesListScreen;
