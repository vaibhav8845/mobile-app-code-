import { Platform } from 'react-native';

export const GOOGLE_AUTH = {
  webClientId: '492969870731-ekcir6cdmjavsqkrh0u1lighj8c04p41.apps.googleusercontent.com',
  iosClientId: '437186706073-6a311jlvjvjagibephef62blj7pe5nse.apps.googleusercontent.com',
  androidPackageName: 'com.interviewaxis',
  androidDebugSha1: '5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25',
  androidReleaseSha1: 'A8:93:8A:D2:86:A8:30:9B:22:E6:F0:64:55:F0:FB:1D:4A:40:55:E8',
} as const;

export function getGoogleSigninConfig() {
  return {
    scopes: ['profile', 'email'],
    webClientId: GOOGLE_AUTH.webClientId,
    ...(Platform.OS === 'ios' ? { iosClientId: GOOGLE_AUTH.iosClientId } : {}),
  };
}

export function getGoogleSetupMismatchMessage() {
  return Platform.OS === 'android'
    ? `Google Sign-In setup mismatch. Google Console must include package ${GOOGLE_AUTH.androidPackageName} with SHA1 ${GOOGLE_AUTH.androidDebugSha1} (debug) and ${GOOGLE_AUTH.androidReleaseSha1} (release).`
    : 'Google Sign-In setup mismatch. The iOS client ID or GoogleService-Info.plist setup needs to match the app build.';
}
