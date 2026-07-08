export const INTERN_APP_CONFIG = {
  APP_NAME: 'Interview Axis',
  APP_VERSION: '1.0.0',
  BUILD_NUMBER: 1,

  API_TIMEOUT: 30000,
  API_RETRY_ATTEMPTS: 3,
  API_RETRY_DELAY: 1000,

  STORAGE_KEYS: {
    AUTH_TOKEN: 'intern_auth_token',
    REFRESH_TOKEN: 'intern_refresh_token',
    USER_DATA: 'intern_user_data',
    THEME: 'intern_app_theme',
    LANGUAGE: 'intern_app_language',
    NOTIFICATION_PREFS: 'intern_notification_prefs',
    OFFLINE_QUEUE: 'intern_offline_queue',
    APP_FIRST_LAUNCH: 'intern_app_first_launch',
  },

  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,

  FEATURES: {
    BIOMETRIC_AUTH: false,
    PUSH_NOTIFICATIONS: false,
    ANALYTICS: false,
    OFFLINE_MODE: false,
  },

  RATE_LIMITS: {
    LOGIN_ATTEMPTS: 5,
    LOGIN_WINDOW: 60000,
    API_CALLS_PER_SECOND: 10,
  },

  TOKEN_EXPIRY_BUFFER: 60000,

  ANIMATION_DURATION: 300,
  SKELETON_LOADER_ANIMATION_DURATION: 1500,

  ENVIRONMENT: __DEV__ ? 'development' : 'production',
  LOG_LEVEL: __DEV__ ? 'debug' : 'info',
};

export const isInternDevelopment = __DEV__;
export const isInternProduction = !__DEV__;

export default INTERN_APP_CONFIG;
