import { useState } from 'react';
import {
  Text,
  View,
  StyleSheet,
  Button,
  Alert,
  NativeModules,
  Platform,
  ScrollView,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import {
  compressImage,
  compressVideo,
  getMediaInfo,
  type CompressionResult,
  type MediaInfo,
} from 'react-native-rn-media-compressor';

export default function App() {
  const [mediaInfo, setMediaInfo] = useState<MediaInfo | null>(null);
  const [compressionResult, setCompressionResult] =
    useState<CompressionResult | null>(null);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const requestPermissions = async () => {
    if (Platform.OS !== 'web') {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Sorry, we need camera roll permissions to select media files!'
        );
        return false;
      }
    }
    return true;
  };

  const convertUriToFilePath = async (uri: string): Promise<string> => {
    // Remove file:// prefix if present (needed for iOS native module)
    // The native module expects a file system path, not a URI
    let filePath = uri;
    if (uri.startsWith('file://')) {
      filePath = uri.replace('file://', '');
    }

    // Verify file exists
    try {
      const fileInfo = await FileSystem.getInfoAsync(uri);
      if (!fileInfo.exists) {
        // File doesn't exist - this might happen if it's in a temporary cache
        // Try to use the path anyway, the native module might handle it
        console.warn(
          'File may not exist at path, but attempting to use it:',
          filePath
        );
      }
    } catch (error) {
      // File check failed, but we'll still try the path
      console.warn('Could not verify file existence:', error);
    }

    return filePath;
  };

  const pickImage = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return null;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 1,
      });

      if (!result.canceled && result.assets[0]) {
        const uri = result.assets[0].uri;
        // Convert URI to file path (removes file:// prefix for native module)
        const filePath = await convertUriToFilePath(uri);
        setSelectedFile(filePath);
        return filePath;
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to pick image');
    }
    return null;
  };

  const pickVideo = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return null;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: false,
        quality: 1,
      });

      if (!result.canceled && result.assets[0]) {
        const uri = result.assets[0].uri;
        // Convert URI to file path (removes file:// prefix for native module)
        const filePath = await convertUriToFilePath(uri);
        setSelectedFile(filePath);
        return filePath;
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to pick video');
    }
    return null;
  };

  const handleGetMediaInfo = async () => {
    try {
      setIsProcessing(true);
      let filePath: string | null = selectedFile;

      if (!filePath) {
        const pickedPath = await pickImage();
        if (!pickedPath) {
          setIsProcessing(false);
          return;
        }
        filePath = pickedPath;
      }

      const info = await getMediaInfo(filePath);
      setMediaInfo(info);
      const sizeKB = (info.size / 1024).toFixed(2);
      const width = info.width || 'N/A';
      const height = info.height || 'N/A';
      const durationText = info.duration
        ? `\nDuration: ${info.duration.toFixed(2)}s`
        : '';
      Alert.alert(
        'Success',
        `Media Info:\nSize: ${sizeKB} KB\nWidth: ${width}\nHeight: ${height}${durationText}`
      );
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to get media info');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCompressImage = async () => {
    try {
      setIsProcessing(true);
      let filePath: string | null = selectedFile;

      if (!filePath) {
        const pickedPath = await pickImage();
        if (!pickedPath) {
          setIsProcessing(false);
          return;
        }
        filePath = pickedPath;
      }

      const result = await compressImage(filePath, {
        maxWidth: 1920,
        maxHeight: 1080,
        quality: 0.8,
        outputFormat: 'jpeg',
      });
      setCompressionResult(result);
      const originalSizeKB = (result.originalSize / 1024).toFixed(2);
      const compressedSizeKB = (result.size / 1024).toFixed(2);
      const savedKB = ((result.originalSize - result.size) / 1024).toFixed(2);
      const ratio = (result.compressionRatio * 100).toFixed(1);
      Alert.alert(
        'Success',
        `Compressed!\nOriginal: ${originalSizeKB} KB\nCompressed: ${compressedSizeKB} KB\nRatio: ${ratio}%\nSaved: ${savedKB} KB`
      );
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to compress image');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCompressVideo = async () => {
    try {
      setIsProcessing(true);
      let filePath: string | null = selectedFile;

      if (!filePath) {
        const pickedPath = await pickVideo();
        if (!pickedPath) {
          setIsProcessing(false);
          return;
        }
        filePath = pickedPath;
      }

      const result = await compressVideo(filePath, {
        maxWidth: 1920,
        maxHeight: 1080,
        quality: 0.7,
      });
      setCompressionResult(result);
      Alert.alert(
        'Success',
        `Compressed!\nOriginal: ${(result.originalSize / 1024 / 1024).toFixed(2)} MB\nCompressed: ${(result.size / 1024 / 1024).toFixed(2)} MB\nRatio: ${(result.compressionRatio * 100).toFixed(1)}%\nSaved: ${((result.originalSize - result.size) / 1024 / 1024).toFixed(2)} MB`
      );
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to compress video');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDebugModules = () => {
    const moduleNames = Object.keys(NativeModules).sort((a, b) =>
      a.localeCompare(b)
    );
    const hasRnMediaCompressor = NativeModules.RnMediaCompressor !== undefined;

    Alert.alert(
      'Debug: Native Modules',
      `RnMediaCompressor available: ${hasRnMediaCompressor ? 'YES' : 'NO'}\n\n` +
        `Total modules: ${moduleNames.length}\n\n` +
        `Modules:\n${moduleNames.slice(0, 20).join('\n')}${moduleNames.length > 20 ? '\n...' : ''}`
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
    >
      <Text style={styles.title}>RN Media Compressor</Text>
      <Text style={styles.subtitle}>Test the library functions</Text>

      {selectedFile && (
        <View style={styles.selectedFileContainer}>
          <Text style={styles.selectedFileText}>
            Selected: {selectedFile.split('/').pop()}
          </Text>
          <Button
            title="Clear Selection"
            onPress={() => {
              setSelectedFile(null);
              setMediaInfo(null);
              setCompressionResult(null);
            }}
            color="#999"
          />
        </View>
      )}

      <View style={styles.buttonContainer}>
        <Button
          title={selectedFile ? 'Get Media Info' : 'Pick Image & Get Info'}
          onPress={handleGetMediaInfo}
          disabled={isProcessing}
        />
      </View>

      <View style={styles.buttonContainer}>
        <Button
          title={selectedFile ? 'Compress Image' : 'Pick & Compress Image'}
          onPress={handleCompressImage}
          disabled={isProcessing}
        />
      </View>

      <View style={styles.buttonContainer}>
        <Button
          title={selectedFile ? 'Compress Video' : 'Pick & Compress Video'}
          onPress={handleCompressVideo}
          disabled={isProcessing}
        />
      </View>

      <View style={styles.buttonContainer}>
        <Button
          title="Debug: Check Native Modules"
          onPress={handleDebugModules}
          color="#666"
        />
      </View>

      {mediaInfo && (
        <View style={styles.infoContainer}>
          <Text style={styles.infoTitle}>Media Info:</Text>
          <Text style={styles.infoText}>
            Size: {(mediaInfo.size / 1024).toFixed(2)} KB
          </Text>
          {mediaInfo.width && (
            <Text style={styles.infoText}>Width: {mediaInfo.width}px</Text>
          )}
          {mediaInfo.height && (
            <Text style={styles.infoText}>Height: {mediaInfo.height}px</Text>
          )}
          {mediaInfo.duration && (
            <Text style={styles.infoText}>
              Duration: {mediaInfo.duration.toFixed(2)}s
            </Text>
          )}
          {mediaInfo.mimeType && (
            <Text style={styles.infoText}>Type: {mediaInfo.mimeType}</Text>
          )}
        </View>
      )}

      {compressionResult && (
        <View style={styles.infoContainer}>
          <Text style={styles.infoTitle}>Compression Result:</Text>
          <Text style={styles.infoText} numberOfLines={1}>
            Path: {compressionResult.path.split('/').pop()}
          </Text>
          <Text style={styles.infoText}>
            Original: {(compressionResult.originalSize / 1024).toFixed(2)} KB
          </Text>
          <Text style={styles.infoText}>
            Compressed: {(compressionResult.size / 1024).toFixed(2)} KB
          </Text>
          <Text style={styles.infoText}>
            Ratio: {(compressionResult.compressionRatio * 100).toFixed(1)}%
          </Text>
          <Text style={styles.infoText}>
            Saved:{' '}
            {(
              (compressionResult.originalSize - compressionResult.size) /
              1024
            ).toFixed(2)}{' '}
            KB
          </Text>
          <Text style={styles.infoText}>
            Dimensions: {compressionResult.width}x{compressionResult.height}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 24,
    textAlign: 'center',
  },
  selectedFileContainer: {
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#e3f2fd',
    borderRadius: 8,
    width: '100%',
    maxWidth: 300,
  },
  selectedFileText: {
    fontSize: 12,
    color: '#1976d2',
    marginBottom: 8,
    textAlign: 'center',
  },
  buttonContainer: {
    marginVertical: 8,
    width: '100%',
    maxWidth: 300,
  },
  infoContainer: {
    marginTop: 24,
    padding: 16,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    width: '100%',
    maxWidth: 300,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    marginVertical: 2,
    color: '#333',
  },
});
