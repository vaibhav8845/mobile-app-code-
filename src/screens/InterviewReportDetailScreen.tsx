import React, {useEffect, useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Alert,
  Dimensions,
  BackHandler,
  Linking,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation, useRoute, RouteProp, useFocusEffect} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../constants/theme';
import {useAppSelector} from '../store/hooks';
import {apiService} from '../services/api';
import {RootStackParamList, InterviewReportQuestion} from '../types';
import {downloadInterviewReportPDF} from '../utils/interviewReportPdf';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RoutePropType = RouteProp<RootStackParamList, 'InterviewReportDetail'>;

const {width: SCREEN_WIDTH} = Dimensions.get('window');

const InterviewReportDetailScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RoutePropType>();
  const {interviewId, fromInterview} = route.params;
  const {token, user} = useAppSelector(state => state.auth);

  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [expandedQuestions, setExpandedQuestions] = useState<Set<number>>(new Set());

  // Handle hardware back button - go to Home if coming from interview
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (fromInterview) {
          navigation.reset({
            index: 0,
            routes: [{name: 'MainTabs'}],
          });
          return true; // Prevent default back behavior
        }
        return false; // Use default back behavior
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [fromInterview, navigation])
  );

  // Handle header back button press
  const handleBackPress = () => {
    if (fromInterview) {
      navigation.reset({
        index: 0,
        routes: [{name: 'MainTabs'}],
      });
    } else {
      navigation.goBack();
    }
  };

  // Navigate to home screen
  const handleGoHome = () => {
    navigation.reset({
      index: 0,
      routes: [{name: 'MainTabs'}],
    });
  };

  const fetchReport = async () => {
    try {
      setError(null);
      const response = await apiService.getInterviewReport(interviewId, token || '');
      if (response.status === 200) {
        setReport(response.data);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch interview report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [interviewId]);

  const toggleQuestion = (index: number) => {
    const newExpanded = new Set(expandedQuestions);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedQuestions(newExpanded);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatTime = (seconds: string | number) => {
    const totalSeconds = typeof seconds === 'string' ? parseInt(seconds, 10) : seconds;
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}m ${secs}s`;
  };

  const getScoreColor = (score: number | string) => {
    const numScore = typeof score === 'string' ? parseFloat(score) : score;
    if (numScore >= 70) return '#4CAF50';
    if (numScore >= 50) return '#FF9800';
    return '#F44336';
  };

  const getScoreBgColor = (score: number | string) => {
    const numScore = typeof score === 'string' ? parseFloat(score) : score;
    if (numScore >= 70) return '#E8F5E9';
    if (numScore >= 50) return '#FFF3E0';
    return '#FFEBEE';
  };

  const getStatusInfo = (question: InterviewReportQuestion) => {
    if (question.skipped) return {text: 'Skipped', color: '#FF9800', bg: '#FFF3E0', icon: 'skip-forward'};
    if (question.unanswered) return {text: 'Not Answered', color: '#F44336', bg: '#FFEBEE', icon: 'close-circle'};
    if (question.answered && question.similarityScore <= 6) return {text: 'Wrong Answered', color: '#F44336', bg: '#E8F5E9', icon: 'check-circle'};
    if (question.answered && question.similarityScore > 6) return {text: 'Answered', color: '#4CAF50', bg: '#E8F5E9', icon: 'check-circle'};
    return {text: 'Skipped', color: '#FF9800', bg: '#FFF3E0', icon: 'skip-forward'};
  };

  const parseQuestions = (): InterviewReportQuestion[] => {
    if (!report?.interview?.allquestions) return [];
    try {
      return JSON.parse(report.interview.allquestions);
    } catch {
      return [];
    }
  };

  const getTechnologies = () => {
    if (!report?.technologies) return '';
    return report.technologies.map((t: any) => t.name).join(', ');
  };

  const getInterviewType = () => {
    const type = report?.interview?.interview_type;
    if (type === '1') return 'Default Interview';
    if (type === '2') return 'Custom Interview';
    return 'Interview';
  };

  const getLevelText = () => {
    const level = report?.interview?.level_selected;
    if (level === '1' || level?.toLowerCase() === 'basic') return 'Basic';
    if (level === '2' || level?.toLowerCase() === 'intermediate') return 'Intermediate';
    if (level === '3' || level?.toLowerCase() === 'expert') return 'Expert';
    return level || 'Basic';
  };

  const generateReportText = () => {
    const questions = parseQuestions();
    const answeredQuestions = questions.filter(q => q.answered && q.similarityScore > 0);
    
    let text = '🎯 INTERVIEW REPORT - InterviewAxis\n';
    text += '━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n';
    text += `📋 Name: ${report?.interview?.user_name || user?.name || 'User'}\n`;
    text += `📧 Email: ${report?.interview?.email || user?.email || 'N/A'}\n`;
    text += `🏢 Domain: ${report?.category?.name || 'N/A'}\n`;
    text += `💻 Technology: ${getTechnologies() || 'N/A'}\n`;
    text += `📊 Level: ${getLevelText()}\n`;
    text += `📝 Interview Type: ${getInterviewType()}\n`;
    text += `📅 Date: ${formatDate(report?.interview?.created_at)}\n\n`;
    text += '━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
    text += `🏆 OVERALL SCORE: ${parseFloat(report?.interview?.aggregate_score || '0').toFixed(2)}%\n`;
    text += '━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n';
    text += `✅ Questions Answered: ${answeredQuestions.length}/${questions.length}\n`;
    text += `⏱️ Time Taken: ${formatTime(report?.interview?.total_time_taken || '0')}\n`;
    text += `⏭️ Questions Skipped: ${report?.interview?.questions_skipped || 0}\n\n`;
    
    text += '━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
    text += '📝 QUESTION SUMMARY\n';
    text += '━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n';
    
    questions.forEach((q, index) => {
      text += `Q${index + 1}: ${q.realquestion}\n`;
      text += `Answer: ${q.userAnswer || 'Not Answered'}\n`;
      text += `Score: ${q.similarityScore}% | Time: ${q.timeTaken}\n`;
      if (q.correct_answer) {
        text += `Feedback: ${q.correct_answer}\n`;
      }
      text += '\n';
    });
    
    text += '━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
    text += 'Generated by InterviewAxis App\n';
    
    return text;
  };

  const handleDownload = async () => {
    try {
      setDownloading(true);
      const questions = parseQuestions();
      const answeredQuestions = questions.filter(q => q.answered && q.similarityScore > 0);
      
      const reportData = {
        userName: report?.interview?.user_name || user?.name || 'User',
        email: report?.interview?.email || user?.email || 'N/A',
        domain: report?.category?.name || 'N/A',
        technology: getTechnologies() || 'N/A',
        level: getLevelText(),
        interviewType: getInterviewType(),
        date: formatDate(report?.interview?.created_at),
        overallScore: parseFloat(report?.interview?.aggregate_score || '0'),
        questionsAnswered: answeredQuestions.length,
        totalQuestions: questions.length,
        totalTimeTaken: formatTime(report?.interview?.total_time_taken || '0'),
        questionsSkipped: report?.interview?.questions_skipped || 0,
        questions: questions,
      };

      const result = await downloadInterviewReportPDF(reportData);
      
      if (!result.success) {
        Alert.alert('Error', result.error || 'Failed to download report. Please try again.');
      }
    } catch (err: any) {
      Alert.alert('Error', 'Failed to download report. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const questions = parseQuestions();
  const answeredQuestions = questions.filter(q => q.answered && q.similarityScore > 0);
  const skippedQuestions = questions.filter(q => q.skipped);

  if (loading) {
    return (
      <View style={styles.root}>
        <SafeAreaView style={styles.safeTop}>
          <View style={styles.topHeader}>
            <TouchableOpacity onPress={handleBackPress}>
              <Image source={require('../assets/back_.png')} style={styles.backIcon} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Interview Report</Text>
            <View style={styles.placeholder} />
          </View>
        </SafeAreaView>
        <View style={styles.sheet}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.profile} />
            <Text style={styles.loadingText}>Loading report...</Text>
          </View>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.root}>
        <SafeAreaView style={styles.safeTop}>
          <View style={styles.topHeader}>
            <TouchableOpacity onPress={handleBackPress}>
              <Image source={require('../assets/back_.png')} style={styles.backIcon} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Interview Report</Text>
            <View style={styles.placeholder} />
          </View>
        </SafeAreaView>
        <View style={styles.sheet}>
          <View style={styles.errorContainer}>
            <Icon name="alert-circle-outline" size={60} color="#F44336" />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={fetchReport}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  const scoreValue = parseFloat(report?.interview?.aggregate_score || '0');

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safeTop}>
        <View style={styles.topHeader}>
          <TouchableOpacity onPress={handleBackPress}>
            <Image source={require('../assets/back_.png')} style={styles.backIcon} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Interview Report</Text>
          <TouchableOpacity
            style={styles.downloadButton}
            onPress={handleDownload}
            disabled={downloading}>
            {downloading ? (
              <ActivityIndicator size="small" color={COLORS.textWhite} />
            ) : (
              <Icon name="download" size={22} color={COLORS.textWhite} />
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <View style={styles.sheet}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          
          {/* Score Card */}
          <View style={[styles.scoreCard, {borderLeftColor: getScoreColor(scoreValue)}]}>
            <View style={styles.scoreCardHeader}>
              <View>
                <Text style={styles.scoreLabel}>Overall Score</Text>
                <Text style={[styles.scoreValue, {color: getScoreColor(scoreValue)}]}>
                  {scoreValue.toFixed(1)}%
                </Text>
              </View>
              <View style={[styles.scoreCircle, {backgroundColor: getScoreBgColor(scoreValue)}]}>
                <Icon 
                  name={scoreValue >= 50 ? "trophy" : "alert-circle"} 
                  size={32} 
                  color={getScoreColor(scoreValue)} 
                />
              </View>
            </View>
            
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Icon name="check-circle" size={18} color="#4CAF50" />
                <Text style={styles.statValue}>{answeredQuestions.length}</Text>
                <Text style={styles.statLabel}>Correct</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Icon name="skip-forward" size={18} color="#FF9800" />
                <Text style={styles.statValue}>{skippedQuestions.length}</Text>
                <Text style={styles.statLabel}>Skipped</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Icon name="clock-outline" size={18} color="#2196F3" />
                <Text style={styles.statValue}>{formatTime(report?.interview?.total_time_taken || '0')}</Text>
                <Text style={styles.statLabel}>Time</Text>
              </View>
            </View>
          </View>

          {/* Interview Details */}
          <View style={styles.detailsCard}>
            <Text style={styles.sectionTitle}>Interview Details</Text>
            
            <View style={styles.detailRow}>
              <View style={styles.detailItem}>
                <Icon name="domain" size={20} color={COLORS.profile} />
                <View style={styles.detailTextContainer}>
                  <Text style={styles.detailLabel}>Domain</Text>
                  <Text style={styles.detailValue}>{report?.category?.name || 'N/A'}</Text>
                </View>
              </View>
              <View style={styles.detailItem}>
                <Icon name="code-tags" size={20} color={COLORS.profile} />
                <View style={styles.detailTextContainer}>
                  <Text style={styles.detailLabel}>Technology</Text>
                  <Text style={styles.detailValue}>{getTechnologies() || 'N/A'}</Text>
                </View>
              </View>
            </View>
            
            <View style={styles.detailRow}>
              <View style={styles.detailItem}>
                <Icon name="signal" size={20} color={COLORS.profile} />
                <View style={styles.detailTextContainer}>
                  <Text style={styles.detailLabel}>Level</Text>
                  <Text style={styles.detailValue}>{getLevelText()}</Text>
                </View>
              </View>
              <View style={styles.detailItem}>
                <Icon name="calendar" size={20} color={COLORS.profile} />
                <View style={styles.detailTextContainer}>
                  <Text style={styles.detailLabel}>Date</Text>
                  <Text style={styles.detailValue}>{formatDate(report?.interview?.created_at)}</Text>
                </View>
              </View>
            </View>

            <View style={styles.detailRow}>
              <View style={styles.detailItem}>
                <Icon name="clipboard-list-outline" size={20} color={COLORS.profile} />
                <View style={styles.detailTextContainer}>
                  <Text style={styles.detailLabel}>Interview Type</Text>
                  <Text style={styles.detailValue}>{getInterviewType()}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Questions Section */}
          <View style={styles.questionsSection}>
            <Text style={styles.sectionTitle}>Questions ({questions.length})</Text>
            
            {questions.map((question, index) => {
              const isExpanded = expandedQuestions.has(index);
              const statusInfo = getStatusInfo(question);
              
              return (
                <TouchableOpacity
                  key={index}
                  style={styles.questionCard}
                  onPress={() => toggleQuestion(index)}
                  activeOpacity={0.7}>
                  
                  <View style={styles.questionHeader}>
                    <View style={styles.questionNumberContainer}>
                      <Text style={styles.questionNumber}>Q{index + 1}</Text>
                    </View>
                    
                    <View style={styles.questionContent}>
                      <Text style={styles.questionText} numberOfLines={isExpanded ? undefined : 2}>
                        {question.realquestion}
                      </Text>
                      
                      <View style={styles.questionMeta}>
                        <View style={[styles.statusBadge, {backgroundColor: statusInfo.bg}]}>
                          <Icon name={statusInfo.icon} size={12} color={statusInfo.color} />
                          <Text style={[styles.statusText, {color: statusInfo.color}]}>{statusInfo.text}</Text>
                        </View>
                        
                        <View style={[styles.scoreBadge, {backgroundColor: getScoreBgColor(question.similarityScore)}]}>
                          <Text style={[styles.scoreBadgeText, {color: getScoreColor(question.similarityScore)}]}>
                            {question.similarityScore}%
                          </Text>
                        </View>
                        
                        <View style={styles.timeBadge}>
                          <Icon name="clock-outline" size={12} color="#666" />
                          <Text style={styles.timeText}>{question.timeTaken}</Text>
                        </View>
                      </View>
                    </View>
                    
                    <Icon 
                      name={isExpanded ? "chevron-up" : "chevron-down"} 
                      size={24} 
                      color={COLORS.textSecondary} 
                    />
                  </View>
                  
                  {isExpanded && (
                    <View style={styles.expandedContent}>
                      <View style={styles.answerSection}>
                        <Text style={styles.answerLabel}>Your Answer:</Text>
                        <Text style={styles.answerText}>
                          {question.userAnswer || 'No answer provided'}
                        </Text>
                      </View>
                      
                      {question.correct_answer && (
                        <View style={styles.feedbackSection}>
                          <Text style={styles.feedbackLabel}>Feedback:</Text>
                          <Text style={styles.feedbackText}>{question.correct_answer}</Text>
                        </View>
                      )}
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Score Distribution Chart */}
          <View style={styles.chartCard}>
            <Text style={styles.sectionTitle}>Score Distribution</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.barChart}>
                {questions.map((question, index) => {
                  const score = question.similarityScore || 0;
                  const barHeight = Math.max((score / 100) * 120, 8);
                  return (
                    <View key={index} style={styles.barWrapper}>
                      <Text style={styles.barValue}>{score}</Text>
                      <View style={[styles.bar, {height: barHeight, backgroundColor: getScoreColor(score)}]} />
                      <Text style={styles.barLabel}>Q{index + 1}</Text>
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          </View>

          {/* Suggested Courses */}
          {report?.suggested_courses && report.suggested_courses.length > 0 && (
            <View style={styles.suggestedCoursesCard}>
              <Text style={styles.sectionTitle}>Suggested Courses</Text>
              {report.suggested_courses.map((course: any, index: number) => (
                <View key={course.id ?? index} style={styles.courseItem}>
                  <View style={styles.courseInfo}>
                    <Text style={styles.courseTitle}>{course.title}</Text>
                    <View style={styles.courseMetaRow}>
                      {course.type ? (
                        <View style={styles.courseTypeBadge}>
                          <Text style={styles.courseTypeText}>{course.type}</Text>
                        </View>
                      ) : null}
                      {course.purchase_types ? (
                        <View style={[
                          styles.coursePriceBadge,
                          {backgroundColor: course.purchase_types?.toLowerCase() === 'free' ? '#E8F5E9' : '#FFF3E0'},
                        ]}>
                          <Text style={[
                            styles.coursePriceText,
                            {color: course.purchase_types?.toLowerCase() === 'free' ? '#4CAF50' : '#FF9800'},
                          ]}>{course.purchase_types}</Text>
                        </View>
                      ) : null}
                    </View>
                    {course.description ? (
                      <Text style={styles.courseDescription} numberOfLines={2}>{course.description}</Text>
                    ) : null}
                  </View>
                  {course.links ? (
                    <TouchableOpacity
                      style={styles.courseLink}
                      onPress={() => Linking.openURL(course.links).catch(() =>
                        Alert.alert('Error', 'Unable to open link'),
                      )}>
                      <Icon name="open-in-new" size={14} color={COLORS.textWhite} />
                      <Text style={styles.courseLinkText}>Open</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ))}
            </View>
          )}

          {/* Go to Home Button - only shown when coming from interview */}
          {fromInterview && (
            <TouchableOpacity style={styles.goHomeButton} onPress={handleGoHome}>
              <Icon name="home" size={20} color={COLORS.textWhite} />
              <Text style={styles.goHomeButtonText}>Go to Home</Text>
            </TouchableOpacity>
          )}

        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: COLORS.profile},
  safeTop: {backgroundColor: COLORS.profile},
  topHeader: {
    height: 56,
    backgroundColor: COLORS.profile,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.textWhite,
  },
  backIcon: {width: 24, height: 15},
  placeholder: {width: 40},
  downloadButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheet: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  errorText: {
    marginTop: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.profile,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.xl,
    borderRadius: BORDER_RADIUS.md,
  },
  retryButtonText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  
  // Score Card
  scoreCard: {
    backgroundColor: COLORS.textWhite,
    borderRadius: 16,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  scoreCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  scoreLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  scoreValue: {
    fontSize: 36,
    fontWeight: 'bold',
  },
  scoreCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statDivider: {
    width: 1,
    backgroundColor: '#F0F0F0',
    marginVertical: 4,
  },
  statValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  statLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  
  // Details Card
  detailsCard: {
    backgroundColor: COLORS.textWhite,
    borderRadius: 16,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  detailRow: {
    flexDirection: 'row',
    marginBottom: SPACING.sm,
  },
  detailItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  detailTextContainer: {
    marginLeft: SPACING.xs,
    flex: 1,
  },
  detailLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  detailValue: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  
  // Questions Section
  questionsSection: {
    marginBottom: SPACING.md,
  },
  questionCard: {
    backgroundColor: COLORS.textWhite,
    borderRadius: 12,
    marginBottom: SPACING.sm,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden',
  },
  questionHeader: {
    flexDirection: 'row',
    padding: SPACING.sm,
    alignItems: 'flex-start',
  },
  questionNumberContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.profile,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  questionNumber: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
  },
  questionContent: {
    flex: 1,
  },
  questionText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
    lineHeight: 20,
    marginBottom: SPACING.xs,
  },
  questionMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    marginLeft: 4,
  },
  scoreBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  scoreBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  timeText: {
    fontSize: 11,
    color: '#666',
    marginLeft: 3,
  },
  expandedContent: {
    padding: SPACING.sm,
    paddingTop: 0,
    backgroundColor: '#FAFAFA',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  answerSection: {
    marginBottom: SPACING.sm,
  },
  answerLabel: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  answerText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
    lineHeight: 20,
    backgroundColor: COLORS.textWhite,
    padding: SPACING.sm,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#2196F3',
  },
  feedbackSection: {
    marginTop: SPACING.xs,
  },
  feedbackLabel: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    color: '#4CAF50',
    marginBottom: 4,
  },
  feedbackText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
    lineHeight: 20,
    backgroundColor: '#E8F5E9',
    padding: SPACING.sm,
    borderRadius: 8,
  },
  
  // Chart Card
  chartCard: {
    backgroundColor: COLORS.textWhite,
    borderRadius: 16,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  barChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 160,
    paddingTop: 20,
  },
  barWrapper: {
    alignItems: 'center',
    marginHorizontal: 6,
    width: 36,
  },
  barValue: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  bar: {
    width: 28,
    borderRadius: 6,
    minHeight: 8,
  },
  barLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 6,
    fontWeight: '500',
  },
  
  // Suggested Courses
  suggestedCoursesCard: {
    backgroundColor: COLORS.textWhite,
    borderRadius: 16,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  courseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  courseInfo: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  courseTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  courseMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  courseTypeBadge: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  courseTypeText: {
    fontSize: 11,
    color: '#1976D2',
    fontWeight: '600',
  },
  coursePriceBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  coursePriceText: {
    fontSize: 11,
    fontWeight: '600',
  },
  courseDescription: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  courseLink: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.profile,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    gap: 4,
  },
  courseLinkText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textWhite,
    fontWeight: '600',
  },

  // Go to Home Button
  goHomeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.profile,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    borderRadius: BORDER_RADIUS.lg,
    marginTop: SPACING.lg,
    marginBottom: SPACING.xl,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  goHomeButtonText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    marginLeft: SPACING.sm,
  },
});

export default InterviewReportDetailScreen;
