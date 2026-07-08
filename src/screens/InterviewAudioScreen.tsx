import React, { useState, useEffect, useRef, useCallback, MutableRefObject } from 'react';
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
  Image,
  BackHandler,
  Linking,
} from 'react-native';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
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
// Audio playback with react-native-sound
import Video, { VideoRef } from 'react-native-video';
import {
  playAudioFromBase64,
  playAudioFromUrl,
  stopAudio,
  destroyAudioPlayer,
  setOnAudioEndCallback,
  setVideoRef,
  onVideoEnd,
} from '../services/trackPlayerService';


/**
 * InterviewAudioScreen - Audio-based interview screen with static background
 * 
 * This screen uses audio questions (from API) instead of video questions.
 * Features:
 * - Static background image (audio_bg_static.jpg)
 * - Audio questions displayed with text
 * - Same microphone recording with speech-to-text
 * - Same answer submission logic
 * - Same question tracking and display
 * 
 * Note: Audio playback can be added later with expo-av or react-native-track-player
 * For now, questions are shown with text and user can start answering after countdown
 */

type NavProp = NativeStackNavigationProp<RootStackParamList, 'InterviewAudio'>;
type RouteProps = RouteProp<RootStackParamList, 'InterviewAudio'>;

const { width, height } = Dimensions.get('window');

// Audio Question type from API
interface AudioQuestion {
  question: string;
  audio: string;
  questionNumber?: number;
}

