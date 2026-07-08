import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Alert,
  Animated,
  Platform,
  PermissionsAndroid,
  ScrollView,
  Modal,
  BackHandler,
  Linking,
} from 'react-native';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Video from 'react-native-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants/theme';
import { RootStackParamList, Question } from '../types';
import { apiService } from '../services/api';
import { useAppSelector } from '../store/hooks';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
} from 'react-native-vision-camera';

// Voice to Text library for speech recognition
// OLD LIBRARY - COMMENTED OUT
// import * as VoiceToText from '@ascendtis/react-native-voice-to-text';

// NEW LIBRARY - @appcitor/react-native-voice-to-text
import VoiceToText, { VoiceToTextEvents } from '@appcitor/react-native-voice-to-text';

type NavProp = NativeStackNavigationProp<RootStackParamList, 'InterviewVideo'>;
type RouteProps = RouteProp<RootStackParamList, 'InterviewVideo'>;

const { width, height } = Dimensions.get('window');
const CLOUDINARY_HOST = 'res.cloudinary.com';

// Video Question type from new API
interface VideoQuestion {
  id?: number;
  question: string;
  video: string; // Mapped from video_url
  ideal_answer?: string;
  status?: string;
}

const extractHostname = (value: string) => {
  return value.replace(/^[a-zA-Z]+:\/\//, '').split('/')[0];
};

const ensureSecureVideoUrl = (rawUrl?: string | null): string | null => {
  if (!rawUrl) {
    return null;
  }

  const trimmedUrl = rawUrl.trim();

  if (!trimmedUrl) {
    return null;
  }

  // Handle relative URLs (anything not starting with a protocol or //)
  if (!trimmedUrl.includes('://') && !trimmedUrl.startsWith('//')) {
    // Since BASE_URL in api.ts is 'https://www.interviewaxis.com/api',
    // the base domain is 'https://www.interviewaxis.com'
    const baseUrl = 'https://www.interviewaxis.com';
    const normalizedUrl = trimmedUrl.startsWith('/') ? trimmedUrl : `/${trimmedUrl}`;
    const fullUrl = `${baseUrl}${normalizedUrl}`;
    return fullUrl;
  }

  if (trimmedUrl.startsWith('https://')) {
    return trimmedUrl;
  }

  if (trimmedUrl.startsWith('http://')) {
    try {
      const host = extractHostname(trimmedUrl);
      if (host === CLOUDINARY_HOST || host.endsWith(`.${CLOUDINARY_HOST}`)) {
        const upgradedUrl = trimmedUrl.replace(/^http:\/\//i, 'https://');
        return upgradedUrl;
      }
    } catch (parseError) {
    }

    return trimmedUrl;
  }

  // Filter out image URLs that might be returned on error
  const lowerUrl = trimmedUrl.toLowerCase();
  if (lowerUrl.endsWith('.jpg') || lowerUrl.endsWith('.jpeg') || lowerUrl.endsWith('.png') || lowerUrl.endsWith('.gif')) {
    return null;
  }

  return trimmedUrl;
};

const InterviewVideoScreen = () => {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<RouteProps>();
  const insets = useSafeAreaInsets();

  // Camera hooks
  const { hasPermission: hasCameraPermission, requestPermission: requestCameraPermission } = useCameraPermission();
  const device = useCameraDevice('front');

  // COMMENTED OUT: Previous flow using questions from route params
  // const {questions, selectedFields} = route.params;

  // NEW: Get selectedFields from route params, questions will come from API
  const { selectedFields } = route.params;

  // NEW: State for video questions from the new API
  const [videoQuestions, setVideoQuestions] = useState<VideoQuestion[]>([]);
  const videoQuestionsRef = useRef<VideoQuestion[]>([]);
  
  // Keep ref in sync with state
  useEffect(() => {
    videoQuestionsRef.current = videoQuestions;
  }, [videoQuestions]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [loadingVideo, setLoadingVideo] = useState(false);
  const [timer, setTimer] = useState(120); // 2 minute timer for each question
  const [totalTime, setTotalTime] = useState(0);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [videoEnded, setVideoEnded] = useState(false);

  // 3-second countdown before mic starts (like web version)
  const [countdown, setCountdown] = useState(3);
  const [countdownActive, setCountdownActive] = useState(false);
  const [showMicCountdown, setShowMicCountdown] = useState(false);

  // Audio recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordedAnswer, setRecordedAnswer] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const recordingStartTime = useRef<number>(0);
  const speakingCheckInterval = useRef<any>(null);

  // Refs to track state in event handlers (for continuous listening)
  const isRecordingRef = useRef(false);
  const isVoiceAvailableRef = useRef(false);
  const isSpeechRecognitionActiveRef = useRef(false);

  // Speech recognition state
  const [partialResults, setPartialResults] = useState<string>('');
  const [speechError, setSpeechError] = useState<string>('');
  const [isVoiceAvailable, setIsVoiceAvailable] = useState<boolean>(false);

  // Camera state
  const [isCameraOn, setIsCameraOn] = useState(false);

  // Safety Ref to prevent state updates after unmount
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Button states (like web version - all buttons always visible)
  const [isSubmitDisabled, setIsSubmitDisabled] = useState(true);
  const [isNextDisabled, setIsNextDisabled] = useState(false); // Next is always enabled
  const [isSkipDisabled, setIsSkipDisabled] = useState(false);

  // Audio wave animation - now shows constantly when recording (WhatsApp-like)
  const waveAnimations = useRef([...Array(5)].map(() => new Animated.Value(0.3))).current;

  // Pulse animation for mic button (from VoiceInput reference)
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Track if answer was submitted
  const [answerSubmitted, setAnswerSubmitted] = useState(false);

  // Store correct answer/explanation to show after submit
  const [correctAnswer, setCorrectAnswer] = useState('');

  // Answer tracking
  const [questionsAndAnswers, setQuestionsAndAnswers] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [skippedCount, setSkippedCount] = useState(0);

  // Track which questions to display (one by one as they progress)
  const [displayedQuestions, setDisplayedQuestions] = useState<VideoQuestion[]>([]);

  // Ref for auto-scrolling questions list
  const questionsScrollViewRef = useRef<ScrollView>(null);

  // Confirmation modal states
  const [modalVisible, setModalVisible] = useState(false);
  const [modalStep, setModalStep] = useState<'info' | 'confirm'>('info');
  const [modalType, setModalType] = useState<'skip' | 'next' | 'submit' | null>(null);

  // Interview data for final submission
  const authUser = useAppSelector(state => state.auth.user);
  const authToken = useAppSelector(state => state.auth.token);
  const authTokenRef = useRef(authToken);
  const authUserRef = useRef(authUser);
  useEffect(() => { authTokenRef.current = authToken; }, [authToken]);
  useEffect(() => { authUserRef.current = authUser; }, [authUser]);
  const userData = {
    user_id: authUser?.id ?? 0,
    user_name: authUser?.name ?? 'User',
    user_role: authUser?.role ?? '2',
  };

  // NEW: Current question from video questions API
  const currentQuestion = videoQuestions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === videoQuestions.length - 1;
  const maxQuestionsToRender = 15 + skippedCount;

  // Maximum number of questions that can be skipped
  const MAX_SKIP_COUNT = 5;

  // ==================== BACK NAVIGATION HANDLER ====================
  // Handle hardware back button and show confirmation dialog
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        showExitConfirmation();
        return true; // Prevent default back behavior
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [])
  );

  // Automatically update video when question index changes OR when a video becomes ready via polling
  useEffect(() => {
    if (videoQuestions.length > 0 && currentQuestionIndex < videoQuestions.length) {
      const q = videoQuestions[currentQuestionIndex];

      if (q && q.video && q.status === 'ready') {
        const secureUrl = ensureSecureVideoUrl(q.video);
        if (secureUrl && videoUrl !== secureUrl) {
          setVideoUrl(secureUrl);
          setLoadingVideo(true);
          setVideoEnded(false);
          setTimer(120);

          // Fallback: If video doesn't load within 15 seconds, stop the loader anyway
          setTimeout(() => {
            if (isMounted.current) {
              setLoadingVideo(prev => {
                if (prev) {
                  return false;
                }
                return prev;
              });
            }
          }, 15000);
        }
      } else {
        // Video not ready yet or no video URL
        if (videoUrl !== null) {
          setVideoUrl(null);
          setLoadingVideo(false); // Reset loading state when clearing URL
          setVideoEnded(false);
          setTimer(120);
        }
      }
    }
  }, [currentQuestionIndex, videoQuestions]);

  // Show exit confirmation dialog
  const showExitConfirmation = () => {
    Alert.alert(
      'Exit Interview',
      'Are you sure you want to exit? Your progress will be lost.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'OK',
          style: 'destructive',
          onPress: () => {
            // Stop any ongoing recording/speech recognition
            if (isRecording) {
              setIsRecording(false);
              setIsSpeaking(false);
            }
            navigation.goBack();
          },
        },
      ],
      { cancelable: true }
    );
  };

  // ==================== VOICE TO TEXT SETUP ====================
  // Using @appcitor/react-native-voice-to-text library (NEW)
  // Mic stays on continuously for 2 minutes until stopped by user or timer

  // Helper function to cleanly stop speech recognition
  const stopSpeechRecognition = async () => {

    if (!isSpeechRecognitionActiveRef.current) {
      return;
    }

    try {
      await VoiceToText.stopListening();
      isSpeechRecognitionActiveRef.current = false;
    } catch (error) {
      isSpeechRecognitionActiveRef.current = false;
    }

    // Always reset speaking state when stopping
    setIsSpeaking(false);

    if (speakingCheckInterval.current) {
      clearInterval(speakingCheckInterval.current);
      speakingCheckInterval.current = null;
    }
  };

  // Helper function to reset speech recognition between questions
  // NOTE: Don't destroy() - just stop and allow restart. destroy() breaks the recognizer.
  const resetSpeechRecognition = async () => {

    // Stop if active
    await stopSpeechRecognition();

    // Give it time to clean up the current session
    await new Promise<void>(resolve => setTimeout(() => resolve(), 300));

    // Reset transcript states
    setRecordedAnswer('');
    setPartialResults('');
    setSpeechError('');

    // Verify recognition is still available (don't destroy, just check)
    try {
      const available = await VoiceToText.isRecognitionAvailable();
      setIsVoiceAvailable(available || false);
      isVoiceAvailableRef.current = available || false;

      // Re-set the language to ensure it's configured
      if (available) {
        try {
          await VoiceToText.setRecognitionLanguage('en-US');
        } catch (langError) {
        }
      }
    } catch (error) {
      setIsVoiceAvailable(false);
      isVoiceAvailableRef.current = false;
    }
  };

  // Setup speech recognition on mount
  useEffect(() => {

    const setupSpeechRecognition = async () => {
      try {
        const available = await VoiceToText.isRecognitionAvailable();
        setIsVoiceAvailable(available || false);
        isVoiceAvailableRef.current = available || false;

        if (!available) {
        }

        // Set recognition language to English
        try {
          await VoiceToText.setRecognitionLanguage('en-US');
        } catch (langError) {
        }
      } catch (error) {
        setIsVoiceAvailable(false);
        isVoiceAvailableRef.current = false;
      }
    };

    // NEW LIBRARY: Setup event listeners using VoiceToTextEvents enum
    const startSubscription = VoiceToText.addEventListener(VoiceToTextEvents.START, () => {
      isSpeechRecognitionActiveRef.current = true;
    });

    const beginSubscription = VoiceToText.addEventListener(VoiceToTextEvents.BEGIN, () => {
      setIsSpeaking(true);
    });

    const endSubscription = VoiceToText.addEventListener(VoiceToTextEvents.END, () => {
      setIsSpeaking(false);

      // Auto-restart speech recognition if still recording (continuous listening)
      if (isRecordingRef.current && isVoiceAvailableRef.current) {
        setTimeout(async () => {
          if (isRecordingRef.current) {
            try {
              await VoiceToText.startListening();
              isSpeechRecognitionActiveRef.current = true;
            } catch (error) {
            }
          }
        }, 300);
      }
    });

    const resultsSubscription = VoiceToText.addEventListener(VoiceToTextEvents.RESULTS, (event: any) => {

      if (event && event.value) {
        const recognizedText = event.value;

        setRecordedAnswer(prev => {
          const newAnswer = prev ? `${prev} ${recognizedText}` : recognizedText;
          return newAnswer;
        });
        setPartialResults('');
      }
    });

    const partialSubscription = VoiceToText.addEventListener(VoiceToTextEvents.PARTIAL_RESULTS, (event: any) => {
      if (event && event.value) {
        setPartialResults(event.value);
        setIsSpeaking(true);
      }
    });

    const errorSubscription = VoiceToText.addEventListener(VoiceToTextEvents.ERROR, (event: any) => {

      const errorCode = event?.code;

      // Error code 11 = RECOGNIZER_BUSY (trying to start when already running)
      if (errorCode === 11) {
        return;
      }

      // Error codes 5, 6, 7 are normal during long recordings
      // 5 = ERROR_CLIENT, 6 = ERROR_SPEECH_TIMEOUT, 7 = ERROR_NO_MATCH
      if (errorCode && [5, 6, 7].includes(errorCode)) {

        // Auto-restart if still in recording mode
        if (isRecordingRef.current && isVoiceAvailableRef.current) {
          setTimeout(async () => {
            if (isRecordingRef.current) {
              try {
                await VoiceToText.startListening();
                isSpeechRecognitionActiveRef.current = true;
              } catch (restartError) {
              }
            }
          }, 500);
        }
        return;
      }

      // Critical errors - stop recording
      setSpeechError(event?.message || 'Speech recognition error');
      setIsRecording(false);
      setIsVoiceAvailable(false);
      isSpeechRecognitionActiveRef.current = false;
    });

    const volumeSubscription = VoiceToText.addEventListener(VoiceToTextEvents.VOLUME_CHANGED, (event: any) => {
      // Update speaking state based on volume
      if (event && event.value > 3) {
        setIsSpeaking(true);
      }
    });

    setupSpeechRecognition();

    // Cleanup on unmount
    return () => {
      startSubscription?.remove?.();
      beginSubscription?.remove?.();
      endSubscription?.remove?.();
      resultsSubscription?.remove?.();
      partialSubscription?.remove?.();
      errorSubscription?.remove?.();
      volumeSubscription?.remove?.();
      VoiceToText.destroy();
    };
  }, []);

  // Sync refs with state for use in event handlers
  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  useEffect(() => {
    isVoiceAvailableRef.current = isVoiceAvailable;
  }, [isVoiceAvailable]);

  // ==================== END VOICE TO TEXT SETUP ====================

  // NEW: Fetch video questions from API on mount
  useEffect(() => {
    const fetchVideoQuestions = async () => {
      try {
        setLoadingQuestions(true);

        // Get technology and level from selectedFields if available
        // selectedFields.technology is an array of strings, level is a string
        const tech = Array.isArray(selectedFields?.technology)
          ? selectedFields.technology[0]
          : (selectedFields?.technology || 'PHP Laravel');
        const level = typeof selectedFields?.level === 'string'
          ? selectedFields.level
          : (selectedFields?.level?.name || 'Medium');

        const response = await apiService.autoGenerateInterview(tech, level);

        if (response.status === 200 && response.questions && response.questions.length > 0) {

          // Map the new API format to the interface used in the screen
          const mappedQuestions: VideoQuestion[] = response.questions.map((q: any) => ({
            id: q.id,
            question: q.question,
            video: q.video_url,
            ideal_answer: q.ideal_answer,
            status: q.status
          }));

          setVideoQuestions(mappedQuestions);
          setDisplayedQuestions([mappedQuestions[0]]);

          // Set first video URL
          const firstVideoUrl = ensureSecureVideoUrl(mappedQuestions[0].video);
          if (firstVideoUrl) {
            setVideoUrl(firstVideoUrl);
          }
        } else {
          Alert.alert('Error', 'Failed to generate AI interview questions. Please try again.');
        }
      } catch (error) {
        Alert.alert('Error', 'Failed to generate AI interview questions. Please try again.');
      } finally {
        setLoadingQuestions(false);
      }
    };

    fetchVideoQuestions();

    // Cleanup function
    return () => {
      if (speakingCheckInterval.current) {
        clearInterval(speakingCheckInterval.current);
      }
    };
  }, []);

  // COMMENTED OUT: Previous flow fetching video for questions from route params
  // useEffect(() => {
  //   // Fetch video for the first question on mount
  //   if (currentQuestion) {
  //     console.log('🎬 Component mounted, fetching first question');
  //     // Initialize with first question only
  //     setDisplayedQuestions([currentQuestion]);
  //     fetchVideoForQuestion(currentQuestionIndex);
  //   }
  //   
  //   // Cleanup function
  //   return () => {
  //     if (speakingCheckInterval.current) {
  //       clearInterval(speakingCheckInterval.current);
  //     }
  //   };
  // }, []);

  // 5-second countdown effect (starts after video ends)
  useEffect(() => {

    if (countdownActive && countdown > 0) {
      const countdownInterval = setInterval(() => {
        setCountdown((prev) => {
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(countdownInterval);
    } else if (countdownActive && countdown === 0) {
      setCountdownActive(false);
      setShowMicCountdown(false);
      startMicrophoneRecording();
    }
  }, [countdownActive, countdown]);

  const startMicrophoneRecording = async () => {

    setIsSubmitDisabled(false);
    setIsNextDisabled(false); // Keep Next always enabled
    setIsSkipDisabled(false);

    const hasPermission = await requestMicPermission();

    if (!hasPermission) {
      Alert.alert('Permission Denied', 'Please enable microphone permission to record your answer.');
      return;
    }

    // Set recording state first
    setIsRecording(true);
    setRecordedAnswer('');
    setPartialResults('');
    setSpeechError('');
    recordingStartTime.current = Date.now();

    // Check if speech recognition is available
    if (!isVoiceAvailable) {
      return;
    }

    // Don't start if already active
    if (isSpeechRecognitionActiveRef.current) {
      return;
    }

    // Small delay to ensure previous session is fully cleaned up
    await new Promise<void>(resolve => setTimeout(() => resolve(), 300));

    try {
      // Start speech recognition - continuous listening
      await VoiceToText.startListening();
      isSpeechRecognitionActiveRef.current = true;
    } catch (error: any) {

      // If error is "not available", disable voice
      if (error.message && error.message.includes('not available')) {
        setIsVoiceAvailable(false);
        isVoiceAvailableRef.current = false;
      }

      isSpeechRecognitionActiveRef.current = false;
      // Keep recording state, just won't transcribe
    }
  };

  // COMMENTED OUT: Previous flow using fetchVideoForQuestion
  // useEffect(() => {
  //   // Fetch video when question changes
  //   if (currentQuestionIndex > 0 && currentQuestion) {
  //     fetchVideoForQuestion(currentQuestionIndex);
  //   }
  // }, [currentQuestionIndex]);

  // REMOVED redundant useEffect that was calling setVideoForQuestion manually
  // The centralized useEffect near the top handles all video URL updates based on index and questions list

  // Safety net: Ensure displayedQuestions always includes current question
  useEffect(() => {
    if (videoQuestions.length > 0 && currentQuestionIndex < videoQuestions.length) {
      setDisplayedQuestions(prev => {
        // If current question is not in displayed list, add it
        if (prev.length <= currentQuestionIndex) {
          const questionsToAdd = [];
          for (let i = prev.length; i <= currentQuestionIndex; i++) {
            if (videoQuestions[i]) {
              questionsToAdd.push(videoQuestions[i]);
            }
          }
          if (questionsToAdd.length > 0) {
            return [...prev, ...questionsToAdd];
          }
        }
        return prev;
      });
    }
  }, [currentQuestionIndex, videoQuestions]);

  // Monitor displayedQuestions changes and auto-scroll to last question
  useEffect(() => {
    displayedQuestions.forEach((q, i) => {
    });

    // Auto-scroll to last question after a short delay
    if (displayedQuestions.length > 0 && questionsScrollViewRef.current) {
      setTimeout(() => {
        questionsScrollViewRef.current?.scrollToEnd({ animated: true });
      }, 300);
    }
  }, [displayedQuestions, currentQuestionIndex]);

  // NEW: Background polling for ALL pending videos
  useEffect(() => {
    let pollInterval: any = null;

    const pollAllPendingVideos = async () => {
      // Use the REF to get the most current state (avoiding closure issues)
      const currentQs = videoQuestionsRef.current;
      const pendingQuestions = currentQs.filter(q => q.status !== 'ready' && q.id);
      
      if (pendingQuestions.length === 0) {
        if (currentQs.length > 0) {
        }
        if (pollInterval) {
          clearInterval(pollInterval);
          pollInterval = null;
        }
        return;
      }
      
      // Poll each pending question sequentially
      for (const q of pendingQuestions) {
        try {
          // Double check status from REF before polling
          const latestStatus = videoQuestionsRef.current.find(item => item.id === q.id);
          if (!latestStatus || latestStatus.status === 'ready') continue;

          const response = await apiService.checkVideoStatus(q.id!);
          if (response.ready && response.video_url) {
            if (isMounted.current) {
              setVideoQuestions(prev => {
                const existing = prev.find(item => item.id === q.id);
                if (existing && existing.status === 'ready') return prev;
                
                return prev.map(item => 
                  item.id === q.id ? { ...item, video: response.video_url!, status: 'ready' } : item
                );
              });
            }
          }
        } catch (error: any) {
          // If it's a network error, log it silently to avoid UI clutter
        }
      }
    };

    if (videoQuestions.length > 0 && !loadingQuestions) {
      // Increased interval to 8 seconds to prevent server rate-limiting
      pollInterval = setInterval(pollAllPendingVideos, 8000);
      pollAllPendingVideos(); 
    }

    return () => {
      if (pollInterval) {
        clearInterval(pollInterval);
        pollInterval = null;
      }
    };
  }, [videoQuestions.length, loadingQuestions]); // Don't depend on videoQuestions itself to avoid re-triggering poll on every update

  // NEW: Proactive predictive loading - trigger generation SEQUENTIALLY
  useEffect(() => {
    const triggerFutureQuestions = async () => {
      // 1. Trigger CURRENT question if pending (i + 0)
      const currentQ = videoQuestionsRef.current[currentQuestionIndex];
      if (currentQ && currentQ.id !== undefined && currentQ.status === 'pending') {
        try {
          await apiService.triggerNextVideo(currentQ.id);
        } catch (e: any) {
        }
      }

      // 2. Trigger next question (i + 1)
      const nextIdx1 = currentQuestionIndex + 1;
      if (nextIdx1 < videoQuestions.length) {
        const nextQ1 = videoQuestionsRef.current[nextIdx1];
        if (nextQ1 && nextQ1.id !== undefined && nextQ1.status === 'pending') {
          try {
            await apiService.triggerNextVideo(nextQ1.id);
          } catch (e: any) {
          }
        }
      }

      // 3. Also trigger the one after that (i + 2)
      const nextIdx2 = currentQuestionIndex + 2;
      if (nextIdx2 < videoQuestions.length) {
        const nextQ2 = videoQuestionsRef.current[nextIdx2];
        if (nextQ2 && nextQ2.id !== undefined && nextQ2.status === 'pending') {
          try {
            await apiService.triggerNextVideo(nextQ2.id);
          } catch (e: any) {
          }
        }
      }
    };

    if (videoQuestions.length > 0 && !loadingQuestions) {
      triggerFutureQuestions();
    }
  }, [currentQuestionIndex, videoQuestions.length, loadingQuestions]);

  useEffect(() => {
    // Timer countdown - only runs when microphone is recording
    let timerInterval: any = null;

    if (isRecording) {
      timerInterval = setInterval(() => {
        setTimer((prevTime) => {
          if (!isMounted.current) return prevTime;
          if (prevTime <= 1) {
            return 0;
          }
          return prevTime - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerInterval) {
        clearInterval(timerInterval);
      }
    };
  }, [isRecording]);

  useEffect(() => {
    // Total time counter - always running
    const totalTimerInterval = setInterval(() => {
      if (isMounted.current) {
        setTotalTime((prevTime) => prevTime + 1);
      }
    }, 1000);

    return () => {
      clearInterval(totalTimerInterval);
    };
  }, []);

  // Auto-skip when timer reaches 0
  useEffect(() => {
    if (timer === 0 && isRecording) {
      // Call handleSkipClick after a brief delay to ensure state updates
      setTimeout(() => {
        handleSkipClick();
      }, 500);
    }
  }, [timer, isRecording]);

  // Audio wave animation effect - now shows constantly when recording (WhatsApp-like)
  useEffect(() => {
    if (isRecording) {
      startWaveAnimation();
      startPulseAnimation();
    } else {
      stopWaveAnimation();
      stopPulseAnimation();
    }
  }, [isRecording]);

  // Pulse animation functions (from VoiceInput reference)
  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.15,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const stopPulseAnimation = () => {
    pulseAnim.stopAnimation();
    pulseAnim.setValue(1);
  };

  const startWaveAnimation = () => {
    const animations = waveAnimations.map((anim, index) => {
      return Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: 1,
            duration: 300 + index * 100,
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0.3,
            duration: 300 + index * 100,
            useNativeDriver: true,
          }),
        ])
      );
    });
    Animated.parallel(animations).start();
  };

  const stopWaveAnimation = () => {
    waveAnimations.forEach(anim => {
      anim.stopAnimation();
      anim.setValue(0.3);
    });
  };

  const requestMicPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
          {
            title: 'Microphone Permission',
            message: 'InterviewAxis needs access to your microphone to record your answer',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        return false;
      }
    }

    if (Platform.OS === 'ios') {
      const permission = await Camera.getMicrophonePermissionStatus();
      if (permission === 'granted') return true;

      if (permission === 'denied') {
        Alert.alert(
          'Microphone Permission',
          'Microphone access is required for the interview. Please enable it in Settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => Linking.openSettings() }
          ]
        );
        return false;
      }

      const newPermission = await Camera.requestMicrophonePermission();
      return newPermission === 'granted';
    }
    return true;
  };

  const toggleMicrophone = async () => {

    if (isRecording) {
      // ==================== STOP RECORDING ====================

      await stopSpeechRecognition();

      setIsRecording(false);
      setIsSpeaking(false);
      setPartialResults('');

      // Calculate recording duration
      const duration = Date.now() - recordingStartTime.current;
      const durationSeconds = Math.floor(duration / 1000);

      // Don't set any default text - keep recordedAnswer as is (empty if user didn't speak)
    } else {
      // ==================== START RECORDING ====================

      const hasPermission = await requestMicPermission();

      if (!hasPermission) {
        Alert.alert('Permission Denied', 'Please enable microphone permission to record your answer.');
        return;
      }

      setIsRecording(true);
      setRecordedAnswer('');
      setPartialResults('');
      setSpeechError('');
      recordingStartTime.current = Date.now();

      if (isVoiceAvailable) {
        // Don't start if already active
        if (isSpeechRecognitionActiveRef.current) {
          return;
        }

        try {
          // Start speech recognition - continuous listening until stopped
          await VoiceToText.startListening();
          isSpeechRecognitionActiveRef.current = true;
        } catch (error: any) {

          // If error is "not available", disable voice
          if (error.message && error.message.includes('not available')) {
            setIsVoiceAvailable(false);
            isVoiceAvailableRef.current = false;
          }

          isSpeechRecognitionActiveRef.current = false;
          // Keep recording state, just won't transcribe
        }
      } else {
      }
    }
  };

  const toggleCamera = async () => {
    if (isCameraOn) {
      setIsCameraOn(false);
    } else {
      if (!hasCameraPermission) {
        const granted = await requestCameraPermission();
        if (!granted) {
          if (Platform.OS === 'ios') {
            const status = await Camera.getCameraPermissionStatus();
            if (status === 'denied') {
              Alert.alert(
                'Camera Permission',
                'Camera access is required for video preview. Please enable it in Settings.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Open Settings', onPress: () => Linking.openSettings() }
                ]
              );
              return;
            }
          }
          Alert.alert('Permission Denied', 'Please enable camera permission to use camera preview.');
          return;
        }
      }
      setIsCameraOn(true);
    }
  };

  // COMMENTED OUT: Previous flow using webhook to fetch video for each question
  // const fetchVideoForQuestion = async (questionIndex?: number) => {
  //   const index = questionIndex !== undefined ? questionIndex : currentQuestionIndex;
  //   const questionToFetch = questions[index];
  //   
  //   if (!questionToFetch) {
  //     console.error('❌ No question available at index:', index);
  //     return;
  //   }
  //
  //   try {
  //     setLoadingVideo(true);
  //     setVideoEnded(false);
  //     setVideoUrl(null);
  //     setCountdownActive(false);
  //     setShowMicCountdown(false);
  //     
  //     console.log('🔄 Fetching video for question:', {
  //       index: index + 1,
  //       total: questions.length,
  //       question: questionToFetch.question,
  //     });
  //
  //     const response = await apiService.sendWebhook(
  //       // questionToFetch.question
  //       "How do you handle exceptions in PHP, and what are the benefits of using try-catch blocks?" //static for now
  //     );
  //
  //     console.log('✅ Video response received:', response);
  //     
  //     if (response.video) {
  //       const secureVideoUrl = ensureSecureVideoUrl(response.video);
  //       if (secureVideoUrl) {
  //         console.log('🎥 Setting video URL:', secureVideoUrl);
  //         setVideoUrl(secureVideoUrl);
  //       } else {
  //         console.error('❌ Received invalid video URL from webhook');
  //       }
  //       setTimer(120); // Reset timer for new question
  //     } else {
  //       console.error('❌ No video URL in response');
  //     }
  //   } catch (error) {
  //     console.error('❌ Error fetching video:', error);
  //   } finally {
  //     setLoadingVideo(false);
  //   }
  // };

  // NEW: Set video URL for next question from pre-fetched videoQuestions
  const setVideoForQuestion = (questionIndex: number) => {
    const questionData = videoQuestions[questionIndex];

    // Reset video states for the new question
    setVideoEnded(false);
    setTimer(120);
    setVideoUrl(null); // Crucial: Reset URL so previous video doesn't stay

    if (questionData && questionData.video) {
      const secureVideoUrl = ensureSecureVideoUrl(questionData.video);
      if (secureVideoUrl) {
        setLoadingVideo(true);
        setVideoUrl(secureVideoUrl);
      }
    } else {
      // If it's not ready, the polling logic will pick it up and call setVideoUrl later
    }
  };

  // Convert Q&A data to API format
  const convertData = (data: any[]) => {
    let individual_scores: { QA: Record<string, number> } = {
      QA: {},
    };
    let questions_skipped = 0;
    let time_taken_per_question: Record<string, string | number> = {};
    let aggregate_score = 0;

    data.forEach((item, index) => {
      const questionKey = `Question ${index + 1}`;
      individual_scores.QA[questionKey] = item.similarityScore || 0;
      time_taken_per_question[questionKey] = item.timeTaken || 0;

      if (!item.answered) {
        questions_skipped++;
      }

      aggregate_score += item.similarityScore || 0;
    });

    // Calculate average if there are answered questions
    const answeredCount = data.length - questions_skipped;
    if (answeredCount > 0) {
      aggregate_score = Math.round(aggregate_score / answeredCount);
    }

    return {
      individual_scores,
      questions_skipped,
      time_taken_per_question,
      aggregate_score,
    };
  };

  const executeNext = async () => {
    console.log('➡️ Next button clicked', {
      currentIndex: currentQuestionIndex,
      isLastQuestion,
      totalQuestions: videoQuestions.length,
      answerSubmitted,
    });

    // Stop recording if active and completely reset speech recognition
    if (isRecording) {
      setIsRecording(false);
      setIsSpeaking(false);
      await resetSpeechRecognition(); // Use complete reset instead of just stop
    } else {
      // Even if not recording, reset for next question
      await resetSpeechRecognition();
    }

    // If answer was not submitted, mark this question as unanswered with cross icon
    if (!answerSubmitted) {
      const formattedTimetaken = formatTime(120 - timer);
      const newQaItem = {
        realquestion: currentQuestion?.question || '',
        question: `Question ${currentQuestionIndex + 1}`,
        userAnswer: '',
        similarityScore: 0,
        answered: false,
        skipped: false,
        unanswered: true, // Show cross symbol
        timeTaken: formattedTimetaken,
        totaltime: formatTime(totalTime),
      };

      const updatedQaList = [...questionsAndAnswers, newQaItem];
      setQuestionsAndAnswers(updatedQaList);

      // Check if this was the last question
      if (isLastQuestion || updatedQaList.length >= maxQuestionsToRender) {
        await postInterviewData(updatedQaList);
        return;
      }
    }

    // Reset for next question
    setRecordedAnswer('');
    setAnswerSubmitted(false);
    setCorrectAnswer('');
    setIsSubmitDisabled(true);
    setIsNextDisabled(false); // Keep Next always enabled
    setIsSkipDisabled(false);

    if (isLastQuestion) {
      // Navigate to final results screen
      navigation.navigate('InterviewReportsList');
    } else {
      // Move to next question without any API call
      const nextIndex = currentQuestionIndex + 1;

      // Append next question to displayed questions BEFORE updating index
      if (videoQuestions[nextIndex]) {

        // Always add the next question to the display list
        setDisplayedQuestions(prev => {
          const newList = [...prev, videoQuestions[nextIndex]];
          return newList;
        });
      }

      setCurrentQuestionIndex(nextIndex);
      setVideoEnded(false);
      setTimer(120);
    }
  };

  const executeSkip = async () => {
    console.log('⏭️ Skip button clicked', {
      currentIndex: currentQuestionIndex,
      isLastQuestion,
      skippedCount,
    });

    // Stop recording if active
    if (isRecording) {
      setIsRecording(false);
      setIsSpeaking(false);
      await resetSpeechRecognition(); // Use complete reset instead of just stop
    } else {
      // Even if not recording, reset for next question
      await resetSpeechRecognition();
    }

    // Add skipped question to tracking
    const formattedTimetaken = formatTime(120 - timer);
    const newQaItem = {
      realquestion: currentQuestion?.question || '',
      question: `Question ${currentQuestionIndex + 1}`,
      userAnswer: '',
      similarityScore: 0,
      answered: false,
      skipped: true,
      timeTaken: formattedTimetaken,
      totaltime: formatTime(totalTime),
    };

    const updatedQaList = [...questionsAndAnswers, newQaItem];
    setQuestionsAndAnswers(updatedQaList);
    setSkippedCount(prev => prev + 1);
    setRecordedAnswer('');
    setAnswerSubmitted(false);
    setCorrectAnswer('');

    if (isLastQuestion || updatedQaList.length >= maxQuestionsToRender) {
      postInterviewData(updatedQaList);
    } else {
      const nextIndex = currentQuestionIndex + 1;

      // Append next question to displayed questions BEFORE updating index
      if (videoQuestions[nextIndex]) {
        setDisplayedQuestions(prev => {
          // Check if question already exists to avoid duplicates
          if (prev.length <= nextIndex) {
            return [...prev, videoQuestions[nextIndex]];
          }
          return prev;
        });
      }

      setCurrentQuestionIndex(nextIndex);
      setVideoEnded(false);
      setTimer(120);
      setIsSubmitDisabled(true);
      setIsNextDisabled(false); // Keep Next always enabled
      setIsSkipDisabled(false);
    }
  };

  const executeSubmit = async () => {
    console.log('📝 Submit button clicked', {
      currentIndex: currentQuestionIndex,
      hasRecordedAnswer: !!recordedAnswer,
      isRecording,
    });

    if (isSubmitting) {
      return;
    }

    // Stop recording if active and completely reset speech recognition
    if (isRecording) {
      setIsRecording(false);
      setIsSpeaking(false);
      await resetSpeechRecognition(); // Use complete reset
    } else {
      // Even if not recording, reset for next question
      await resetSpeechRecognition();
    }

    const formattedTimetaken = formatTime(120 - timer);

    // If no answer recorded, mark as unanswered and move to next question
    if (!recordedAnswer || recordedAnswer.trim() === '') {

      // Add unanswered question to tracking with cross symbol indicator
      const newQaItem = {
        realquestion: currentQuestion?.question || '',
        question: `Question ${currentQuestionIndex + 1}`,
        userAnswer: '',
        similarityScore: 0,
        answered: false,
        skipped: false, // Not skipped, just unanswered
        unanswered: true, // New flag to show cross symbol
        timeTaken: formattedTimetaken,
        totaltime: formatTime(totalTime),
      };

      const updatedQaList = [...questionsAndAnswers, newQaItem];
      setQuestionsAndAnswers(updatedQaList);

      // Reset for next question
      setRecordedAnswer('');
      setAnswerSubmitted(false);
      setCorrectAnswer('');

      if (isLastQuestion || updatedQaList.length >= maxQuestionsToRender) {
        await postInterviewData(updatedQaList);
      } else {
        const nextIndex = currentQuestionIndex + 1;

        // Append next question to displayed questions BEFORE updating index
        if (videoQuestions[nextIndex]) {
          setDisplayedQuestions(prev => {
            // Check if question already exists to avoid duplicates
            if (prev.length <= nextIndex) {
              return [...prev, videoQuestions[nextIndex]];
            }
            return prev;
          });
        }

        setCurrentQuestionIndex(nextIndex);
        setVideoEnded(false);
        setTimer(120);
        setIsSubmitDisabled(true);
        setIsNextDisabled(false); // Keep Next always enabled
        setIsSkipDisabled(false);
      }
      return;
    }

    setIsSubmitting(true);
    setIsSubmitDisabled(true);

    try {
      const answerText = recordedAnswer;

      console.log('� Calling API to submit answer:', {
        question: currentQuestion?.question,
        user_answer: answerText,
        questionIndex: currentQuestionIndex + 1,
      });

      // Call the answer submission API with user_answer and question
      const response = await apiService.submitAnswer({
        user_answer: answerText,
        question: currentQuestion?.question || '',
      });

      console.log('✅ API Response received:', {
        similarity_score: response.similarity_score,
        explanation: response.explanation,
        hasExplanation: !!response.explanation,
      });

      // Store correct answer to display
      setCorrectAnswer(response.explanation || '');

      // Update Q&A tracking
      const newQaItem = {
        realquestion: currentQuestion?.question || '',
        question: `Question ${currentQuestionIndex + 1}`,
        userAnswer: answerText,
        similarityScore: response.similarity_score,
        correct_answer: response.explanation,
        answered: true,
        skipped: false,
        timeTaken: formattedTimetaken,
        totaltime: formatTime(totalTime),
      };

      const updatedQaList = [...questionsAndAnswers, newQaItem];
      setQuestionsAndAnswers(updatedQaList);
      setAnswerSubmitted(true);

      // Enable Next button after successful submit
      setIsNextDisabled(false);
      setIsSkipDisabled(true); // Disable skip after submitting

      // If last question, also submit final interview data
      if (isLastQuestion || updatedQaList.length >= maxQuestionsToRender) {
        await postInterviewData(updatedQaList);
      }

      Alert.alert('Success', 'Answer submitted successfully! Click Next to continue.');
    } catch (error) {
      Alert.alert('Error', 'Failed to submit answer. Please try again.');
      setIsSubmitDisabled(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const postInterviewData = async (qaList: any[]) => {
    try {
      const body = convertData(qaList);

      const latestToken = authTokenRef.current;
      const latestUser = authUserRef.current;

      let interviewData = {
        ...body,
        allquestions: qaList,
        technologies_selected: (selectedFields.technologyIds || [6]).map((id: any) => Number(id)),
        total_time_taken: totalTime,
        level_selected: String(selectedFields.level || '2'),
        interview_type: String(selectedFields.interviewType || '1'),
        industry: String(selectedFields.industryId || '7'),
        user_id: latestUser?.id ?? userData.user_id,
        user_name: latestUser?.name ?? userData.user_name,
        user_role: userData.user_role,
        experience: selectedFields.experience || 'year and month',
      };

      const response = await apiService.postInterviewData(interviewData, latestToken || '');

      // Get the interview_id from the response
      const interviewId = response?.data?.interview_id;

      Alert.alert(
        'Interview Completed!',
        'Thank you for attending the interview. Your report is being generated.',
        [
          {
            text: 'View Results',
            onPress: () => {
              if (interviewId) {
                navigation.navigate('InterviewReportDetail', { interviewId, fromInterview: true });
              } else {
                navigation.navigate('InterviewReportsList');
              }
            },
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('Error', 'Failed to submit interview data. Navigating to results anyway.');
      navigation.navigate('InterviewReportsList');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Audio wave visualization component
  const AudioWaveVisualization = () => (
    <View style={styles.waveContainer}>
      {waveAnimations.map((anim, index) => (
        <Animated.View
          key={index}
          style={[
            styles.waveBar,
            {
              transform: [
                {
                  scaleY: anim,
                },
              ],
            },
          ]}
        />
      ))}
    </View>
  );

  // Modal helper functions
  const getModalInfoText = () => {
    switch (modalType) {
      case 'skip':
        return 'This button skips the question. Your answer will not be processed.';
      case 'next':
        return 'This button moves to the next question.';
      case 'submit':
        return 'This button submits your answer for review.';
      default:
        return '';
    }
  };

  const showConfirmationModal = (type: 'skip' | 'next' | 'submit') => {
    setModalType(type);
    setModalStep('info');
    setModalVisible(true);
  };

  const handleModalGotIt = () => {
    setModalStep('confirm');
  };

  const handleModalConfirmYes = () => {
    setModalVisible(false);
    setModalStep('info');

    // Execute the actual action
    switch (modalType) {
      case 'skip':
        executeSkip();
        break;
      case 'next':
        executeNext();
        break;
      case 'submit':
        executeSubmit();
        break;
    }
    setModalType(null);
  };

  const handleModalConfirmNo = () => {
    setModalVisible(false);
    setModalStep('info');
    setModalType(null);
  };

  // Button click handlers (show modal first)
  const handleSkipClick = () => {
    if (isSkipDisabled) return;

    // Check if skip limit reached
    if (skippedCount >= MAX_SKIP_COUNT) {
      Alert.alert(
        'Skip Limit Reached',
        `You can only skip up to ${MAX_SKIP_COUNT} questions in an interview. Please answer this question or submit your answer.`,
        [{ text: 'OK', style: 'default' }],
        { cancelable: true }
      );
      return;
    }

    showConfirmationModal('skip');
  };

  const handleNextClick = () => {
    showConfirmationModal('next');
  };

  const handleSubmitClick = () => {
    if (isSubmitDisabled) return;
    showConfirmationModal('submit');
  };

  // Show loading screen while fetching video questions from API
  if (loadingQuestions) {
    return (
      <View style={[styles.container, styles.loaderContainer]}>
        <ActivityIndicator size="large" color="#00BCD4" />
        <Text style={styles.loaderText}>Loading interview questions...</Text>
        <Text style={styles.loaderSubtext}>Please wait while we prepare your interview</Text>
      </View>
    );
  }

  // Show error if no questions loaded
  if (!loadingQuestions && videoQuestions.length === 0) {
    return (
      <View style={[styles.container, styles.loaderContainer]}>
        <Icon name="error-outline" size={60} color="#FF5252" />
        <Text style={styles.loaderText}>Failed to load questions</Text>
        <Text style={styles.loaderSubtext}>Please go back and try again</Text>
        <TouchableOpacity
          style={styles.controlButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.buttonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header with Selected Fields, Camera Preview and Timers */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={styles.leftPanel}>
          <View style={styles.selectedFieldsCard}>
            <Text style={styles.selectedFieldsTitle}>Selected Fields</Text>
            <Text style={styles.fieldText} numberOfLines={1}>1. Domain: {selectedFields.domain || 'Information Technology'}</Text>
            <Text style={styles.fieldText} numberOfLines={1}>
              2. Technology: {Array.isArray(selectedFields.technology)
                ? selectedFields.technology.join(', ')
                : (selectedFields.technology || 'Python')}
            </Text>
            <Text style={styles.fieldText} numberOfLines={1}>3. Level: {selectedFields.level || 'Intermediate'}</Text>
          </View>
        </View>

        {/* Camera Preview - Between Selected Fields and Timer */}
        {isCameraOn && device && (
          <View style={styles.headerCameraContainer}>
            <View style={styles.headerCameraPreview}>
              <Camera
                style={styles.cameraPreview}
                device={device}
                isActive={isCameraOn}
                photo={false}
                video={false}
              />
            </View>
          </View>
        )}

        <View style={styles.rightPanel}>
          <View style={[styles.timerCard, isCameraOn && styles.timerCardCompact]}>
            <Text style={styles.timerLabel}>Timer</Text>
            <Text style={styles.timerValue}>{formatTime(timer)}</Text>
          </View>
          <View style={[styles.timerCard, isCameraOn && styles.timerCardCompact]}>
            <Text style={styles.timerLabel}>Total Time</Text>
            <Text style={styles.timerValue}>{formatTime(totalTime)}</Text>
          </View>
        </View>
      </View>

      {/* <ScrollView 
        style={styles.scrollContent}
        contentContainerStyle={styles.scrollContentContainer}
        showsVerticalScrollIndicator={true}
      > */}
      {/* Video Player Section */}
      <View style={styles.videoSection}>
        {loadingVideo ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color="#00BCD4" />
            <Text style={styles.loaderText}>Buffering player...</Text>
            <Text style={styles.loaderSubtext}>Question ID: {videoQuestions[currentQuestionIndex]?.id || 'N/A'}</Text>
          </View>
        ) : videoUrl ? (
          <Video
            source={{ uri: videoUrl }}
            style={styles.video}
            controls={false}
            paused={false}
            repeat={false}
            resizeMode="cover"
            muted={isVideoMuted}
            volume={1.0}
            playInBackground={false}
            playWhenInactive={false}
            ignoreSilentSwitch="ignore"
            mixWithOthers="duck"
            onEnd={() => {
              setVideoEnded(true);
              setCountdown(3); // Reset countdown to 3 seconds
              setCountdownActive(true);
              setShowMicCountdown(true);
            }}
            onError={(error: any) => {
              const videoError = error?.error;
              console.error('❌ Video playback error:', {
                url: videoUrl,
                error: videoError,
                raw: error
              });
              setLoadingVideo(false);

              let detailedError = "Unknown player error";
              if (videoError) {
                detailedError = `Code: ${videoError.code || 'N/A'}, Extra: ${videoError.extra || 'N/A'}`;
                if (videoError.domain) detailedError += `, Domain: ${videoError.domain}`;
              }

              Alert.alert(
                'Video Error',
                `Failed to play video.\nURL: ${videoUrl}\nError: ${detailedError}`
              );
            }}
            onLoad={(data) => {
              setLoadingVideo(false);
            }}
            onLoadStart={() => {
            }}
          />
        ) : (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color="#FF9800" />
            <Text style={styles.loaderText}>Video is being prepared...</Text>
            <Text style={styles.loaderSubtext}>
              ID: {videoQuestions[currentQuestionIndex]?.id || 'N/A'} | 
              Status: {videoQuestions[currentQuestionIndex]?.status || 'Unknown'}
            </Text>
          </View>
        )}

        {/* 5-second countdown overlay (like web version) */}
        {showMicCountdown && countdownActive && (
          <View style={styles.countdownOverlay}>
            <Text style={styles.countdownText}>Your Mic is starting in</Text>
            <Text style={styles.countdownNumber}>{countdown}</Text>
          </View>
        )}

        {/* Mic Toggle Button on Video */}
        {videoUrl && !loadingVideo && (
          <View style={styles.videoControls}>
            {/* Mic toggle with wave visualization */}
            <View style={styles.micControlContainer}>
              {/* Show waves constantly when recording (WhatsApp-like) */}
              {isRecording && <AudioWaveVisualization />}
              <Animated.View
                style={{
                  transform: [{ scale: isRecording ? pulseAnim : 1 }],
                }}
              >
                <TouchableOpacity
                  style={[styles.controlButton, isRecording && styles.controlButtonActive]}
                  onPress={toggleMicrophone}
                  activeOpacity={0.7}
                >
                  <Icon
                    name={isRecording ? 'mic' : 'mic-off'}
                    size={28}
                    color={isRecording ? '#FFFFFF' : '#111827'}
                  />
                </TouchableOpacity>
              </Animated.View>
            </View>

            {/* Camera toggle */}
            <TouchableOpacity
              style={[styles.controlButton, isCameraOn && styles.controlButtonActive]}
              onPress={toggleCamera}
              activeOpacity={0.7}
            >
              <Icon
                name={isCameraOn ? 'videocam' : 'videocam-off'}
                size={28}
                color={isCameraOn ? '#FFFFFF' : '#111827'}
              />
            </TouchableOpacity>
          </View>
        )}
      </View>
      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={styles.scrollContentContainer}
        showsVerticalScrollIndicator={true}
      >

        {/* Answer Status */}
        {/* Removed - checking logs instead */}

        {/* Show recorded transcription */}
        {/* {recordedAnswer && !isRecording && (
        <View style={styles.recordedAnswerContainer}>
          <Text style={styles.recordedAnswerLabel}>📝 Your Transcribed Answer:</Text>
          <ScrollView style={styles.recordedAnswerScroll} nestedScrollEnabled>
            <Text style={styles.recordedAnswerText}>{recordedAnswer}</Text>
          </ScrollView>
        </View>
      )} */}

        {/* Questions Section - Show questions one by one as they progress */}
        <View style={styles.questionsSection}>
          <Text style={styles.questionsTitle}>Questions</Text>
          <ScrollView
            ref={questionsScrollViewRef}
            style={styles.questionsScrollView}
            contentContainerStyle={styles.questionsScrollViewContent}
            showsVerticalScrollIndicator={true}
            nestedScrollEnabled={true}
          >
            {displayedQuestions.map((q, index) => {
              const qaItem = questionsAndAnswers[index];
              const isCurrentQuestion = index === currentQuestionIndex;
              const isLastDisplayed = index === displayedQuestions.length - 1;

              // Determine icon based on status
              let iconName = 'help-outline'; // not answered
              let iconColor = '#9CA3AF';

              if (qaItem) {
                if (qaItem.skipped) {
                  // Skipped question - show skip icon
                  iconName = 'skip-next';
                  iconColor = '#FFA500';
                } else if (qaItem.unanswered || (!qaItem.answered && index < currentQuestionIndex)) {
                  // Unanswered question (submitted without speaking or moved past without answering)
                  iconName = 'cancel';
                  iconColor = '#EF4444';
                } else if (qaItem.answered && qaItem.similarityScore !== null && qaItem.similarityScore !== undefined) {
                  // Answered question - check similarity score
                  if (qaItem.similarityScore < 6) {
                    // Wrong answer (score < 6)
                    iconName = 'cancel';
                    iconColor = '#EF4444';
                  } else {
                    // Correct answer (score >= 6)
                    iconName = 'check-circle';
                    iconColor = '#10B981';
                  }
                }
              } return (
                <View
                  key={index}
                  style={[
                    styles.questionCard,
                    isCurrentQuestion && styles.currentQuestionCard,
                    isLastDisplayed && styles.lastQuestionCard
                  ]}
                >
                  <View style={styles.questionRow}>
                    <Text style={[
                      styles.questionText,
                      isCurrentQuestion && styles.currentQuestionText
                    ]}>
                      {index + 1}. {q.question}
                    </Text>
                    {qaItem && (
                      <Icon name={iconName} size={24} color={iconColor} style={styles.questionIcon} />
                    )}
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Show correct answer after submission */}
          {/* {correctAnswer && (
          <View style={styles.correctAnswerSection}>
            <Text style={styles.correctAnswerTitle}>Explanation:</Text>
            <Text style={styles.correctAnswerText}>{correctAnswer}</Text>
          </View>
        )} */}
        </View>
      </ScrollView>

      {/* Confirmation Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalVisible}
        onRequestClose={handleModalConfirmNo}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            {modalStep === 'info' ? (
              <>
                <Text style={styles.modalText}>{getModalInfoText()}</Text>
                <TouchableOpacity
                  style={styles.modalButton}
                  onPress={handleModalGotIt}
                >
                  <Text style={styles.modalButtonText}>Got it</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.modalText}>Do you confirm this action?</Text>
                <View style={styles.modalButtonRow}>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.modalButtonYes]}
                    onPress={handleModalConfirmYes}
                  >
                    <Text style={styles.modalButtonText}>Yes</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.modalButtonNo]}
                    onPress={handleModalConfirmNo}
                  >
                    <Text style={styles.modalButtonText}>No</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Action Buttons - All 3 always visible, just enabled/disabled */}
      <View style={[styles.actionsContainer, { paddingBottom: insets.bottom + SPACING.md }]}>
        <TouchableOpacity
          style={[
            styles.skipButton,
            (isSkipDisabled || skippedCount >= MAX_SKIP_COUNT) && styles.disabledButton
          ]}
          onPress={handleSkipClick}
          disabled={isSkipDisabled}
        >
          <Text style={styles.buttonText}>Skip ({skippedCount}/{MAX_SKIP_COUNT})</Text>
        </TouchableOpacity>

        {/* Submit button - always visible */}
        <TouchableOpacity
          style={[
            styles.submitButton,
            isSubmitDisabled && styles.disabledButton
          ]}
          onPress={handleSubmitClick}
          disabled={isSubmitDisabled}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color={COLORS.textWhite} />
          ) : (
            <Text style={styles.buttonText}>Submit</Text>
          )}
        </TouchableOpacity>

        {/* Next button - always visible */}
        <TouchableOpacity
          style={[
            styles.nextButton,
            isNextDisabled && styles.disabledButton
          ]}
          onPress={handleNextClick}
        // disabled={isNextDisabled}
        >
          <Text style={styles.buttonText}>
            {isLastQuestion ? 'Finish' : 'Next'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1F2937',
  },
  scrollContent: {
    flex: 1,
  },
  scrollContentContainer: {
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    padding: SPACING.sm,
    gap: SPACING.sm,
    alignItems: 'flex-start',
  },
  leftPanel: {
    flex: 1.2,
    minWidth: 0,
  },
  rightPanel: {
    flexDirection: 'column',
    gap: 4,
  },
  selectedFieldsCard: {
    backgroundColor: '#374151',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
  },
  selectedFieldsTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textWhite,
    marginBottom: 4,
  },
  fieldText: {
    fontSize: 11,
    color: COLORS.textWhite,
    marginBottom: 2,
  },
  // Header camera preview styles
  headerCameraContainer: {
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  headerCameraPreview: {
    width: 70,
    height: 90,
    borderRadius: BORDER_RADIUS.md,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#10B981',
    backgroundColor: '#000',
  },
  timerCard: {
    backgroundColor: '#374151',
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: 6,
    paddingHorizontal: SPACING.sm,
    minWidth: 75,
    alignItems: 'center',
  },
  timerCardCompact: {
    paddingVertical: 4,
    paddingHorizontal: 6,
    minWidth: 65,
  },
  timerLabel: {
    fontSize: 10,
    color: COLORS.textWhite,
    marginBottom: 2,
  },
  timerValue: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: '#C084FC',
  },
  videoSection: {
    height: 320,
    backgroundColor: '#000',
    position: 'relative',
  },
  video: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    right: 0,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  loaderText: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.textWhite,
    marginTop: SPACING.md,
    fontWeight: '600',
  },
  loaderSubtext: {
    fontSize: FONT_SIZES.sm,
    color: '#9CA3AF',
    marginTop: SPACING.sm,
  },
  videoControls: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    gap: SPACING.md,
  },
  micControlContainer: {
    alignItems: 'center',
  },
  controlButton: {
    backgroundColor: '#FCE7F3',
    borderRadius: 16,
    padding: SPACING.md,
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  controlButtonActive: {
    backgroundColor: '#EF4444',
  },
  micStatusText: {
    color: '#EF4444',
    fontSize: FONT_SIZES.xs,
    marginTop: 6,
    fontWeight: '700',
  },
  // Audio wave visualization
  waveContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
    marginBottom: SPACING.sm,
    gap: 4,
  },
  waveBar: {
    width: 4,
    height: 30,
    backgroundColor: '#EF4444',
    borderRadius: 2,
  },
  cameraPreview: {
    flex: 1,
  },
  // Real-time transcription status
  transcriptionStatus: {
    backgroundColor: '#1E3A5F',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  transcriptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  transcriptionLabel: {
    color: '#60A5FA',
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
  partialResultsText: {
    color: '#FFFFFF',
    fontSize: FONT_SIZES.md,
    fontStyle: 'italic',
  },
  partialResultsPlaceholder: {
    color: '#9CA3AF',
    fontSize: FONT_SIZES.sm,
    fontStyle: 'italic',
  },
  // Recorded answer display
  recordedAnswerContainer: {
    backgroundColor: '#1A2E1A',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: '#10B981',
    maxHeight: 120,
  },
  recordedAnswerLabel: {
    color: '#10B981',
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    marginBottom: SPACING.xs,
  },
  recordedAnswerScroll: {
    maxHeight: 80,
  },
  recordedAnswerText: {
    color: '#FFFFFF',
    fontSize: FONT_SIZES.sm,
    lineHeight: 20,
  },
  // Answer status
  answerStatus: {
    backgroundColor: '#065F46',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  answerStatusText: {
    color: '#10B981',
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
  questionsSection: {
    backgroundColor: '#1F2937',
    padding: SPACING.md,
    flex: 1,
    minHeight: 180,
  },
  questionsTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.textWhite,
    marginBottom: SPACING.sm,
  },
  questionsScrollView: {
    flex: 1,
  },
  questionsScrollViewContent: {
    paddingBottom: SPACING.lg,
  },
  questionCard: {
    backgroundColor: '#374151',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  lastQuestionCard: {
    marginBottom: SPACING.xl,
  },
  currentQuestionCard: {
    backgroundColor: '#4B5563',
    borderWidth: 2,
    borderColor: '#10B981',
  },
  questionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  questionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textWhite,
    lineHeight: 22,
    flex: 1,
    flexWrap: 'wrap',
  },
  currentQuestionText: {
    fontWeight: '700',
    color: '#10B981',
  },
  questionIcon: {
    marginLeft: SPACING.sm,
  },
  correctAnswerSection: {
    backgroundColor: '#374151',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginTop: SPACING.md,
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
  },
  correctAnswerTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: '#10B981',
    marginBottom: SPACING.sm,
  },
  correctAnswerText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textWhite,
    lineHeight: 20,
  },
  // Countdown overlay styles
  countdownOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  countdownText: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.textWhite,
    fontWeight: '600',
    marginBottom: SPACING.md,
  },
  countdownNumber: {
    fontSize: 72,
    fontWeight: '700',
    color: '#EF4444',
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    backgroundColor: '#1F2937',
  },
  skipButton: {
    backgroundColor: '#6B7280',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    borderRadius: BORDER_RADIUS.full,
    minWidth: 120,
    alignItems: 'center',
  },
  nextButton: {
    backgroundColor: '#10B981',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    borderRadius: BORDER_RADIUS.full,
    minWidth: 120,
    alignItems: 'center',
  },
  submitButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    borderRadius: BORDER_RADIUS.full,
    minWidth: 120,
    alignItems: 'center',
  },
  finishButton: {
    backgroundColor: '#EF4444',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    borderRadius: BORDER_RADIUS.full,
    minWidth: 120,
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: SPACING.xl + 10,
    paddingHorizontal: SPACING.xl,
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  modalText: {
    fontSize: 18,
    color: '#111827',
    textAlign: 'center',
    marginBottom: SPACING.xl,
    lineHeight: 26,
    paddingHorizontal: SPACING.sm,
  },
  modalButton: {
    backgroundColor: '#111827',
    paddingVertical: 14,
    paddingHorizontal: SPACING.xl,
    borderRadius: 30,
    minWidth: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  modalButtonRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    width: '100%',
    gap: 16,
  },
  modalButtonYes: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: SPACING.md,
  },
  modalButtonNo: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: SPACING.md,
  },
});

export default InterviewVideoScreen;
