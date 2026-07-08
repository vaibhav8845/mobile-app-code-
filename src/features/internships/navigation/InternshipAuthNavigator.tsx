import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  InternForgotPasswordScreen,
  InternLoginScreen,
  InternOnboardingScreen,
  InternOTPScreen,
  InternSignupScreen,
  InternSplashScreen,
} from '../screens/auth';
import type { InternshipAuthStackParamList } from './types';

const Stack = createNativeStackNavigator<InternshipAuthStackParamList>();

export default function InternshipAuthNavigator() {
  return (
    <Stack.Navigator id={undefined} initialRouteName="InternLogin" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="InternSplash" component={InternSplashScreen} />
      <Stack.Screen name="InternOnboarding" component={InternOnboardingScreen} />
      <Stack.Screen name="InternLogin" component={InternLoginScreen} />
      <Stack.Screen name="InternSignup" component={InternSignupScreen} />
      <Stack.Screen name="InternOTP" component={InternOTPScreen} />
      <Stack.Screen name="InternForgotPassword" component={InternForgotPasswordScreen} />
    </Stack.Navigator>
  );
}
