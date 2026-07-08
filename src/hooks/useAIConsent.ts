import {useState, useEffect, useCallback} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AI_CONSENT_KEY = '@ai_data_consent';

export const useAIConsent = () => {
  const [hasConsented, setHasConsented] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkConsent();
  }, []);

  const checkConsent = async () => {
    try {
      const value = await AsyncStorage.getItem(AI_CONSENT_KEY);
      setHasConsented(value === 'true');
    } catch (error) {
      setHasConsented(false);
    } finally {
      setIsLoading(false);
    }
  };

  const saveConsent = async (consent: boolean) => {
    try {
      await AsyncStorage.setItem(AI_CONSENT_KEY, String(consent));
      setHasConsented(consent);
    } catch (error) {
    }
  };

  const resetConsent = async () => {
    try {
      await AsyncStorage.removeItem(AI_CONSENT_KEY);
      setHasConsented(null);
    } catch (error) {
    }
  };

  return {
    hasConsented,
    isLoading,
    saveConsent,
    resetConsent,
    checkConsent,
  };
};
