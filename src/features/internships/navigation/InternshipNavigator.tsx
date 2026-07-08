import React, { useEffect, useState } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text, TouchableOpacity, View } from 'react-native';
import { InternApplicationDetailScreen } from '../screens/applications';
import InternAssessmentsScreen from '../screens/assessments/AssessmentsScreen';
import InternAssessmentDetailScreen from '../screens/assessments/AssessmentDetailScreen';
import InternAssessmentSessionScreen from '../screens/assessments/AssessmentSessionScreen';
import InternCampusDrivesScreen from '../screens/campus-drives/CampusDrivesScreen';
import InternCampusDriveDetailScreen from '../screens/campus-drives/CampusDriveDetailScreen';
import InternChatsScreen from '../screens/chats/ChatsScreen';
import InternChatDetailScreen from '../screens/chats/ChatDetailScreen';
import { InternInterviewDetailScreen, InternInterviewsScreen } from '../screens/interviews';
import { InternOfferDetailScreen, InternOnboardingDetailScreen } from '../screens/offers';
import { InternOpportunityDetailScreen, InternSavedJobsScreen } from '../screens/opportunities';
import { InternEditProfileScreen } from '../screens/profile';
import { InternResumeUploadScreen } from '../screens/resume';
import { InternSettingsScreen } from '../screens/settings';
import InternLearningVideoScreen from '../screens/learning/LearningVideoScreen';
import { InternGlobalInterviewResponseModal, InternPageLoader, InternToastManager } from '../components/layout';
import { useInternAuthStore } from '../store/auth.store';
import { useInternActivityCountsStore } from '../store/activity-counts.store';
import { INTERN_SEMANTIC } from '../constants/ui.constants';
import InternshipAuthNavigator from './InternshipAuthNavigator';
import InternshipBottomTabNavigator from './InternshipBottomTabNavigator';
import type { InternshipAppStackParamList } from './types';

const Stack = createNativeStackNavigator<InternshipAppStackParamList>();

export default function InternshipNavigator() {
  const isAuthenticated = useInternAuthStore(state => state.isAuthenticated);
  const user = useInternAuthStore(state => state.user);
  const restoreSession = useInternAuthStore(state => state.restoreSession);
  const refreshCounts = useInternActivityCountsStore(state => state.refreshCounts);
  const [isSessionResolved, setIsSessionResolved] = useState(false);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const hasVisibleInternUser = Boolean(user?.email);
  const isInternshipAuthenticated = isAuthenticated && hasVisibleInternUser;

  useEffect(() => {
    let isActive = true;

    const resolveSession = async () => {
      setBootstrapError(null);
      setIsSessionResolved(false);

      try {
        await restoreSession();
      } catch (error) {
        if (isActive) {
          setBootstrapError('Internship section could not start. Please try again.');
        }
      } finally {
        if (isActive) {
          setIsSessionResolved(true);
        }
      }
    };

    resolveSession();

    return () => {
      isActive = false;
    };
  }, [restoreSession, retryCount]);

  useEffect(() => {
    if (!isInternshipAuthenticated) {
      return undefined;
    }

    refreshCounts().catch(() => {});
    const intervalId = setInterval(() => {
      refreshCounts().catch(() => {});
    }, 20000);

    return () => clearInterval(intervalId);
  }, [isInternshipAuthenticated, refreshCounts]);

  // Keep the auth navigator mounted during login/signup mutations so
  // validation or API errors do not bounce users back to the login screen.
  if (!isSessionResolved) {
    return (
      <InternPageLoader
        title="Opening internships"
        subtitle="Preparing jobs, applications, and your candidate dashboard."
      />
    );
  }

  if (bootstrapError) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, backgroundColor: INTERN_SEMANTIC.background }}>
        <Text style={{ color: INTERN_SEMANTIC.textPrimary, fontSize: 16, textAlign: 'center', marginBottom: 12 }}>
          {bootstrapError}
        </Text>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setRetryCount(count => count + 1)}
          style={{ backgroundColor: INTERN_SEMANTIC.primary, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999 }}
        >
          <Text style={{ color: '#fff', fontWeight: '600' }}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!isInternshipAuthenticated) {
    return (
      <View style={{ flex: 1 }}>
        <InternshipAuthNavigator />
        <InternToastManager />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <Stack.Navigator id={undefined} screenOptions={{ headerShown: false }}>
        <Stack.Screen name="InternTabs" component={InternshipBottomTabNavigator} />
        <Stack.Screen name="InternOpportunityDetail" component={InternOpportunityDetailScreen} />
        <Stack.Screen name="InternApplicationDetail" component={InternApplicationDetailScreen} />
        <Stack.Screen name="InternEditProfile" component={InternEditProfileScreen} />
        <Stack.Screen name="InternResumeUpload" component={InternResumeUploadScreen} />
        <Stack.Screen name="InternSettings" component={InternSettingsScreen} />
        <Stack.Screen name="InternSavedJobs" component={InternSavedJobsScreen} />
        <Stack.Screen name="InternInterviews" component={InternInterviewsScreen} />
        <Stack.Screen name="InternInterviewDetail" component={InternInterviewDetailScreen} />
        <Stack.Screen name="InternAssessments" component={InternAssessmentsScreen} />
        <Stack.Screen name="InternAssessmentDetail" component={InternAssessmentDetailScreen} />
        <Stack.Screen name="InternAssessmentSession" component={InternAssessmentSessionScreen} />
        <Stack.Screen name="InternCampusDrives" component={InternCampusDrivesScreen} />
        <Stack.Screen name="InternCampusDriveDetail" component={InternCampusDriveDetailScreen} />
        <Stack.Screen name="InternChats" component={InternChatsScreen} />
        <Stack.Screen name="InternChatDetail" component={InternChatDetailScreen} />
        <Stack.Screen name="InternOfferDetail" component={InternOfferDetailScreen} />
        <Stack.Screen name="InternOnboardingDetail" component={InternOnboardingDetailScreen} />
        <Stack.Screen name="InternLearningVideo" component={InternLearningVideoScreen} />
      </Stack.Navigator>
      <InternGlobalInterviewResponseModal />
      <InternToastManager />
    </View>
  );
}
