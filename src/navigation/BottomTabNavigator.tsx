import React from 'react';
import {View, StyleSheet} from 'react-native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {HomeScreen, ProfileScreen, AnalyticsScreen, TransferScreen, LibraryScreen, InterviewTypeScreen, ResumeActionsScreen, SubscriptionScreen} from '../screens';
import {COLORS} from '../constants/theme';
import CustomTabBar from './CustomTabBar';
import {InternshipNavigator} from '../features/internships/navigation';

const Tab = createBottomTabNavigator();

const BottomTabNavigator = () => {
  return (
    <Tab.Navigator
      tabBar={props => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: COLORS.profile,
        tabBarInactiveTintColor: COLORS.textSecondary,
      }}>
      <Tab.Screen name="Dashboard" component={HomeScreen} />
      <Tab.Screen name="Interview" component={InterviewTypeScreen} />
      <Tab.Screen name="Resume" component={ResumeActionsScreen} />
      {/* <Tab.Screen name="Library" component={LibraryScreen} /> */}
      <Tab.Screen name="Subscription" component={SubscriptionScreen} />
      <Tab.Screen name="Internship" component={InternshipNavigator} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

export default BottomTabNavigator;
