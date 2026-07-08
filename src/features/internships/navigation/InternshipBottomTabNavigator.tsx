import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { InternApplicationsScreen } from '../screens/applications';
import { InternDashboardScreen } from '../screens/dashboard';
import { InternNotificationsScreen } from '../screens/notifications';
import { InternExploreScreen } from '../screens/opportunities';
import { InternProfileScreen } from '../screens/profile';
import InternshipTabBar from './InternshipTabBar';
import type { InternshipBottomTabParamList } from './types';

const Tab = createBottomTabNavigator<InternshipBottomTabParamList>();

export default function InternshipBottomTabNavigator() {
  return (
    <Tab.Navigator
      id={undefined}
      tabBar={props => <InternshipTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        unmountOnBlur: true,
      }}>
      <Tab.Screen name="InternHome" component={InternDashboardScreen} />
      <Tab.Screen name="InternExplore" component={InternExploreScreen} />
      <Tab.Screen name="InternApplications" component={InternApplicationsScreen} />
      <Tab.Screen name="InternNotifications" component={InternNotificationsScreen} />
      <Tab.Screen name="InternProfile" component={InternProfileScreen} />
    </Tab.Navigator>
  );
}
