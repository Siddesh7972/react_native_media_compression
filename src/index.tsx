import { NativeModules, Platform } from 'react-native';

// Lazy access to native module - check when function is called, not at module load
const getNativeModule = () => {
  try {
    // Try direct access
    if (NativeModules.RnMediaCompressor) {
      return NativeModules.RnMediaCompressor;
    }
    // Try accessing via the module name
    const module = NativeModules['RnMediaCompressor'];
    if (module) {
      return module;
    }
    // Log available modules for debugging
    if (__DEV__) {
      console.log('Available native modules:', Object.keys(NativeModules));
    }
    return null;
  } catch (error) {
    if (__DEV__) {
      console.error('Error accessing native module:', error);
    }
    return null;
  }
};

export interface CompressImageOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number; // 0.0 - 1.0
  outputFormat?: 'jpeg' | 'png';
}

export interface CompressVideoOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number; // 0.0 - 1.0
  bitrate?: number; // bits per second
}

export interface CompressionResult {
  path: string;
  size: number;
  originalSize: number;
  compressionRatio: number;
  width: number;
  height: number;
}

export interface MediaInfo {
  size: number;
  width?: number;
  height?: number;
  duration?: number; // in seconds
  mimeType?: string;
}

/**
 * Compress an image file
 * @param filePath - Path to the image file
 * @param options - Compression options
 * @returns Promise with compression result
 */
export async function compressImage(
  filePath: string,
  options: CompressImageOptions = {}
): Promise<CompressionResult> {
  const RnMediaCompressor = getNativeModule();

  if (!RnMediaCompressor) {
    const errorMessage =
      'RnMediaCompressor native module is not available. ' +
      'Make sure you have:\n' +
      '1. Run "yarn prepare" or "npm run prepare" to build the library\n' +
      '2. For iOS: Run "cd ios && pod install"\n' +
      '3. Rebuild your app (not just reload)\n' +
      '4. If using Expo: Use a development build (not Expo Go)';
    throw new Error(errorMessage);
  }

  if (!filePath) {
    throw new Error('File path is required');
  }

  return RnMediaCompressor.compressImage(filePath, options);
}

/**
 * Compress a video file
 * @param filePath - Path to the video file
 * @param options - Compression options
 * @returns Promise with compression result
 */
export async function compressVideo(
  filePath: string,
  options: CompressVideoOptions = {}
): Promise<CompressionResult> {
  const RnMediaCompressor = getNativeModule();

  if (!RnMediaCompressor) {
    const errorMessage =
      'RnMediaCompressor native module is not available. ' +
      'Make sure you have:\n' +
      '1. Run "yarn prepare" or "npm run prepare" to build the library\n' +
      '2. For iOS: Run "cd ios && pod install"\n' +
      '3. Rebuild your app (not just reload)\n' +
      '4. If using Expo: Use a development build (not Expo Go)';
    throw new Error(errorMessage);
  }

  if (!filePath) {
    throw new Error('File path is required');
  }

  if (Platform.OS === 'android') {
    throw new Error('Video compression is not yet implemented for Android');
  }

  return RnMediaCompressor.compressVideo(filePath, options);
}

/**
 * Get media file information
 * @param filePath - Path to the media file
 * @returns Promise with media information
 */
export async function getMediaInfo(filePath: string): Promise<MediaInfo> {
  const RnMediaCompressor = getNativeModule();

  if (!RnMediaCompressor) {
    const errorMessage =
      'RnMediaCompressor native module is not available. ' +
      'Make sure you have:\n' +
      '1. Run "yarn prepare" or "npm run prepare" to build the library\n' +
      '2. For iOS: Run "cd ios && pod install"\n' +
      '3. Rebuild your app (not just reload)\n' +
      '4. If using Expo: Use a development build (not Expo Go)';
    throw new Error(errorMessage);
  }

  if (!filePath) {
    throw new Error('File path is required');
  }

  return RnMediaCompressor.getMediaInfo(filePath);
}

export default {
  compressImage,
  compressVideo,
  getMediaInfo,
};
