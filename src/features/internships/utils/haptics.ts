// Stub replacing expo-haptics — bare React Native has no equivalent.
// All functions are no-ops that silently succeed.

export const ImpactFeedbackStyle = {
  Light: 'Light',
  Medium: 'Medium',
  Heavy: 'Heavy',
} as const;

export const NotificationFeedbackType = {
  Success: 'Success',
  Warning: 'Warning',
  Error: 'Error',
} as const;

export async function impactAsync(_style?: keyof typeof ImpactFeedbackStyle): Promise<void> {}
export async function notificationAsync(_type?: keyof typeof NotificationFeedbackType): Promise<void> {}
export async function selectionAsync(): Promise<void> {}

export default { impactAsync, notificationAsync, selectionAsync, ImpactFeedbackStyle, NotificationFeedbackType };
