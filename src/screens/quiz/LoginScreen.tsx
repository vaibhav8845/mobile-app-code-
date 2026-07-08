import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, StatusBar, ActivityIndicator, Dimensions, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi } from '../../services/quiz/api';
import { globalFonts } from '../../styles/fonts';
import LogoutCleanupService from '../../services/quiz/logoutCleanup';

const { width } = Dimensions.get('window');

const LoginScreen = ({ onNavigate, onLogin }: { onNavigate: (screen: string) => void; onLogin: () => void }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please fill all fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Step 1: Clean any previous user sessions before login
      await LogoutCleanupService.performEmergencyCleanup();
      
      // Step 2: Perform login
      const data = await authApi.login(email, password);
      
      if (data.token) {
        await AsyncStorage.setItem('token', data.token);
        await AsyncStorage.setItem('user', JSON.stringify(data.user));
        // Store userId separately for easy access
        await AsyncStorage.setItem('userId', data.user.id.toString());
        onLogin();
      } else {
        setError(data.message || 'Invalid email or password');
      }
    } catch (err) {
      setError('Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#FAF5EF" />
      
      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header Section */}
        <View style={styles.headerSection}>
          <View style={styles.logoContainer}>
            <Text style={styles.logoText}>🧠</Text>
          </View>
          <Text style={styles.title}>Welcome Back!</Text>
          <Text style={styles.subtitle}>Sign in to continue your quiz journey</Text>
        </View>

        {/* Form Section */}
        <View style={styles.formSection}>
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Email Address</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your email"
              placeholderTextColor="#999"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Password</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Enter your password"
                placeholderTextColor="#999"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity 
                style={styles.eyeButton}
                onPress={() => setShowPassword(!showPassword)}
              >
                <Text style={styles.eyeIcon}>{showPassword ? 'Hide' : 'Show'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {error ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>⚠️ {error}</Text>
            </View>
          ) : null}

          <TouchableOpacity 
            style={[styles.button, loading && styles.buttonDisabled]} 
            onPress={handleLogin} 
            disabled={loading}
          >
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator color="#FFF" size="small" />
                <Text style={styles.loadingText}>Signing in...</Text>
              </View>
            ) : (
              <Text style={styles.buttonText}>Sign In</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.testButton, loading && styles.buttonDisabled]}
            onPress={async () => {
              setLoading(true);
              setError('');
              try {
                await LogoutCleanupService.performEmergencyCleanup();
                const data = await authApi.login('test@gmail.com', '123345678');
                if (data.token) {
                  await AsyncStorage.setItem('token', data.token);
                  await AsyncStorage.setItem('user', JSON.stringify(data.user));
                  await AsyncStorage.setItem('userId', data.user.id.toString());
                  onLogin();
                } else {
                  setError(data.message || 'Auto login failed');
                }
              } catch {
                setError('Auto login failed. Please try again.');
              } finally {
                setLoading(false);
              }
            }}
            disabled={loading}
          >
            <Text style={styles.testButtonText}>🚀 Quick Login (Test)</Text>
          </TouchableOpacity>
        </View>

        {/* Footer Section */}
        <View style={styles.footerSection}>
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>
          
          <TouchableOpacity 
            style={styles.registerButton}
            onPress={() => onNavigate('register')}
          >
            <Text style={styles.registerText}>Don't have an account? </Text>
            <Text style={styles.registerLink}>Create Account</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF5EF',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  headerSection: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#6A9C96',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    elevation: 8,
    shadowColor: '#6A9C96',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  logoText: {
    fontSize: 36,
  },
  title: {
    fontSize: 32,
    fontFamily: 'ROCHETA-ALT-BLACK',
    fontWeight: 'normal',
    color: '#0D1F2D',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    fontFamily: 'ROCHETA-ALT-BLACK',
    fontWeight: 'normal',
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
  },
  formSection: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontFamily: 'ROCHETA-ALT-BLACK',
    fontWeight: 'normal',
    color: '#0D1F2D',
    marginBottom: 8,
    marginLeft: 4,
  },
  input: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 18,
    fontSize: 16,
    fontFamily: 'ROCHETA-ALT-BLACK',
    fontWeight: 'normal',
    borderWidth: 2,
    borderColor: '#E8E8E8',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E8E8E8',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  passwordInput: {
    flex: 1,
    padding: 18,
    fontSize: 16,
    fontFamily: 'ROCHETA-ALT-BLACK',
    fontWeight: 'normal',
  },
  eyeButton: {
    paddingHorizontal: 18,
    paddingVertical: 18,
  },
  eyeIcon: {
    fontSize: 14,
    fontFamily: 'ROCHETA-ALT-BLACK',
    fontWeight: 'normal',
    color: '#6A9C96',
  },
  errorContainer: {
    backgroundColor: '#FFE6E6',
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#FF3366',
  },
  errorText: {
    color: '#D32F2F',
    fontSize: 14,
    fontFamily: 'ROCHETA-ALT-BLACK',
    fontWeight: 'normal',
  },
  button: {
    backgroundColor: '#6A9C96',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    marginTop: 10,
    elevation: 4,
    shadowColor: '#6A9C96',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  buttonDisabled: {
    backgroundColor: '#A5C9C4',
    elevation: 2,
  },
  buttonText: {
    color: '#FFF',
    fontSize: 18,
    fontFamily: 'ROCHETA-ALT-BLACK',
    fontWeight: 'normal',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loadingText: {
    color: '#FFF',
    fontSize: 16,
    fontFamily: 'ROCHETA-ALT-BLACK',
    fontWeight: 'normal',
    marginLeft: 10,
  },
  testButton: {
    backgroundColor: '#FFA500',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    marginTop: 12,
  },
  testButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontFamily: 'ROCHETA-ALT-BLACK',
    fontWeight: 'normal',
  },
  footerSection: {
    paddingHorizontal: 20,
    paddingBottom: 30,
    paddingTop: 20,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E0E0E0',
  },
  dividerText: {
    marginHorizontal: 15,
    color: '#999',
    fontSize: 14,
    fontFamily: 'ROCHETA-ALT-BLACK',
    fontWeight: 'normal',
  },
  registerButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
  },
  registerText: {
    color: '#666',
    fontSize: 16,
    fontFamily: 'ROCHETA-ALT-BLACK',
    fontWeight: 'normal',
  },
  registerLink: {
    color: '#6A9C96',
    fontSize: 16,
    fontFamily: 'ROCHETA-ALT-BLACK',
    fontWeight: 'normal',
  },
});

export default LoginScreen;