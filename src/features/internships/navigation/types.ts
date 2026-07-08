import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';

export type InternshipAuthStackParamList = {
  InternSplash: undefined;
  InternOnboarding: undefined;
  InternLogin: undefined;
  InternSignup: undefined;
  InternOTP: { userId: string; email: string; mode: 'register' | 'reset' };
  InternForgotPassword: undefined;
};

export type InternshipBottomTabParamList = {
  InternHome: undefined;
  InternExplore: undefined;
  InternApplications: undefined;
  InternNotifications: undefined;
  InternProfile: undefined;
};

export type InternshipAppStackParamList = {
  InternTabs: NavigatorScreenParams<InternshipBottomTabParamList> | undefined;
  InternOpportunityDetail: { opportunityId: string };
  InternApplicationDetail: { applicationId: string };
  InternEditProfile: undefined;
  InternResumeUpload: undefined;
  InternSettings: undefined;
  InternSavedJobs: undefined;
  InternInterviews: undefined;
  InternAssessments: undefined;
  InternCampusDrives: undefined;
  InternChats: undefined;
  InternOfferDetail: { offerToken: string; applicationId?: string };
  InternOnboardingDetail: { onboardingId: string };
  InternCampusDriveDetail: { driveId: string };
  InternInterviewDetail: { interviewId: string; interview?: any };
  InternAssessmentDetail: { assessmentId: string };
  InternAssessmentSession: { assessmentId: string };
  InternChatDetail: { chatId: string; companyName: string };
  InternLearningVideo: {
    courseId: string;
    courseTitle: string;
    provider?: string;
    category?: string;
    lessonTitle: string;
    videoUrl: string;
  };
};

export type InternAuthScreenProps<T extends keyof InternshipAuthStackParamList> =
  NativeStackScreenProps<InternshipAuthStackParamList, T>;

export type InternTabScreenProps<T extends keyof InternshipBottomTabParamList> =
  CompositeScreenProps<
    BottomTabScreenProps<InternshipBottomTabParamList, T>,
    NativeStackScreenProps<InternshipAppStackParamList>
  >;

export type InternAppScreenProps<T extends keyof InternshipAppStackParamList> =
  NativeStackScreenProps<InternshipAppStackParamList, T>;