const InterviewAudioScreen = () => {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<RouteProps>();
  const insets = useSafeAreaInsets();

  // Camera hooks
  const { hasPermission: hasCameraPermission, requestPermission: requestCameraPermission } = useCameraPermission();
  const device = useCameraDevice('front');

  // Get selectedFields from route params, questions will come from API
  const { selectedFields } = route.params;

  // State for audio questions from the API
  const [audioQuestions, setAudioQuestions] = useState<AudioQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [timer, setTimer] = useState(120); // 2 minute timer for each question
  const [totalTime, setTotalTime] = useState(0);
  const [audioEnded, setAudioEnded] = useState(false);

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
  const isUnmountingRef = useRef(false); // Track if component is unmounting to prevent crashes
  const restartTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null); // Track auto-restart timeout
  // Ref so event-handler closures (created at mount) can always read the latest partial text
  const partialResultsRef = useRef<string>('');

  // Speech recognition state
  const [partialResults, setPartialResults] = useState<string>('');
  const [speechError, setSpeechError] = useState<string>('');
  const [isVoiceAvailable, setIsVoiceAvailable] = useState<boolean>(false);

  // Camera state
  const [isCameraOn, setIsCameraOn] = useState(false);

  // Button states (like web version - all buttons always visible)
  const [isSubmitDisabled, setIsSubmitDisabled] = useState(true);
  const [isNextDisabled, setIsNextDisabled] = useState(true);
  const [isSkipDisabled, setIsSkipDisabled] = useState(false);

  // Audio wave animation
  const waveAnimations = useRef([...Array(5)].map(() => new Animated.Value(0.3))).current;

  // Recording indicator pulse animation
  const recordingPulseAnim = useRef(new Animated.Value(1)).current;

  // Track if answer was submitted
  const [answerSubmitted, setAnswerSubmitted] = useState(false);

  // Store correct answer/explanation to show after submit
  const [correctAnswer, setCorrectAnswer] = useState('');

  // Answer tracking
  const [questionsAndAnswers, setQuestionsAndAnswers] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [skippedCount, setSkippedCount] = useState(0);

  // Track which questions to display (one by one as they progress)
  const [displayedQuestions, setDisplayedQuestions] = useState<AudioQuestion[]>([]);

  // Ref for auto-scrolling questions list
  const questionsScrollViewRef = useRef<ScrollView>(null);

  // Audio playback state - simulated for now
  const [isShowingQuestion, setIsShowingQuestion] = useState(false);

  // Track if mic has been started for current question (for timer control)
  const [micStartedForQuestion, setMicStartedForQuestion] = useState(false);

  // Popup to prompt user to turn on mic after question audio ends
  const [showMicPrompt, setShowMicPrompt] = useState(false);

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

  // Current question from audio questions API
  const currentQuestion = audioQuestions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === audioQuestions.length - 1;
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
            stopAudio();
            navigation.goBack();
          },
        },
      ],
      { cancelable: true }
    );
  };

  // ==================== CONFIRMATION DIALOGS ====================
  // Show confirmation before Submit
  const confirmSubmit = () => {
    Alert.alert(
      'Submit Answer',
      'Are you sure you want to submit your answer?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'OK',
          onPress: () => handleSubmit(),
        },
      ],
      { cancelable: true }
    );
  };

  // Show confirmation before Next
  const confirmNext = () => {
    Alert.alert(
      'Next Question',
      'Are you sure you want to move to the next question?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'OK',
          onPress: () => handleNext(),
        },
      ],
      { cancelable: true }
    );
  };

  // Show confirmation before Skip (with limit check)
  const confirmSkip = () => {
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

    Alert.alert(
      'Skip Question',
      `Are you sure you want to skip this question? (${skippedCount}/${MAX_SKIP_COUNT} skips used)`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'OK',
          onPress: () => handleSkip(),
        },
      ],
      { cancelable: true }
    );
  };

  // ==================== VOICE TO TEXT SETUP ====================
  // Using @appcitor/react-native-voice-to-text library (NEW)
  // 
  // IMPORTANT NOTE: Native speech recognition (iOS/Android) has built-in auto-stop behavior
  // after detecting silence (typically 3-5 seconds). This is a platform limitation, not a bug.
  // 
  // Our approach: Silently restart recognition in the background when it stops, minimizing
  // the beep sound and keeping the mic icon active. There may still be brief beeps during
  // restarts, but this is the best we can do with native APIs.
  // 
  // Alternative: To eliminate beeps completely, you would need to:
  // 1. Use raw audio recording (react-native-audio-recorder-player)
  // 2. Send audio chunks to a cloud speech-to-text API (Google/Azure/AWS)
  // 3. This adds complexity, cost, and network dependency
  //
  // Current implementation provides good balance of functionality and simplicity.

  // Helper function to cleanly stop speech recognition
  const stopSpeechRecognition = async () => {
    if (!isSpeechRecognitionActiveRef.current) {
      return;
    }

    try {
      // NEW LIBRARY: Use VoiceToText.stopListening()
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
    // Store subscriptions for cleanup
    let startSubscription: any = null;
    let endSubscription: any = null;
    let resultsSubscription: any = null;
    let partialSubscription: any = null;
    let errorSubscription: any = null;
    let volumeSubscription: any = null;
    let beginSubscription: any = null;

    const setupSpeechRecognition = async () => {
      try {

        // NEW LIBRARY: Check if recognition is available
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
    startSubscription = VoiceToText.addEventListener(VoiceToTextEvents.START, () => {
    });

    beginSubscription = VoiceToText.addEventListener(VoiceToTextEvents.BEGIN, () => {
      setIsSpeaking(true);
    });

    endSubscription = VoiceToText.addEventListener(VoiceToTextEvents.END, () => {
      setIsSpeaking(false);
      isSpeechRecognitionActiveRef.current = false;

      // Don't restart if component is unmounting
      if (isUnmountingRef.current) {
        return;
      }

      // ── FIX: rescue in-flight partials that Android dropped without a RESULTS event ──
      // When a recognition session ends silently (no speech / timeout), Android sometimes
      // fires END without ever firing RESULTS, even though PARTIAL_RESULTS were streaming.
      // We commit whatever is in partialResultsRef right now so no spoken text is lost.
      const pendingPartial = partialResultsRef.current.trim();
      if (pendingPartial) {
        setRecordedAnswer(prev => {
          const combined = prev && prev.trim()
            ? `${prev.trim()} ${pendingPartial}`
            : pendingPartial;
          return combined;
        });
        setPartialResults('');
        partialResultsRef.current = '';
      }
      // ──────────────────────────────────────────────────────────────────────────────────

      // Silently restart in background if still in recording mode (continuous listening)
      // This keeps the mic icon active and minimizes beep sounds
      if (isRecordingRef.current && isVoiceAvailableRef.current) {

        // Clear any existing restart timeout
        if (restartTimeoutRef.current) {
          clearTimeout(restartTimeoutRef.current);
        }

        // Immediate restart with minimal delay to reduce beep sounds
        restartTimeoutRef.current = setTimeout(async () => {
          // Double-check unmounting flag before any native calls
          if (isUnmountingRef.current) {
            return;
          }

          if (isRecordingRef.current && !isSpeechRecognitionActiveRef.current) {
            try {
              await VoiceToText.startListening();
              isSpeechRecognitionActiveRef.current = true;
            } catch (error) {
              // Retry once more after a brief delay (only if not unmounting)
              if (!isUnmountingRef.current) {
                restartTimeoutRef.current = setTimeout(async () => {
                  if (isUnmountingRef.current) return;
                  if (isRecordingRef.current && !isSpeechRecognitionActiveRef.current) {
                    try {
                      await VoiceToText.startListening();
                      isSpeechRecognitionActiveRef.current = true;
                    } catch (retryError) {
                    }
                  }
                }, 500);
              }
            }
          }
        }, 100); // Minimal delay (100ms) to reduce beep sounds
      }
    });

    resultsSubscription = VoiceToText.addEventListener(VoiceToTextEvents.RESULTS, (event: any) => {
      // NEW LIBRARY: event.value contains the final transcription
      if (event && event.value) {
        setRecordedAnswer(prev => {
          // IMPORTANT: Always append new speech to existing answer
          // This ensures all speech during the question is captured
          const trimmedNewSegment = event.value.trim();

          // Deduplication guard: if this exact segment was already rescued as a
          // pending partial in the END handler, skip appending it again.
          if (prev && prev.trim().endsWith(trimmedNewSegment)) {
            return prev;
          }

          // If we already have text, add a space before appending
          const newAnswer = prev && prev.trim()
            ? `${prev.trim()} ${trimmedNewSegment}`
            : trimmedNewSegment;
          return newAnswer;
        });
        setPartialResults('');
      }
    });

    partialSubscription = VoiceToText.addEventListener(VoiceToTextEvents.PARTIAL_RESULTS, (event: any) => {
      // NEW LIBRARY: event.value contains partial transcription
      if (event && event.value) {
        setPartialResults(event.value);
        setIsSpeaking(true);
      }
    });

    errorSubscription = VoiceToText.addEventListener(VoiceToTextEvents.ERROR, (event: any) => {

      // NEW LIBRARY: error has code and message properties
      const errorCode = event?.code;
      const errorMessage = event?.message;

      // Common error codes that can be ignored and auto-restarted
      if (errorCode === 11) {
        return;
      }

      // Error codes 5, 6, 7, 8, 9 are normal during long recordings - silently auto-restart
      // Error 5: No match, Error 6: Network error, Error 7: Network timeout, Error 8: Audio, Error 9: Insufficient permissions
      if (errorCode && [5, 6, 7, 8, 9].includes(errorCode)) {
        isSpeechRecognitionActiveRef.current = false;

        // Don't restart if component is unmounting
        if (isUnmountingRef.current) {
          return;
        }

        // Silently auto-restart if still in recording mode
        if (isRecordingRef.current && isVoiceAvailableRef.current) {
          // Clear any existing restart timeout
          if (restartTimeoutRef.current) {
            clearTimeout(restartTimeoutRef.current);
          }

          restartTimeoutRef.current = setTimeout(async () => {
            if (isUnmountingRef.current) return;
            if (isRecordingRef.current && !isSpeechRecognitionActiveRef.current) {
              try {
                await VoiceToText.startListening();
                isSpeechRecognitionActiveRef.current = true;
              } catch (restartError) {
                // Try once more (only if not unmounting)
                if (!isUnmountingRef.current) {
                  restartTimeoutRef.current = setTimeout(async () => {
                    if (isUnmountingRef.current) return;
                    if (isRecordingRef.current && !isSpeechRecognitionActiveRef.current) {
                      try {
                        await VoiceToText.startListening();
                        isSpeechRecognitionActiveRef.current = true;
                      } catch (retryError) {
                      }
                    }
                  }, 500);
                }
              }
            }
          }, 100); // Minimal delay to reduce beep sounds
        }
        return;
      }

      // Other errors are critical
      setSpeechError(errorMessage || 'Speech recognition error');
      setIsRecording(false);
      setIsVoiceAvailable(false);
      isSpeechRecognitionActiveRef.current = false;
    });

    volumeSubscription = VoiceToText.addEventListener(VoiceToTextEvents.VOLUME_CHANGED, (event: any) => {
      // NEW LIBRARY: event.value contains volume level
      if (event && event.value > 3) {
        setIsSpeaking(true);
      }
    });

    setupSpeechRecognition();

    // Cleanup on unmount
    return () => {

      // CRITICAL: Set unmounting flag FIRST to prevent any new operations
      isUnmountingRef.current = true;
      isRecordingRef.current = false;
      isSpeechRecognitionActiveRef.current = false;

      // Cancel any pending restart timeouts
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current);
        restartTimeoutRef.current = null;
      }

      // ONLY stop listening - DO NOT remove subscriptions or call destroy
      // The native library has a bug in removeListeners that causes ConcurrentModificationException
      // Subscriptions will be garbage collected when component unmounts
      try {
        VoiceToText.stopListening();
      } catch (e) {
      }

      // Nullify subscription references but DON'T call .remove() - it triggers the native crash
      startSubscription = null;
      beginSubscription = null;
      endSubscription = null;
      resultsSubscription = null;
      partialSubscription = null;
      errorSubscription = null;
      volumeSubscription = null;
    };
  }, []);

  // Sync refs with state for use in event handlers
  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  useEffect(() => {
    isVoiceAvailableRef.current = isVoiceAvailable;
  }, [isVoiceAvailable]);

  useEffect(() => {
    partialResultsRef.current = partialResults;
  }, [partialResults]);

  // ==================== END VOICE TO TEXT SETUP ====================

  // Fetch audio questions from API on mount
  useEffect(() => {
    const fetchAudioQuestions = async () => {
      try {
        setLoadingQuestions(true);

        const response = await apiService.fetchQuestions(
          selectedFields.technology || ['Python'],
          selectedFields.level || 'Intermediate'
        );

        if (response && response.length > 0) {
          setAudioQuestions(response);
          setDisplayedQuestions([response[0]]);

          // Set first audio URL and pass directly to avoid stale closure
          const firstAudioUrl = response[0].audio;
          if (firstAudioUrl) {
            setAudioUrl(firstAudioUrl);
            // Pass audio directly to avoid stale state closure issues
            setTimeout(() => {
              showQuestionAndStartCountdown(firstAudioUrl);
            }, 500);
          } else {
            // No audio data, show mic prompt directly after a short delay
            setTimeout(() => {
              setIsShowingQuestion(false);
              setAudioEnded(true);
              // NEW: Show mic prompt instead of auto-starting countdown
              setShowMicPrompt(true);

              // COMMENTED OUT: Old auto-start countdown logic
              // setCountdown(3);
              // setCountdownActive(true);
              // setShowMicCountdown(true);
            }, 500);
          }
        } else {
          Alert.alert('Service Unavailable', 'Interview questions service is temporarily unavailable. Please try again later.');
        }
      } catch (error) {
        Alert.alert('Service Unavailable', 'Interview questions service is temporarily unavailable. Please try again later.');
      } finally {
        setLoadingQuestions(false);
      }
    };

    fetchAudioQuestions();

    // Cleanup function
    return () => {
      if (speakingCheckInterval.current) {
        clearInterval(speakingCheckInterval.current);
      }
    };
  }, []);

  // Video ref for audio playback
  const audioVideoRef = useRef<VideoRef>(null);
  const [audioSource, setAudioSource] = useState<{ uri: string } | null>(null);

  // Initialize audio player and set up callback on component mount
  useEffect(() => {

    // Register a ref proxy so trackPlayerService can control the Video
    setVideoRef({
      setSource: (src: { uri: string } | null) => setAudioSource(src),
      pause: () => audioVideoRef.current?.pause?.(),
      resume: () => audioVideoRef.current?.resume?.(),
    });

    // Set up callback for when audio playback ends
    setOnAudioEndCallback(() => {
      setIsShowingQuestion(false);
      setAudioEnded(true);

      // NEW: Show popup to prompt user to turn on mic (instead of auto-starting)
      // User will manually click mic icon to start recording
      setShowMicPrompt(true);

      // COMMENTED OUT: Old auto-start countdown logic
      // // Start 3-second countdown
      // setCountdown(3);
      // setCountdownActive(true);
      // setShowMicCountdown(true);
    });

    // Cleanup on unmount
    return () => {
      destroyAudioPlayer();
    };
  }, [audioVideoRef]);

  // Show question and play audio
  // audioData parameter allows passing audio directly to avoid stale state closure issues
  const showQuestionAndStartCountdown = async (audioData?: string) => {
    // Use passed audioData if available, otherwise fall back to state
    const audioToPlay = audioData || audioUrl;

    setIsShowingQuestion(true);

    // Play the audio if Base64 data is available
    if (audioToPlay) {
      // audioToPlay is actually Base64 encoded audio data from API
      const success = await playAudioFromBase64(audioToPlay);

      if (!success) {
        // Fallback: If audio fails to play, use a timer
        setTimeout(() => {
          setIsShowingQuestion(false);
          setAudioEnded(true);
          // NEW: Show mic prompt instead of auto-starting countdown
          setShowMicPrompt(true);

          // COMMENTED OUT: Old auto-start countdown logic
          // // Start 3-second countdown
          // setCountdown(3);
          // setCountdownActive(true);
          // setShowMicCountdown(true);
        }, 3000);
      }
      // Otherwise, the setOnAudioEndCallback will handle when audio ends
    } else {
      // No audio data, fallback to timer
      setTimeout(() => {
        setIsShowingQuestion(false);
        setAudioEnded(true);
        // NEW: Show mic prompt instead of auto-starting countdown
        setShowMicPrompt(true);

        // COMMENTED OUT: Old auto-start countdown logic
        // // Start 3-second countdown
        // setCountdown(3);
        // setCountdownActive(true);
        // setShowMicCountdown(true);
      }, 3000);
    }
  };

  // 3-second countdown effect (starts after audio ends)
  // COMMENTED OUT: This countdown used to auto-start mic after 3 seconds
  // Now mic is started manually by user clicking the mic icon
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

      // COMMENTED OUT: Old auto-start mic logic
      // Now we just show the mic prompt and user clicks to start
      // startMicrophoneRecording();

      // Show mic prompt instead
      setShowMicPrompt(true);
    }
  }, [countdownActive, countdown]);

  const startMicrophoneRecording = async () => {

    setIsSubmitDisabled(false);
    setIsNextDisabled(true);
    setIsSkipDisabled(false);

    const hasPermission = await requestMicPermission();

    if (!hasPermission) {
      Alert.alert('Permission Denied', 'Please enable microphone permission to record your answer.');
      return;
    }

    // Reset timer to 120 seconds when mic starts (only at beginning of question)
    setTimer(120);

    // Set recording state first - this triggers the timer effect
    setIsRecording(true);

    // Reset answer at the START of each new question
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
      // NEW LIBRARY: Start speech recognition - continuous listening
      await VoiceToText.startListening();
      isSpeechRecognitionActiveRef.current = true;
    } catch (error: any) {

      // If error is "already running", mark as active anyway
      if (error.message && error.message.includes('not available')) {
        setIsVoiceAvailable(false);
      }

      isSpeechRecognitionActiveRef.current = false;
      // Keep recording state, just won't transcribe
    }
  };

  // Set audio URL when question changes
  useEffect(() => {
    if (currentQuestionIndex > 0 && audioQuestions[currentQuestionIndex]) {
      setAudioForQuestion(currentQuestionIndex);
    }
  }, [currentQuestionIndex, audioQuestions]);

  // Safety net: Ensure displayedQuestions always includes current question
  useEffect(() => {
    if (audioQuestions.length > 0 && currentQuestionIndex < audioQuestions.length) {
      setDisplayedQuestions(prev => {
        // If current question is not in displayed list, add it
        if (prev.length <= currentQuestionIndex) {
          const questionsToAdd = [];
          for (let i = prev.length; i <= currentQuestionIndex; i++) {
            if (audioQuestions[i]) {
              questionsToAdd.push(audioQuestions[i]);
            }
          }
          if (questionsToAdd.length > 0) {
            return [...prev, ...questionsToAdd];
          }
        }
        return prev;
      });
    }
  }, [currentQuestionIndex, audioQuestions]);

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

  useEffect(() => {
    // Timer countdown - runs when mic has been started for this question
    // Timer continues even if mic is temporarily turned off
    let timerInterval: any = null;

    if (micStartedForQuestion && timer > 0) {
      timerInterval = setInterval(() => {
        setTimer((prevTime) => {
          if (prevTime <= 1) {
            return 0;
          }
          return prevTime - 1;
        });
      }, 1000);
    } else {
    }

    return () => {
      if (timerInterval) {
        clearInterval(timerInterval);
      }
    };
  }, [micStartedForQuestion, timer > 0]);

  useEffect(() => {
    // Total time counter - always running
    const totalTimerInterval = setInterval(() => {
      setTotalTime((prevTime) => prevTime + 1);
    }, 1000);

    return () => {
      clearInterval(totalTimerInterval);
    };
  }, []);

  // Auto-skip when timer reaches 0
  useEffect(() => {
    if (timer === 0 && micStartedForQuestion) {
      // Call handleSkip after a brief delay to ensure state updates
      setTimeout(() => {
        handleSkip();
      }, 500);
    }
  }, [timer, micStartedForQuestion]);

  // Audio wave animation effect - only when speaking
  useEffect(() => {
    if (isSpeaking) {
      startWaveAnimation();
    } else {
      stopWaveAnimation();
    }
  }, [isSpeaking]);

  // Recording indicator pulse animation effect
  useEffect(() => {
    if (isRecording) {
      // Start pulsing animation
      const pulseAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(recordingPulseAnim, {
            toValue: 1.3,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(recordingPulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      );
      pulseAnimation.start();

      return () => {
        pulseAnimation.stop();
        recordingPulseAnim.setValue(1);
      };
    } else {
      recordingPulseAnim.setValue(1);
    }
  }, [isRecording]);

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
    } else {
      // ==================== START RECORDING ====================
      const hasPermission = await requestMicPermission();

      if (!hasPermission) {
        Alert.alert('Permission Denied', 'Please enable microphone permission to record your answer.');
        return;
      }

      // Hide the mic prompt popup if it's showing
      setShowMicPrompt(false);

      // Start the 2-minute timer only on FIRST mic click for this question
      if (!micStartedForQuestion) {
        setTimer(120);
        setMicStartedForQuestion(true);
      } else {
      }

      setIsRecording(true);
      setRecordedAnswer('');
      setPartialResults('');
      setSpeechError('');
      recordingStartTime.current = Date.now();

      // Enable submit button when mic is turned on
      setIsSubmitDisabled(false);
      setIsSkipDisabled(false);

      if (isVoiceAvailable) {
        // Don't start if already active
        if (isSpeechRecognitionActiveRef.current) {
          return;
        }

        try {
          // NEW LIBRARY: Start speech recognition - continuous listening until stopped
          await VoiceToText.startListening();
          isSpeechRecognitionActiveRef.current = true;
        } catch (error: any) {

          // If error is "not available", disable voice
          if (error.message && error.message.includes('not available')) {
            setIsVoiceAvailable(false);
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

  // Set audio URL for next question from pre-fetched audioQuestions
  const setAudioForQuestion = async (questionIndex: number) => {
    // Stop any currently playing audio
    await stopAudio();

    const questionData = audioQuestions[questionIndex];
    if (questionData && questionData.audio) {
      const audioData = questionData.audio;
      setAudioUrl(audioData);
      // Pass audio directly to avoid stale state closure issues
      setTimeout(() => {
        showQuestionAndStartCountdown(audioData);
      }, 500);
    }
    setAudioEnded(false);
    setTimer(120);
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

  const handleNext = async () => {
    console.log('📊 Question State:', {
      currentQuestionNumber: currentQuestionIndex + 1,
      question: currentQuestion?.question || 'N/A',
      isLastQuestion,
      totalQuestions: audioQuestions.length,
      answerSubmitted,
    });
    console.log('📝 RECORDED ANSWER (before next):', {
      answerLength: recordedAnswer.length,
      answerText: recordedAnswer || '(EMPTY)',
      partialResults: partialResults || '(NONE)',
    });
    console.log('⏱️ Time Info:', {
      timeSpent: `${120 - timer} seconds`,
      totalInterviewTime: `${formatTime(totalTime)}`,
    });

    // Reset for next question
    setRecordedAnswer('');
    setAnswerSubmitted(false);
    setCorrectAnswer('');
    setIsSubmitDisabled(true);
    setIsNextDisabled(true);
    setIsSkipDisabled(false);

    // Reset mic started state for new question (timer won't start until mic is clicked)
    setMicStartedForQuestion(false);
    setShowMicPrompt(false);

    // Stop recording if active and completely reset speech recognition
    if (isRecording) {
      setIsRecording(false);
      setIsSpeaking(false);
      await resetSpeechRecognition();
    } else {
      // Even if not recording, reset for next question
      await resetSpeechRecognition();
    }

    if (isLastQuestion) {
      // Navigate to final results screen
      console.log('✅ Final Statistics:', {
        totalQuestions: audioQuestions.length,
        questionsAnswered: questionsAndAnswers.filter(q => q.answered).length,
        questionsSkipped: questionsAndAnswers.filter(q => q.skipped).length,
        questionsUnanswered: questionsAndAnswers.filter(q => q.unanswered).length,
        totalTime: formatTime(totalTime),
      });
      navigation.navigate('InterviewReportsList');
    } else {
      // Move to next question
      const nextIndex = currentQuestionIndex + 1;

      // Append next question to displayed questions BEFORE updating index
      if (audioQuestions[nextIndex]) {

        setDisplayedQuestions(prev => {
          const newList = [...prev, audioQuestions[nextIndex]];
          return newList;
        });

        // Play the next question's audio
        const nextAudioUrl = audioQuestions[nextIndex].audio;
        if (nextAudioUrl) {
          setAudioUrl(nextAudioUrl);
          setTimeout(() => {
            showQuestionAndStartCountdown(nextAudioUrl);
          }, 500);
        } else {
          // No audio, show mic prompt directly
          setAudioEnded(true);
          setShowMicPrompt(true);
        }
      }

      setCurrentQuestionIndex(nextIndex);
      setAudioEnded(false);
      setTimer(120);
    }
  };

  const handleSkip = async () => {
    console.log('📊 Question State:', {
      currentQuestionNumber: currentQuestionIndex + 1,
      question: currentQuestion?.question || 'N/A',
      isLastQuestion,
      skippedCount,
    });
    console.log('📝 RECORDED ANSWER (before skip):', {
      answerLength: recordedAnswer.length,
      answerText: recordedAnswer || '(EMPTY - SKIPPING WITHOUT RECORDING)',
      partialResults: partialResults || '(NONE)',
      wasRecording: isRecording,
    });
    console.log('⏱️ Time Info:', {
      timeSpent: `${120 - timer} seconds`,
      totalInterviewTime: `${formatTime(totalTime)}`,
    });

    // Stop recording if active
    if (isRecording) {
      setIsRecording(false);
      setIsSpeaking(false);
      await resetSpeechRecognition();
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

    console.log('📊 Updated Q&A List (after skip):', {
      totalAnswered: updatedQaList.filter(q => q.answered).length,
      totalSkipped: updatedQaList.filter(q => q.skipped).length,
      totalQuestions: updatedQaList.length,
    });

    if (isLastQuestion || updatedQaList.length >= maxQuestionsToRender) {
      postInterviewData(updatedQaList);
    } else {
      const nextIndex = currentQuestionIndex + 1;

      // Reset mic started state for new question (timer won't start until mic is clicked)
      setMicStartedForQuestion(false);
      setShowMicPrompt(false);

      // Append next question to displayed questions BEFORE updating index
      if (audioQuestions[nextIndex]) {
        setDisplayedQuestions(prev => {
          // Check if question already exists to avoid duplicates
          if (prev.length <= nextIndex) {
            return [...prev, audioQuestions[nextIndex]];
          }
          return prev;
        });

        // Play the next question's audio
        const nextAudioUrl = audioQuestions[nextIndex].audio;
        if (nextAudioUrl) {
          setAudioUrl(nextAudioUrl);
          setTimeout(() => {
            showQuestionAndStartCountdown(nextAudioUrl);
          }, 500);
        } else {
          // No audio, show mic prompt directly
          setAudioEnded(true);
          setShowMicPrompt(true);
        }
      }

      setCurrentQuestionIndex(nextIndex);
      setAudioEnded(false);
      setTimer(120);
      setIsSubmitDisabled(true);
      setIsNextDisabled(true);
      setIsSkipDisabled(false);
    }
  };

  const handleSubmit = async () => {
    console.log('📊 Question State:', {
      currentQuestionNumber: currentQuestionIndex + 1,
      question: currentQuestion?.question || 'N/A',
      hasRecordedAnswer: !!recordedAnswer,
      isRecording,
    });
    console.log('📝 RECORDED ANSWER (before submit):', {
      answerLength: recordedAnswer.length,
      answerText: recordedAnswer || '(EMPTY)',
      partialResults: partialResults || '(NONE)',
    });
    console.log('⏱️ Time Info:', {
      timeSpent: `${120 - timer} seconds`,
      totalInterviewTime: `${formatTime(totalTime)}`,
    });

    if (isSubmitting) {
      return;
    }

    // IMPORTANT: Capture partialResults BEFORE stopping speech recognition
    // When user submits mid-speech, RESULTS event may not fire, but partialResults has the text
    const capturedPartialResults = partialResults;

    // Stop recording if active and completely reset speech recognition
    if (isRecording) {
      setIsRecording(false);
      setIsSpeaking(false);
      await resetSpeechRecognition();
    } else {
      // Even if not recording, reset for next question
      await resetSpeechRecognition();
    }

    const formattedTimetaken = formatTime(120 - timer);

    // Use partialResults as fallback if recordedAnswer is empty
    // This handles the case when user submits before RESULTS event fires
    const finalAnswer = recordedAnswer.trim() || capturedPartialResults.trim();

    console.log('📝 Final Answer Resolution:', {
      recordedAnswer: recordedAnswer || '(EMPTY)',
      capturedPartialResults: capturedPartialResults || '(EMPTY)',
      finalAnswer: finalAnswer || '(EMPTY)',
    });

    // If no answer recorded, mark as unanswered and move to next question
    if (!finalAnswer || finalAnswer.trim() === '') {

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

      console.log('📊 Updated Q&A List (after unanswered):', {
        totalAnswered: updatedQaList.filter(q => q.answered).length,
        totalUnanswered: updatedQaList.filter(q => q.unanswered).length,
        totalSkipped: updatedQaList.filter(q => q.skipped).length,
        totalQuestions: updatedQaList.length,
      });

      if (isLastQuestion || updatedQaList.length >= maxQuestionsToRender) {
        await postInterviewData(updatedQaList);
      } else {
        const nextIndex = currentQuestionIndex + 1;

        // Reset mic started state for new question (timer won't start until mic is clicked)
        setMicStartedForQuestion(false);
        setShowMicPrompt(false);

        // Append next question to displayed questions BEFORE updating index
        if (audioQuestions[nextIndex]) {
          setDisplayedQuestions(prev => {
            // Check if question already exists to avoid duplicates
            if (prev.length <= nextIndex) {
              return [...prev, audioQuestions[nextIndex]];
            }
            return prev;
          });

          // Play the next question's audio
          const nextAudioUrl = audioQuestions[nextIndex].audio;
          if (nextAudioUrl) {
            setAudioUrl(nextAudioUrl);
            setTimeout(() => {
              showQuestionAndStartCountdown(nextAudioUrl);
            }, 500);
          } else {
            // No audio, show mic prompt directly
            setAudioEnded(true);
            setShowMicPrompt(true);
          }
        }

        setCurrentQuestionIndex(nextIndex);
        setAudioEnded(false);
        setTimer(120);
        setIsSubmitDisabled(true);
        setIsNextDisabled(true);
        setIsSkipDisabled(false);
      }
      return;
    }

    setIsSubmitting(true);
    setIsSubmitDisabled(true);

    try {
      const answerText = finalAnswer;
      console.log('📤 API Request Data:', {
        questionNumber: currentQuestionIndex + 1,
        question: currentQuestion?.question || '',
        userAnswerLength: answerText.length,
        userAnswer: answerText,
      });

      // Call the answer submission API with user_answer and question (audio question)
      const response = await apiService.submitAnswer({
        user_answer: answerText,
        question: currentQuestion?.question || '',
      });
      console.log('✅ API Response:', {
        similarity_score: response.similarity_score,
        hasExplanation: !!response.explanation,
        explanationLength: response.explanation?.length || 0,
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
      console.log('📊 Updated Q&A List:', {
        totalAnswered: updatedQaList.filter(q => q.answered).length,
        totalSkipped: updatedQaList.filter(q => q.skipped).length,
        totalUnanswered: updatedQaList.filter(q => q.unanswered).length,
        totalQuestions: updatedQaList.length,
        averageScore: updatedQaList.filter(q => q.answered).reduce((sum, q) => sum + (q.similarityScore || 0), 0) / updatedQaList.filter(q => q.answered).length || 0,
      });
      updatedQaList.forEach((qa, idx) => {
        console.log(`  Q${idx + 1}:`, {
          answered: qa.answered,
          skipped: qa.skipped,
          score: qa.similarityScore,
          answerLength: qa.userAnswer?.length || 0,
        });
      });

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

  // console.log('userdatacheck__', userData);


  const postInterviewData = async (qaList: any[]) => {
    try {
      const body = convertData(qaList);

      let interviewData = {
        ...body,
        allquestions: qaList,
        technologies_selected: selectedFields.technologyIds || [6],
        total_time_taken: totalTime,
        level_selected: selectedFields.level || '2',
        interview_type: selectedFields.interviewType || '1',
        industry: selectedFields.industryId || '7',
        user_id: userData.user_id,
        user_name: userData.user_name,
        user_role: userData.user_role,
        experience: selectedFields.experience || 'year and month',
      };

      const latestToken = authTokenRef.current;
      const latestUser = authUserRef.current;
      interviewData.user_id = latestUser?.id ?? interviewData.user_id;
      interviewData.user_name = latestUser?.name ?? interviewData.user_name;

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

  // Show loading screen while fetching audio questions from API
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
  if (!loadingQuestions && audioQuestions.length === 0) {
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
      {/* Hidden Video component for audio-only playback */}
      {audioSource && (
        <Video
          ref={audioVideoRef}
          source={audioSource}
          style={{ width: 0, height: 0 }}
          playInBackground
          onEnd={onVideoEnd}
          onError={() => {
            onVideoEnd();
          }}
        />
      )}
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
            <Text style={styles.fieldText} numberOfLines={1}>3. Level: {(selectedFields.level === "custom" ? "Custom Interview" : selectedFields.level) || 'Intermediate'}</Text>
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

      {/* Static Background Image Section with Audio Controls */}
      <View style={styles.audioSection}>
        <Image
          source={require('../assets/audio_bg_static.jpg')}
          style={styles.backgroundImage}
          resizeMode="cover"
        />

        {/* 3-second countdown overlay */}
        {showMicCountdown && countdownActive && (
          <View style={styles.countdownOverlay}>
            <Text style={styles.countdownText}>Your Mic is starting in</Text>
            <Text style={styles.countdownNumber}>{countdown}</Text>
          </View>
        )}

        {/* Mic Prompt Popup - shown after question audio ends */}
        {showMicPrompt && (
          <View style={styles.micPromptOverlay}>
            <View style={styles.micPromptCard}>
              <Icon name="mic" size={50} color="#00BCD4" />
              <Text style={styles.micPromptTitle}>Ready to Answer?</Text>
              <Text style={styles.micPromptText}>
                Click the microphone button below to start recording your answer.
              </Text>
              <Text style={styles.micPromptSubtext}>
                2-minute timer will start when you click the mic.
              </Text>
              <TouchableOpacity
                style={styles.micPromptButton}
                onPress={() => {
                  setShowMicPrompt(false);
                  toggleMicrophone();
                }}
              >
                <Icon name="mic" size={24} color="#FFFFFF" />
                <Text style={styles.micPromptButtonText}>Start Recording</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Audio Controls Overlay */}
        <View style={styles.audioControls}>
          {/* Recording indicator - always visible when recording */}
          {isRecording && (
            <View style={styles.recordingIndicator}>
              <Animated.View
                style={[
                  styles.recordingDot,
                  {
                    transform: [{ scale: recordingPulseAnim }]
                  }
                ]}
              />
              <Text style={styles.recordingText}>Recording...</Text>
            </View>
          )}

          {/* Mic toggle with wave visualization */}
          <View style={styles.micControlContainer}>
            {/* Show waves only when actively speaking */}
            {isSpeaking && isRecording && <AudioWaveVisualization />}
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
      </View>

      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={styles.scrollContentContainer}
        showsVerticalScrollIndicator={true}
      >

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
              }

              return (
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
        </View>
      </ScrollView>

      {/* Action Buttons - All 3 always visible, just enabled/disabled */}
      <View style={[styles.actionsContainer, { paddingBottom: insets.bottom + SPACING.md }]}>
        <TouchableOpacity
          style={[
            styles.skipButton,
            (isSkipDisabled || skippedCount >= MAX_SKIP_COUNT) && styles.disabledButton
          ]}
          onPress={confirmSkip}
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
          onPress={confirmSubmit}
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
          onPress={confirmNext}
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
  audioSection: {
    height: 280,
    backgroundColor: '#000',
    position: 'relative',
  },
  backgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    right: 0,
    width: '100%',
    height: '100%',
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
  audioControls: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    gap: SPACING.md,
  },
  recordingIndicator: {
    position: 'absolute',
    top: -50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.full,
  },
  recordingDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
  },
  recordingText: {
    color: '#FFFFFF',
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
  audioStatusBadge: {
    position: 'absolute',
    top: -60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: 'rgba(59, 130, 246, 0.9)',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.full,
  },
  audioStatusText: {
    color: '#FFFFFF',
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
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
    alignItems: 'center',
  },
  questionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textWhite,
    lineHeight: 24,
    flex: 1,
  },
  currentQuestionText: {
    fontWeight: '700',
    color: '#10B981',
  },
  questionIcon: {
    marginLeft: SPACING.sm,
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
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },

  // Mic Prompt Popup Styles
  micPromptOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  micPromptCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: SPACING.xl,
    alignItems: 'center',
    width: width * 0.85,
    maxWidth: 350,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  micPromptTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  micPromptText: {
    fontSize: FONT_SIZES.md,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.xs,
  },
  micPromptSubtext: {
    fontSize: FONT_SIZES.sm,
    color: '#9CA3AF',
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  micPromptButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00BCD4',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    borderRadius: BORDER_RADIUS.full,
    gap: SPACING.sm,
  },
  micPromptButtonText: {
    color: '#FFFFFF',
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
});

export default InterviewAudioScreen;
