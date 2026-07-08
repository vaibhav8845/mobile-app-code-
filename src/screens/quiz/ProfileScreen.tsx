import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, SafeAreaView, TouchableOpacity, Image, Dimensions, ScrollView, Alert, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE, API_BASE_URL } from '../../services/quiz/config';
import { quizApi } from '../../services/quiz/api';
import LogoutCleanupService from '../../services/quiz/logoutCleanup';
import BottomNavigation from '../../components/quiz/BottomNavigation';
import { useLang } from './LanguageContext';

const { width } = Dimensions.get('window');

const ProfileScreen = ({ activeTab, onTabChange, onLogout, onEditProfile }: { activeTab: string; onTabChange: (tab: string) => void; onLogout: () => void; onEditProfile: () => void }) => {
  const { tr } = useLang();
  const [userName, setUserName] = useState('Player');
  const [userEmail, setUserEmail] = useState('player@example.com');
  const [profileImage, setProfileImage] = useState('');
  const [stats, setStats] = useState([
    { label: 'Quizzes Played', value: '0', icon: '📝' },
    { label: 'Best Score', value: '0', icon: '⭐' },
    { label: 'Avg Score', value: '0%', icon: '🏆' },
  ]);

  useEffect(() => {
    loadUserData();
    fetchStats();
  }, [activeTab]);

  const fetchStats = async () => {
    try {
      const data = await quizApi.getUserStats();
      setStats([
        { label: tr.quizzesPlayed, value: String(data.total_quizzes || 0), icon: '📝' },
        { label: tr.bestScore, value: String(data.best_score || 0) + '%', icon: '⭐' },
        { label: tr.avgScore, value: `${Math.round(data.average_score || 0)}%`, icon: '🏆' },
      ]);
    } catch (error: any) {
      if (error.message?.includes('Authentication required')) {
        Alert.alert(tr.sessionExpired, tr.sessionMsg, [{ text: tr.ok, onPress: () => handleLogout() }]);
      }
    }
  };

  const loadUserData = async () => {
    const userData = await AsyncStorage.getItem('user');
    if (userData) {
      const user = JSON.parse(userData);
      setUserName(user.name || 'Player');
      setUserEmail(user.email || 'player@example.com');
      setProfileImage(user.profile_image || '');
    }
  };
  const handleLogout = () => {
    Alert.alert(tr.logout, tr.logoutConfirm, [
      { text: tr.cancel, style: 'cancel' },
      { text: tr.logout, style: 'destructive', onPress: async () => {
        try {
          await LogoutCleanupService.performCompleteLogout();
          onLogout();
        } catch (error) {
          await LogoutCleanupService.performEmergencyCleanup();
          onLogout();
        }
      }}
    ]);
  };

  const menuItems = [{ id: 1, title: tr.editProfile, icon: '👤' }];

  const handleMenuPress = (itemId: number) => {
    if (itemId === 1) onEditProfile();
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Image source={{ uri: profileImage ? `${API_BASE_URL}/${profileImage}` : 'https://cdn-icons-png.flaticon.com/512/4140/4140048.png' }} style={styles.avatar} />
          <Text style={styles.name}>{userName}</Text>

        </View>

        <View style={styles.statsContainer}>
          {stats.map((stat, index) => (
            <View key={index} style={styles.statCard}>
              <Text style={styles.statIcon}>{stat.icon}</Text>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.menuContainer}>
          {menuItems.map((item) => (
            <TouchableOpacity key={item.id} style={styles.menuItem} onPress={() => handleMenuPress(item.id)}>
              <Text style={styles.menuIcon}>{item.icon}</Text>
              <Text style={styles.menuTitle}>{item.title}</Text>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <BottomNavigation activeTab={activeTab} onTabChange={onTabChange} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F2EA' },
  scrollContent: { paddingBottom: 100 },
  header: { alignItems: 'center', paddingTop: 40, paddingBottom: 30 },
  avatar: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#DDD', marginBottom: 15 },
  name: { fontSize: 24, fontWeight: 'bold', color: '#0D1F2D', marginBottom: 5 },
  email: { fontSize: 14, color: '#666' },
  statsContainer: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 20, marginBottom: 30 },
  statCard: { alignItems: 'center', backgroundColor: '#FFF', borderRadius: 15, padding: 20, width: (width - 60) / 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
  statIcon: { fontSize: 30, marginBottom: 10 },
  statValue: { fontSize: 20, fontWeight: 'bold', color: '#0D1F2D', marginBottom: 5 },
  statLabel: { fontSize: 11, color: '#666', textAlign: 'center' },
  menuContainer: { paddingHorizontal: 20 },
  menuItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 15, padding: 18, marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
  menuIcon: { fontSize: 24, marginRight: 15 },
  menuTitle: { flex: 1, fontSize: 16, fontWeight: '600', color: '#0D1F2D' },
  menuArrow: { fontSize: 28, color: '#999' },

});

export default ProfileScreen;
