import React, {useState, useEffect} from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {LoginScreen, RegisterScreen, SplashScreen, ResumesListScreen, ResumeBuilderScreen, TemplateSelectionScreen, ResumePreviewScreen, SelectOptionsScreen, ResumeActionsScreen, ModifyResumeScreen, ResumeModifierScreen, InterviewCreditsScreen, InterviewTypeScreen, InterviewDomainScreen, InterviewCategoryScreen, InterviewSubcategoryScreen, InterviewLevelScreen, InterviewInstructionsScreen, InterviewVideoScreen, InterviewAudioScreen, DomainOtherFormScreen, InterviewReportsListScreen, InterviewReportDetailScreen, PrivacyPolicyScreen, FAQScreen, ForgotPasswordScreen, VerifyOTPScreen, ResetPasswordScreen, EditProfileScreen, ChangePasswordScreen, TransformResumesListScreen} from '../screens';
import BottomTabNavigator from './BottomTabNavigator';
import {RootStackParamList} from '../types';
import {useAppSelector} from '../store/hooks';
import QuizScreen from '../screens/QuizScreen';
import {InternshipNavigator} from '../features/internships/navigation';

const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator = () => {
  const {isAuthenticated, token} = useAppSelector((state) => state.auth);
  const [showSplash, setShowSplash] = useState(true);

  // Check if user is authenticated by verifying both isAuthenticated flag and token
  const isUserAuthenticated = isAuthenticated && token !== null && token !== '';

  useEffect(() => {
  }, [isAuthenticated, token, isUserAuthenticated]);

  const handleSplashFinish = () => {
    setShowSplash(false);
  };

  if (showSplash) {
    return <SplashScreen onFinish={handleSplashFinish} />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={isUserAuthenticated ? "MainTabs" : "Login"}
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}>
        {isUserAuthenticated ? (
          <>
            <Stack.Screen name="MainTabs" component={BottomTabNavigator} />
            <Stack.Screen name="Internship" component={InternshipNavigator} />
            <Stack.Screen name="EditProfile" component={EditProfileScreen} />
            <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
            <Stack.Screen name="SelectOptions" component={SelectOptionsScreen} />
            <Stack.Screen name="ResumeActions" component={ResumeActionsScreen} />
            <Stack.Screen name="TransformResumesList" component={TransformResumesListScreen} />
            <Stack.Screen name="ModifyResume" component={ModifyResumeScreen} />
            <Stack.Screen name="ResumeModifier" component={ResumeModifierScreen} />
            <Stack.Screen name="InterviewCredits" component={InterviewCreditsScreen} />
            <Stack.Screen name="InterviewType" component={InterviewTypeScreen} />
            <Stack.Screen name="InterviewDomain" component={InterviewDomainScreen} />
            <Stack.Screen name="DomainOtherForm" component={DomainOtherFormScreen} />
            <Stack.Screen name="InterviewCategory" component={InterviewCategoryScreen} />
            <Stack.Screen name="InterviewSubcategory" component={InterviewSubcategoryScreen} />
            <Stack.Screen name="InterviewLevel" component={InterviewLevelScreen} />
            <Stack.Screen name="InterviewInstructions" component={InterviewInstructionsScreen} />
            <Stack.Screen name="InterviewVideo" component={InterviewVideoScreen} />
            <Stack.Screen name="InterviewAudio" component={InterviewAudioScreen} />
            <Stack.Screen name="ResumesList" component={ResumesListScreen} />
            <Stack.Screen name="TemplateSelection" component={TemplateSelectionScreen} />
            <Stack.Screen name="ResumeBuilder" component={ResumeBuilderScreen} />
            <Stack.Screen name="InterviewReportsList" component={InterviewReportsListScreen} />
            <Stack.Screen name="InterviewReportDetail" component={InterviewReportDetailScreen} />
            <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
            <Stack.Screen name="FAQ" component={FAQScreen} />
            <Stack.Screen name="Quiz" component={QuizScreen} options={{animation: 'slide_from_bottom'}} />
            <Stack.Screen 
              name="ResumePreview" 
              component={ResumePreviewScreen}
              options={{
                presentation: 'fullScreenModal',
                animation: 'slide_from_bottom',
              }}
            />
          </>
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
            <Stack.Screen name="VerifyOTP" component={VerifyOTPScreen} />
            <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
