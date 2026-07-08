/**
 * Custom Speech Recognizer Module
 * Uses Android's native SpeechRecognizer API
 * 
 * Usage:
 * ```typescript
 * import SpeechRecognizer from '../utils/SpeechRecognizer';
 * 
 * // Check availability
 * const available = await SpeechRecognizer.isAvailable();
 * 
 * // Request permissions
 * const granted = await SpeechRecognizer.requestPermissions();
 * 
 * // Add event listeners
 * SpeechRecognizer.onResult((event) => {
 *   console.log('Result:', event.results);
 * });
 * 
 * // Start listening
 * await SpeechRecognizer.startListening('en-US');
 * 
 * // Stop listening
 * await SpeechRecognizer.stopListening();
 * ```
 */

import { NativeModules, NativeEventEmitter, Platform } from 'react-native';

const { SpeechRecognizerModule } = NativeModules;

// Event types
export interface SpeechStartEvent {
  started: boolean;
}

export interface SpeechEndEvent {
  ended: boolean;
}

export interface SpeechResultsEvent {
  results: string[];
  isFinal: boolean;
  confidence?: number;
}

export interface SpeechPartialResultsEvent {
  results: string[];
  isFinal: boolean;
}

export interface SpeechErrorEvent {
  code: number;
  message: string;
}

export interface SpeechVolumeChangedEvent {
  value: number;
}

export interface SpeechReadyEvent {
  ready: boolean;
}

// Error codes from Android SpeechRecognizer
export const SpeechErrorCodes = {
  ERROR_NETWORK_TIMEOUT: 1,
  ERROR_NETWORK: 2,
  ERROR_AUDIO: 3,
  ERROR_SERVER: 4,
  ERROR_CLIENT: 5,
  ERROR_SPEECH_TIMEOUT: 6,
  ERROR_NO_MATCH: 7,
  ERROR_RECOGNIZER_BUSY: 8,
  ERROR_INSUFFICIENT_PERMISSIONS: 9,
} as const;

type SpeechCallback<T> = (event: T) => void;

class SpeechRecognizer {
  private emitter: NativeEventEmitter | null = null;
  private listeners: Map<string, any> = new Map();

  constructor() {
    if (Platform.OS === 'android' && SpeechRecognizerModule) {
      this.emitter = new NativeEventEmitter(SpeechRecognizerModule);
    }
  }

  /**
   * Check if speech recognition is available on this device
   */
  async isAvailable(): Promise<boolean> {
    if (Platform.OS !== 'android') {
      return false;
    }
    
    if (!SpeechRecognizerModule) {
      return false;
    }

    try {
      return await SpeechRecognizerModule.isAvailable();
    } catch (error) {
      return false;
    }
  }

  /**
   * Request microphone permission for speech recognition
   */
  async requestPermissions(): Promise<boolean> {
    if (Platform.OS !== 'android') {
      return false;
    }

    if (!SpeechRecognizerModule) {
      return false;
    }

    try {
      return await SpeechRecognizerModule.requestPermissions();
    } catch (error) {
      return false;
    }
  }

  /**
   * Start listening for speech input
   * @param locale Language locale (e.g., 'en-US', 'en-IN')
   */
  async startListening(locale: string = 'en-US'): Promise<boolean> {
    if (Platform.OS !== 'android') {
      return false;
    }

    if (!SpeechRecognizerModule) {
      return false;
    }

    try {
      return await SpeechRecognizerModule.startListening(locale);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Stop listening for speech input (will return final results)
   */
  async stopListening(): Promise<boolean> {
    if (Platform.OS !== 'android' || !SpeechRecognizerModule) {
      return false;
    }

    try {
      return await SpeechRecognizerModule.stopListening();
    } catch (error) {
      throw error;
    }
  }

  /**
   * Cancel speech recognition (won't return results)
   */
  async cancel(): Promise<boolean> {
    if (Platform.OS !== 'android' || !SpeechRecognizerModule) {
      return false;
    }

    try {
      return await SpeechRecognizerModule.cancel();
    } catch (error) {
      throw error;
    }
  }

  /**
   * Restart listening without destroying recognizer (avoids mic on/off sound)
   * @param locale Language locale (e.g., 'en-US', 'en-IN')
   */
  async restartListening(locale: string = 'en-US'): Promise<boolean> {
    if (Platform.OS !== 'android' || !SpeechRecognizerModule) {
      return false;
    }

    try {
      if (typeof SpeechRecognizerModule.restartListening === 'function') {
        return await SpeechRecognizerModule.restartListening(locale);
      } else {
        // Native module doesn't implement restartListening - fall back
        return await this.startListening(locale);
      }
    } catch (error) {
      // Fallback to regular startListening if restart fails
      return this.startListening(locale);
    }
  }

  /**
   * Destroy the speech recognizer instance
   */
  async destroy(): Promise<boolean> {
    if (Platform.OS !== 'android' || !SpeechRecognizerModule) {
      return false;
    }

    try {
      return await SpeechRecognizerModule.destroy();
    } catch (error) {
      throw error;
    }
  }

  /**
   * Check if currently listening
   */
  async isListening(): Promise<boolean> {
    if (Platform.OS !== 'android' || !SpeechRecognizerModule) {
      return false;
    }

    try {
      return await SpeechRecognizerModule.isListening();
    } catch (error) {
      return false;
    }
  }

  // Event listeners

  /**
   * Called when speech recognition is ready to receive speech
   */
  onReady(callback: SpeechCallback<SpeechReadyEvent>): () => void {
    return this.addListener('onSpeechReady', callback);
  }

  /**
   * Called when user starts speaking
   */
  onStart(callback: SpeechCallback<SpeechStartEvent>): () => void {
    return this.addListener('onSpeechStart', callback);
  }

  /**
   * Called when user stops speaking
   */
  onEnd(callback: SpeechCallback<SpeechEndEvent>): () => void {
    return this.addListener('onSpeechEnd', callback);
  }

  /**
   * Called when final speech results are available
   */
  onResult(callback: SpeechCallback<SpeechResultsEvent>): () => void {
    return this.addListener('onSpeechResults', callback);
  }

  /**
   * Called when partial speech results are available
   */
  onPartialResult(callback: SpeechCallback<SpeechPartialResultsEvent>): () => void {
    return this.addListener('onSpeechPartialResults', callback);
  }

  /**
   * Called when an error occurs
   */
  onError(callback: SpeechCallback<SpeechErrorEvent>): () => void {
    return this.addListener('onSpeechError', callback);
  }

  /**
   * Called when speech volume changes (for visualizations)
   */
  onVolumeChanged(callback: SpeechCallback<SpeechVolumeChangedEvent>): () => void {
    return this.addListener('onSpeechVolumeChanged', callback);
  }

  private addListener(eventName: string, callback: (event: any) => void): () => void {
    if (!this.emitter) {
      return () => {};
    }

    // Remove existing listener if any
    const existingListener = this.listeners.get(eventName);
    if (existingListener) {
      existingListener.remove();
    }

    const subscription = this.emitter.addListener(eventName, callback);
    this.listeners.set(eventName, subscription);

    // Return unsubscribe function
    return () => {
      subscription.remove();
      this.listeners.delete(eventName);
    };
  }

  /**
   * Remove all event listeners
   */
  removeAllListeners(): void {
    this.listeners.forEach((subscription) => {
      subscription.remove();
    });
    this.listeners.clear();
  }
}

// Export singleton instance
export default new SpeechRecognizer();
