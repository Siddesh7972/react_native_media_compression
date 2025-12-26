package com.rnmediacompressor;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.MediaMetadataRetriever;
import android.util.Log;

import androidx.annotation.NonNull;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.ReadableMap;
import com.facebook.react.bridge.WritableMap;

import java.io.File;
import java.io.FileOutputStream;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class RnMediaCompressorModule extends ReactContextBaseJavaModule {
  private static final String MODULE_NAME = "RnMediaCompressor";
  private static final String TAG = "RnMediaCompressor";
  private final ExecutorService executorService = Executors.newSingleThreadExecutor();

  public RnMediaCompressorModule(ReactApplicationContext reactContext) {
    super(reactContext);
  }

  @Override
  public void onCatalystInstanceDestroy() {
    super.onCatalystInstanceDestroy();
    executorService.shutdown();
  }

  @NonNull
  @Override
  public String getName() {
    return MODULE_NAME;
  }

  @ReactMethod
  public void compressImage(String filePath, ReadableMap options, Promise promise) {
    executorService.execute(() -> {
      compressImageAsync(filePath, options, promise);
    });
  }

  @ReactMethod
  public void compressVideo(String filePath, ReadableMap options, Promise promise) {
    promise.reject("NOT_IMPLEMENTED", "Video compression is not yet implemented for Android");
  }

  @ReactMethod
  public void getMediaInfo(String filePath, Promise promise) {
    try {
      File file = new File(filePath);
      if (!file.exists()) {
        promise.reject("FILE_NOT_FOUND", "File does not exist: " + filePath);
        return;
      }

      WritableMap info = Arguments.createMap();
      info.putDouble("size", file.length());

      // Try to get image dimensions
      BitmapFactory.Options bitmapOptions = new BitmapFactory.Options();
      bitmapOptions.inJustDecodeBounds = true;
      BitmapFactory.decodeFile(filePath, bitmapOptions);

      if (bitmapOptions.outWidth > 0 && bitmapOptions.outHeight > 0) {
        info.putInt("width", bitmapOptions.outWidth);
        info.putInt("height", bitmapOptions.outHeight);
        info.putString("mimeType", bitmapOptions.outMimeType);
      } else {
        // Try video
        MediaMetadataRetriever retriever = new MediaMetadataRetriever();
        try {
          retriever.setDataSource(filePath);
          String widthStr = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH);
          String heightStr = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT);
          String durationStr = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION);
          String mimeType = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_MIMETYPE);

          if (widthStr != null) {
            info.putInt("width", Integer.parseInt(widthStr));
          }
          if (heightStr != null) {
            info.putInt("height", Integer.parseInt(heightStr));
          }
          if (durationStr != null) {
            info.putDouble("duration", Double.parseDouble(durationStr) / 1000.0);
          }
          if (mimeType != null) {
            info.putString("mimeType", mimeType);
          }
        } catch (Exception e) {
          Log.e(TAG, "Error getting video metadata", e);
        } finally {
          retriever.release();
        }
      }

      promise.resolve(info);
    } catch (Exception e) {
      promise.reject("ERROR", "Failed to get media info: " + e.getMessage(), e);
    }
  }

  private void compressImageAsync(String filePath, ReadableMap options, Promise promise) {
    try {
        File inputFile = new File(filePath);
        if (!inputFile.exists()) {
          promise.reject("FILE_NOT_FOUND", "File does not exist: " + filePath);
          return;
        }

        long originalSize = inputFile.length();

        // Read options
        int maxWidth = options.hasKey("maxWidth") ? options.getInt("maxWidth") : 0;
        int maxHeight = options.hasKey("maxHeight") ? options.getInt("maxHeight") : 0;
        float quality = options.hasKey("quality") ? (float) options.getDouble("quality") : 0.8f;
        String outputFormat = options.hasKey("outputFormat") ? options.getString("outputFormat") : "jpeg";

        // Load bitmap
        Bitmap bitmap = BitmapFactory.decodeFile(filePath);
        if (bitmap == null) {
          promise.reject("DECODE_ERROR", "Failed to decode image file");
          return;
        }

        int originalWidth = bitmap.getWidth();
        int originalHeight = bitmap.getHeight();

        // Calculate new dimensions
        int newWidth = originalWidth;
        int newHeight = originalHeight;

        if (maxWidth > 0 || maxHeight > 0) {
          float widthRatio = maxWidth > 0 ? (float) maxWidth / originalWidth : Float.MAX_VALUE;
          float heightRatio = maxHeight > 0 ? (float) maxHeight / originalHeight : Float.MAX_VALUE;
          float ratio = Math.min(widthRatio, heightRatio);

          if (ratio < 1.0f) {
            newWidth = Math.round(originalWidth * ratio);
            newHeight = Math.round(originalHeight * ratio);
          }
        }

        // Resize if needed
        Bitmap resizedBitmap = bitmap;
        if (newWidth != originalWidth || newHeight != originalHeight) {
          resizedBitmap = Bitmap.createScaledBitmap(bitmap, newWidth, newHeight, true);
          if (resizedBitmap != bitmap) {
            bitmap.recycle();
          }
        }

        // Create output file
        String outputPath = filePath;
        if (filePath.contains(".")) {
          String extension = outputFormat.equals("png") ? ".png" : ".jpg";
          outputPath = filePath.substring(0, filePath.lastIndexOf(".")) + "_compressed" + extension;
        } else {
          outputPath = filePath + "_compressed." + (outputFormat.equals("png") ? "png" : "jpg");
        }

        File outputFile = new File(outputPath);

        // Compress and save
        FileOutputStream fos = new FileOutputStream(outputFile);
        Bitmap.CompressFormat format = outputFormat.equals("png")
            ? Bitmap.CompressFormat.PNG
            : Bitmap.CompressFormat.JPEG;

        resizedBitmap.compress(format, Math.round(quality * 100), fos);
        fos.flush();
        fos.close();

        if (resizedBitmap != bitmap) {
          resizedBitmap.recycle();
        }

        long compressedSize = outputFile.length();
        double compressionRatio = originalSize > 0
            ? (double) compressedSize / originalSize
            : 1.0;

        WritableMap result = Arguments.createMap();
        result.putString("path", outputFile.getAbsolutePath());
        result.putDouble("size", compressedSize);
        result.putDouble("originalSize", originalSize);
        result.putDouble("compressionRatio", compressionRatio);
        result.putInt("width", newWidth);
        result.putInt("height", newHeight);

        promise.resolve(result);
      } catch (Exception e) {
        promise.reject("COMPRESSION_ERROR", "Failed to compress image: " + e.getMessage(), e);
      }
  }
}

