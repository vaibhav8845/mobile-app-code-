import RNFS from 'react-native-fs';
import { Platform } from 'react-native';

let onAudioEndCallback: (() => void) | null = null;
let currentTempFile: string | null = null;
let videoRef: any = null;

export const setVideoRef = (ref: any) => {
  videoRef = ref;
};

export const setOnAudioEndCallback = (callback: () => void) => {
  onAudioEndCallback = callback;
};

export const onVideoEnd = () => {
  if (onAudioEndCallback) {
    onAudioEndCallback();
  }
};

const cleanupTempFile = async () => {
  if (currentTempFile) {
    try {
      const exists = await RNFS.exists(currentTempFile);
      if (exists) await RNFS.unlink(currentTempFile);
    } catch (e) {}
    currentTempFile = null;
  }
};

export const playAudioFromBase64 = async (base64Audio: string): Promise<boolean> => {
  try {
    await cleanupTempFile();

    if (!base64Audio || base64Audio.length === 0) return false;

    let cleanBase64 = base64Audio.includes(',') ? base64Audio.split(',')[1] : base64Audio;
    cleanBase64 = cleanBase64.replace(/\s/g, '');

    const tempDir = RNFS.CachesDirectoryPath;
    const tempFilePath = `${tempDir}/audio_${Date.now()}.mp3`;

    await RNFS.writeFile(tempFilePath, cleanBase64, 'base64');
    currentTempFile = tempFilePath;

    const exists = await RNFS.exists(tempFilePath);
    if (!exists) return false;

    if (videoRef) {
      videoRef.setSource({ uri: `file://${tempFilePath}` });
    }

    return true;
  } catch (error) {
    await cleanupTempFile();
    return false;
  }
};

export const playAudioFromUrl = async (audioUrl: string): Promise<boolean> => {
  try {
    if (videoRef) {
      videoRef.setSource({ uri: audioUrl });
    }
    return true;
  } catch (error) {
    return false;
  }
};

export const stopAudio = async (): Promise<void> => {
  try {
    if (videoRef) {
      videoRef.setSource(null);
    }
    await cleanupTempFile();
  } catch (error) {}
};

export const destroyAudioPlayer = async (): Promise<void> => {
  try {
    if (videoRef) {
      videoRef.setSource(null);
    }
    await cleanupTempFile();
    onAudioEndCallback = null;
    videoRef = null;
  } catch (error) {}
};

export const pauseAudio = (): void => {
  if (videoRef) videoRef.pause?.();
};

export const resumeAudio = (): void => {
  if (videoRef) videoRef.resume?.();
};

export default {
  playAudioFromBase64,
  playAudioFromUrl,
  stopAudio,
  destroyAudioPlayer,
  pauseAudio,
  resumeAudio,
  setOnAudioEndCallback,
  setVideoRef,
  onVideoEnd,
};
