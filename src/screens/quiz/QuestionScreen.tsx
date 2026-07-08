import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, SafeAreaView, StatusBar, Platform, Dimensions, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { quizApi } from '../../services/quiz/api';
import { useLang } from './LanguageContext';
import { useAppSelector, useAppDispatch } from '../../store/hooks';
import { updateUser } from '../../store/authSlice';
import { apiService } from '../../services/api';

const { width } = Dimensions.get('window');

const QuestionScreen = ({ category, level, language, onBack, onNext }: { category: any; level?: string; language?: string; onBack: () => void; onNext: (score: number, total: number) => void }) => {
  const { tr } = useLang();
  const token = useAppSelector((state: any) => state.auth.token);
  const dispatch = useAppDispatch();
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [timeLeft, setTimeLeft] = useState(15);
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<{[key: number]: string}>({});
  const answersRef = React.useRef<{[key: number]: string}>({});
  const [startTime, setStartTime] = useState(Date.now());
  const [deducted, setDeducted] = useState(false); // prevent multiple deductions

  // 💳 Deduct credit AS SOON AS QUIZ STARTS
  useEffect(() => {
    const deductCredit = async () => {
      if (token && !deducted) {
        try {
          const deductResponse = await apiService.checkCredits(token, 'quiz_game');

          if (deductResponse.status === 200 || deductResponse.status === 201) {
            setDeducted(true);
            // Refresh profile to sync Redux
            const profileResp: any = await apiService.getUserProfile(token);
            if (profileResp?.data) {
              dispatch(updateUser({
                ...profileResp.data,
                credits: String(profileResp.data.credits || '0'),
                default_interview: profileResp.data.default_interview ?? 0,
                custom_interview: profileResp.data.custom_interview ?? 0,
                resume_builder: profileResp.data.resume_builder ?? 0,
                resume_modifier: profileResp.data.resume_modifier ?? 0,
                resume_transform: profileResp.data.resume_transform ?? 0,
                quiz_game: profileResp.data.quiz_game ?? 0,
              }));
            }
          } else {
          }
        } catch (err: any) {
        } finally {
        }
      }
    };

    deductCredit();
  }, [token, deducted, dispatch]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentScore, setCurrentScore] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const timerRef = React.useRef<NodeJS.Timeout | null>(null);
  const isSubmittingRef = React.useRef(false);
  const handleSubmitRef = React.useRef<() => void>(() => {});
  const handleNextRef = React.useRef<() => void>(() => {});

  useEffect(() => {
    if (category) {
      fetchQuestions();
    }
  }, [category]);

  // Start timer when questions are loaded
  useEffect(() => {
    if (!loading && questions.length > 0) {
      setTimeLeft(30);
    }
  }, [loading, questions.length]);

  useEffect(() => {
    // Only start timer if we have questions and not loading
    if (loading || questions.length === 0) return;
    
    // Clear any existing timer
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    
    // Reset timer for new question
    setTimeLeft(15);
    
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }
          if (!isSubmittingRef.current) {
            handleNextRef.current();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [currentIndex, loading, questions.length]);

  const fetchQuestions = async () => {
    try {
      setLoading(true);
      setError('');
      
      if (!category) {
        setError('No category selected');
        return;
      }
      
      const type = category.type || 'general';
      const categoryName = category.name || category.category_name || category.id;
      let response;
      if (category.isJobUrl) {
        const raw = await quizApi.playJobUrlQuiz(categoryName);
        // raw is already the questions array after api.ts parsing
        // but we need job_title for submit — store it back
        response = raw;
        if (raw._jobTitle) category.jobTitle = raw._jobTitle;
      } else {
        response = await quizApi.playQuiz(type, categoryName, level, language);
      }
      
      let questionData = [];
      if (response.status === true || response.status === 'success') {
        questionData = response.data || response.questions || [];
      } else if (Array.isArray(response)) {
        questionData = response;
      } else if (response.data) {
        questionData = response.data;
      }
      setQuestions(questionData);
      
      if (questionData.length === 0) {
        setError('No questions available for this category');
      }
    } catch (error) {
      setError('Cannot connect to server');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (isSubmittingRef.current || !category) {
      return;
    }
    
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    
    try {
      const timeTaken = Math.floor((Date.now() - startTime) / 1000);
      const result = await quizApi.submitQuiz(
        answersRef.current,
        category?.isJobUrl ? 'technical' : (category?.type || 'general'),
        category?.isJobUrl ? (category?.jobTitle || 'Job Based') : (category?.name || 'quiz'),
        timeTaken
      );
      
      // Credit deduction moved to useEffect (Start of Quiz)
      onNext(result.score, result.total_questions);
    } catch (error) {
      Alert.alert(tr.submissionFailed, tr.submissionMsg, [{ text: tr.ok, onPress: onBack }]);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };
  handleSubmitRef.current = handleSubmit;

  const handleNext = () => {
    if (isSubmittingRef.current) return;

    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setSelectedOption(null);
      setShowResult(false);
    } else {
      setTimeout(() => {
        handleSubmit();
      }, 100);
    }
  };
  handleNextRef.current = handleNext;

  const handleOptionSelect = (optionId: string) => {
    if (showResult || isSubmittingRef.current) return;
    
    setSelectedOption(optionId);
    const correctIndex = parseInt(currentQuestion.correct || currentQuestion.correct_answer || '0');
    const correctAnswer = String.fromCharCode(65 + correctIndex);
    const correct = optionId === correctAnswer;
    setIsCorrect(correct);
    setShowResult(true);
    
    if (correct) {
      setCurrentScore(prev => prev + 10);
    }
    
    // Save answer immediately
    answersRef.current = { ...answersRef.current, [currentQuestion.id]: optionId };
    
    setTimeout(() => {
      handleNext();
    }, 1500);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const currentQuestion = questions[currentIndex];

  if (!loading && !error && questions.length > 0 && !currentQuestion) {
    return null;
  }
  const options = currentQuestion ? [
    { id: 'A', text: currentQuestion.options?.[0] || currentQuestion.option_a || 'Option A' },
    { id: 'B', text: currentQuestion.options?.[1] || currentQuestion.option_b || 'Option B' },
    { id: 'C', text: currentQuestion.options?.[2] || currentQuestion.option_c || 'Option C' },
    { id: 'D', text: currentQuestion.options?.[3] || currentQuestion.option_d || 'Option D' }
  ] : [];

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#6A9C96" />
          <Text style={styles.loadingText}>{tr.loadingQuestions}</Text>
          <Text style={styles.infoText}>Category: {category?.name}</Text>
          <Text style={styles.infoText}>Type: {category?.type}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <Text style={styles.infoText}>Check console for details</Text>
          <TouchableOpacity style={styles.nextButton} onPress={onBack}>
            <Text style={styles.nextButtonText}>{tr.goBack}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (questions.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <Text style={styles.warningText}>{tr.noQuestionsFound}</Text>
          <Text style={styles.infoText}>Category: {category?.name}</Text>
          <Text style={styles.infoText}>Type: {category?.type}</Text>
          <TouchableOpacity style={styles.nextButton} onPress={onBack}>
            <Text style={styles.nextButtonText}>{tr.goBack}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F2EFE8" translucent={false} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconButton} onPress={() =>
          Alert.alert(tr.exitQuiz, tr.exitConfirm, [
            { text: tr.cancel, style: 'cancel' },
            { text: tr.exit, style: 'destructive', onPress: onBack },
          ])
        }>
          <Text style={styles.backArrow}>{'\u2039'}</Text>
        </TouchableOpacity>
        <View style={styles.pill}>
          <Text style={styles.pillText}>Score: {currentScore}</Text>
        </View>
        <View style={styles.pill}>
          <Text style={styles.pillText}>⏱ {formatTime(timeLeft)}</Text>
        </View>
      </View>

      {/* Segmented Progress Bar */}
      <View style={styles.segmentedProgressContainer}>
        {questions.map((_, idx) => (
          <View key={idx} style={[styles.segment, idx <= currentIndex ? styles.segmentActive : styles.segmentInactive]} />
        ))}
      </View>

      {/* Main Card */}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.cardContainer}>
          <View style={styles.card}>
            <Text style={styles.questionText}>
              {String(currentIndex + 1).padStart(2, '0')}. {currentQuestion.question}
            </Text>

            {/* Inner timer bar */}
            <View style={styles.innerProgressBarTrack}>
              <View style={[styles.innerProgressBarFill, {
                width: `${(timeLeft / 15) * 100}%` as any,
                backgroundColor: timeLeft <= 5 ? '#D8604C' : timeLeft <= 10 ? '#FFA500' : '#718A8E',
              }]} />
            </View>

            {/* Options */}
            <View style={styles.optionsContainer}>
              {options.map((option, i) => {
                const correctIndex = currentQuestion ? parseInt(currentQuestion.correct || currentQuestion.correct_answer || '0') : 0;
                const correctAnswer = String.fromCharCode(65 + correctIndex);
                const isCorrectOption = option.id === correctAnswer;
                const isSelected = selectedOption === option.id;
                const showCorrect = showResult && isCorrectOption;
                const showWrong = showResult && isSelected && !isCorrect;
                const isActive = showCorrect || showWrong || (isSelected && !showResult);
                const activeStyle = showCorrect ? styles.optionCorrect : showWrong ? styles.optionWrong : isSelected ? styles.optionSelected : null;
                const showBorder = !isActive && i !== options.length - 1;

                return (
                  <TouchableOpacity
                    key={option.id}
                    activeOpacity={0.8}
                    onPress={() => handleOptionSelect(option.id)}
                    disabled={showResult}
                    style={[styles.optionItem, activeStyle, showBorder && styles.optionBorder]}
                  >
                    <View style={styles.optionContent}>
                      <View style={[styles.optionBadge, isActive && styles.optionBadgeActive]}>
                        <Text style={[styles.optionBadgeText, isActive && styles.optionBadgeTextActive]}>{option.id}</Text>
                      </View>
                      <Text style={[styles.optionText, isActive && styles.optionTextActive]}>{option.text}</Text>
                    </View>
                    {showCorrect && <Text style={styles.checkIcon}>✓</Text>}
                    {showWrong && <Text style={styles.checkIcon}>✗</Text>}
                    {isSelected && !showResult && <Text style={styles.checkIcon}>✓</Text>}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2EFE8', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  loadingText: { fontSize: 16, color: '#666', marginTop: 20, textAlign: 'center' },
  infoText: { fontSize: 14, color: '#999', marginTop: 10, textAlign: 'center' },
  errorText: { fontSize: 18, color: '#D8604C', marginBottom: 10, textAlign: 'center', fontWeight: 'bold' },
  warningText: { fontSize: 18, color: '#FFA500', marginBottom: 10, textAlign: 'center', fontWeight: 'bold' },
  nextButton: { marginTop: 20, backgroundColor: '#375C53', borderRadius: 14, paddingVertical: 14, paddingHorizontal: 32 },
  nextButtonText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },

  // Header
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginTop: 16 },
  iconButton: { backgroundColor: '#E7E2D6', width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  backArrow: { fontSize: 28, color: '#555', lineHeight: 34, marginTop: -2 },
  pill: { backgroundColor: '#E7E2D6', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, flexDirection: 'row', alignItems: 'center' },
  pillText: { fontSize: 14, color: '#333', fontWeight: '500' },

  // Segmented progress
  segmentedProgressContainer: { flexDirection: 'row', paddingHorizontal: 20, marginTop: 20, justifyContent: 'space-between' },
  segment: { height: 4, borderRadius: 2, flex: 1, marginHorizontal: 2 },
  segmentActive: { backgroundColor: '#72A383' },
  segmentInactive: { backgroundColor: '#D1CEC4' },

  // Scroll + Card
  scrollContent: { paddingBottom: 32 },
  cardContainer: { paddingHorizontal: 20, marginTop: 20 },
  card: { backgroundColor: '#FAF8F3', borderRadius: 24, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  questionText: { fontSize: 22, fontWeight: '800', color: '#1C243B', lineHeight: 30, fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', marginBottom: 16 },

  // Inner timer bar
  innerProgressBarTrack: { height: 8, backgroundColor: '#DEDEDE', borderRadius: 4, marginBottom: 20 },
  innerProgressBarFill: { height: '100%', borderRadius: 4 },

  // Options
  optionsContainer: {},
  optionItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, borderRadius: 20, marginBottom: 4 },
  optionBorder: { borderBottomWidth: 1, borderBottomColor: '#EBE5D6', borderRadius: 0 },
  optionSelected: { backgroundColor: '#375C53', shadowColor: '#375C53', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
  optionCorrect: { backgroundColor: '#4CAF50', shadowColor: '#4CAF50', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
  optionWrong: { backgroundColor: '#D8604C', shadowColor: '#D8604C', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
  optionContent: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  optionBadge: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#EBE5D6', justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  optionBadgeActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  optionBadgeText: { fontSize: 14, fontWeight: '700', color: '#555' },
  optionBadgeTextActive: { color: '#FFF' },
  optionText: { fontSize: 15, color: '#2C3440', fontWeight: '500', flex: 1 },
  optionTextActive: { color: '#FFFFFF', fontWeight: '600' },
  checkIcon: { fontSize: 18, color: '#FFF', fontWeight: 'bold' },
});

export default QuestionScreen;
