#import "RnMediaCompressor.h"
#import <UIKit/UIKit.h>
#import <AVFoundation/AVFoundation.h>
#import <ImageIO/ImageIO.h>
#import <MobileCoreServices/MobileCoreServices.h>

@implementation RnMediaCompressor

RCT_EXPORT_MODULE(RnMediaCompressor)

RCT_EXPORT_METHOD(compressImage:(NSString *)filePath
                  options:(NSDictionary *)options
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  dispatch_async(dispatch_get_global_queue(DISPATCH_QUEUE_PRIORITY_DEFAULT, 0), ^{
    @try {
      NSFileManager *fileManager = [NSFileManager defaultManager];
      if (![fileManager fileExistsAtPath:filePath]) {
        reject(@"FILE_NOT_FOUND", [NSString stringWithFormat:@"File does not exist: %@", filePath], nil);
        return;
      }

      // Get original file size
      NSDictionary *fileAttributes = [fileManager attributesOfItemAtPath:filePath error:nil];
      NSNumber *originalSize = [fileAttributes objectForKey:NSFileSize];

      // Read options
      NSNumber *maxWidth = options[@"maxWidth"] ? options[@"maxWidth"] : nil;
      NSNumber *maxHeight = options[@"maxHeight"] ? options[@"maxHeight"] : nil;
      NSNumber *quality = options[@"quality"] ? options[@"quality"] : @0.8;
      NSString *outputFormat = options[@"outputFormat"] ? options[@"outputFormat"] : @"jpeg";

      // Load image
      UIImage *image = [UIImage imageWithContentsOfFile:filePath];
      if (!image) {
        reject(@"DECODE_ERROR", @"Failed to decode image file", nil);
        return;
      }

      CGFloat originalWidth = image.size.width;
      CGFloat originalHeight = image.size.height;

      // Calculate new dimensions
      CGFloat newWidth = originalWidth;
      CGFloat newHeight = originalHeight;

      if (maxWidth || maxHeight) {
        CGFloat widthRatio = maxWidth ? [maxWidth floatValue] / originalWidth : CGFLOAT_MAX;
        CGFloat heightRatio = maxHeight ? [maxHeight floatValue] / originalHeight : CGFLOAT_MAX;
        CGFloat ratio = MIN(widthRatio, heightRatio);

        if (ratio < 1.0) {
          newWidth = originalWidth * ratio;
          newHeight = originalHeight * ratio;
        }
      }

      // Resize image
      UIImage *resizedImage = image;
      if (newWidth != originalWidth || newHeight != originalHeight) {
        CGSize newSize = CGSizeMake(newWidth, newHeight);
        UIGraphicsBeginImageContextWithOptions(newSize, NO, 1.0);
        [image drawInRect:CGRectMake(0, 0, newWidth, newHeight)];
        resizedImage = UIGraphicsGetImageFromCurrentImageContext();
        UIGraphicsEndImageContext();
      }

      // Create output path
      NSString *outputPath = filePath;
      if ([filePath containsString:@"."]) {
        NSString *extension = [outputFormat isEqualToString:@"png"] ? @".png" : @".jpg";
        NSRange range = [filePath rangeOfString:@"." options:NSBackwardsSearch];
        outputPath = [[filePath substringToIndex:range.location] stringByAppendingString:@"_compressed"];
        outputPath = [outputPath stringByAppendingString:extension];
      } else {
        NSString *extension = [outputFormat isEqualToString:@"png"] ? @".png" : @".jpg";
        outputPath = [filePath stringByAppendingString:@"_compressed"];
        outputPath = [outputPath stringByAppendingString:extension];
      }

      // Compress and save
      NSData *imageData;
      if ([outputFormat isEqualToString:@"png"]) {
        imageData = UIImagePNGRepresentation(resizedImage);
      } else {
        imageData = UIImageJPEGRepresentation(resizedImage, [quality floatValue]);
      }

      if (!imageData) {
        reject(@"COMPRESSION_ERROR", @"Failed to compress image", nil);
        return;
      }

      BOOL success = [imageData writeToFile:outputPath atomically:YES];
      if (!success) {
        reject(@"WRITE_ERROR", @"Failed to write compressed image to file", nil);
        return;
      }

      // Get compressed file size
      NSDictionary *compressedAttributes = [fileManager attributesOfItemAtPath:outputPath error:nil];
      NSNumber *compressedSize = [compressedAttributes objectForKey:NSFileSize];

      double compressionRatio = [originalSize doubleValue] > 0
          ? [compressedSize doubleValue] / [originalSize doubleValue]
          : 1.0;

      NSDictionary *result = @{
        @"path": outputPath,
        @"size": compressedSize,
        @"originalSize": originalSize,
        @"compressionRatio": @(compressionRatio),
        @"width": @(newWidth),
        @"height": @(newHeight)
      };

      resolve(result);
    } @catch (NSException *exception) {
      reject(@"COMPRESSION_ERROR", exception.reason, nil);
    }
  });
}

RCT_EXPORT_METHOD(compressVideo:(NSString *)filePath
                  options:(NSDictionary *)options
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  dispatch_async(dispatch_get_global_queue(DISPATCH_QUEUE_PRIORITY_DEFAULT, 0), ^{
    @try {
      NSFileManager *fileManager = [NSFileManager defaultManager];
      if (![fileManager fileExistsAtPath:filePath]) {
        reject(@"FILE_NOT_FOUND", [NSString stringWithFormat:@"File does not exist: %@", filePath], nil);
        return;
      }

      // Get original file size
      NSDictionary *fileAttributes = [fileManager attributesOfItemAtPath:filePath error:nil];
      NSNumber *originalSize = [fileAttributes objectForKey:NSFileSize];

      AVAsset *asset = [AVAsset assetWithURL:[NSURL fileURLWithPath:filePath]];
      if (!asset) {
        reject(@"DECODE_ERROR", @"Failed to load video file", nil);
        return;
      }

      // Read options
      NSNumber *maxWidth = options[@"maxWidth"];
      NSNumber *maxHeight = options[@"maxHeight"];
      NSNumber *bitrate = options[@"bitrate"];
      NSNumber *quality = options[@"quality"]; // 0.0 - 1.0

      AVAssetTrack *videoTrack = [[asset tracksWithMediaType:AVMediaTypeVideo] firstObject];
      if (!videoTrack) {
        reject(@"DECODE_ERROR", @"No video track found", nil);
        return;
      }

      CGSize originalSize_video = videoTrack.naturalSize;
      CGFloat originalWidth = originalSize_video.width;
      CGFloat originalHeight = originalSize_video.height;

      // Calculate new dimensions
      CGFloat newWidth = originalWidth;
      CGFloat newHeight = originalHeight;

      if (maxWidth || maxHeight) {
        CGFloat widthRatio = maxWidth ? [maxWidth floatValue] / originalWidth : CGFLOAT_MAX;
        CGFloat heightRatio = maxHeight ? [maxHeight floatValue] / originalHeight : CGFLOAT_MAX;
        CGFloat ratio = MIN(widthRatio, heightRatio);

        if (ratio < 1.0) {
          newWidth = originalWidth * ratio;
          newHeight = originalHeight * ratio;
        }
      }

      // Create output path
      NSString *outputPath = filePath;
      if ([filePath containsString:@"."]) {
        NSRange range = [filePath rangeOfString:@"." options:NSBackwardsSearch];
        outputPath = [[filePath substringToIndex:range.location] stringByAppendingString:@"_compressed"];
        outputPath = [outputPath stringByAppendingString:@".mp4"];
      } else {
        outputPath = [filePath stringByAppendingString:@"_compressed.mp4"];
      }

      // Remove existing file if it exists
      if ([fileManager fileExistsAtPath:outputPath]) {
        [fileManager removeItemAtPath:outputPath error:nil];
      }

      // Choose export preset based on quality / bitrate
      NSString *presetName = AVAssetExportPresetMediumQuality;

      if (bitrate != nil) {
        // Rough mapping of target bitrate to presets
        double targetBitrate = [bitrate doubleValue];
        // These thresholds are approximate and device dependent
        if (targetBitrate <= 1000000.0) { // <= 1 Mbps
          presetName = AVAssetExportPresetLowQuality;
        } else if (targetBitrate >= 5000000.0) { // >= 5 Mbps
          presetName = AVAssetExportPresetHighestQuality;
        } else {
          presetName = AVAssetExportPresetMediumQuality;
        }
      } else if (quality != nil) {
        CGFloat q = [quality floatValue];
        if (q <= 0.4f) {
          presetName = AVAssetExportPresetLowQuality;
        } else if (q >= 0.85f) {
          presetName = AVAssetExportPresetHighestQuality;
        } else {
          presetName = AVAssetExportPresetMediumQuality;
        }
      }

      // Create export session
      AVAssetExportSession *exportSession = [[AVAssetExportSession alloc] initWithAsset:asset presetName:presetName];
      exportSession.outputURL = [NSURL fileURLWithPath:outputPath];
      exportSession.outputFileType = AVFileTypeMPEG4;
      exportSession.shouldOptimizeForNetworkUse = YES;

      // Set video composition for resizing
      if (newWidth != originalWidth || newHeight != originalHeight) {
        AVMutableVideoComposition *videoComposition = [AVMutableVideoComposition videoComposition];
        videoComposition.renderSize = CGSizeMake(newWidth, newHeight);
        videoComposition.frameDuration = CMTimeMake(1, 30);

        AVMutableVideoCompositionInstruction *instruction = [AVMutableVideoCompositionInstruction videoCompositionInstruction];
        instruction.timeRange = CMTimeRangeMake(kCMTimeZero, asset.duration);

        AVMutableVideoCompositionLayerInstruction *layerInstruction = [AVMutableVideoCompositionLayerInstruction videoCompositionLayerInstructionWithAssetTrack:videoTrack];
        CGAffineTransform transform = CGAffineTransformMakeScale(newWidth / originalWidth, newHeight / originalHeight);
        [layerInstruction setTransform:transform atTime:kCMTimeZero];

        instruction.layerInstructions = @[layerInstruction];
        videoComposition.instructions = @[instruction];

        exportSession.videoComposition = videoComposition;
      }

      // Export video
      dispatch_semaphore_t semaphore = dispatch_semaphore_create(0);
      __block NSError *exportError = nil;

      [exportSession exportAsynchronouslyWithCompletionHandler:^{
        exportError = exportSession.error;
        dispatch_semaphore_signal(semaphore);
      }];

      dispatch_semaphore_wait(semaphore, DISPATCH_TIME_FOREVER);

      if (exportError) {
        reject(@"COMPRESSION_ERROR", [NSString stringWithFormat:@"Video compression failed: %@", exportError.localizedDescription], exportError);
        return;
      }

      // Get compressed file size
      NSDictionary *compressedAttributes = [fileManager attributesOfItemAtPath:outputPath error:nil];
      NSNumber *compressedSize = [compressedAttributes objectForKey:NSFileSize];

      double compressionRatio = [originalSize doubleValue] > 0
          ? [compressedSize doubleValue] / [originalSize doubleValue]
          : 1.0;

      NSDictionary *result = @{
        @"path": outputPath,
        @"size": compressedSize,
        @"originalSize": originalSize,
        @"compressionRatio": @(compressionRatio),
        @"width": @(newWidth),
        @"height": @(newHeight)
      };

      resolve(result);
    } @catch (NSException *exception) {
      reject(@"COMPRESSION_ERROR", exception.reason, nil);
    }
  });
}

RCT_EXPORT_METHOD(getMediaInfo:(NSString *)filePath
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  @try {
    NSFileManager *fileManager = [NSFileManager defaultManager];
    if (![fileManager fileExistsAtPath:filePath]) {
      reject(@"FILE_NOT_FOUND", [NSString stringWithFormat:@"File does not exist: %@", filePath], nil);
      return;
    }

    NSDictionary *fileAttributes = [fileManager attributesOfItemAtPath:filePath error:nil];
    NSNumber *fileSize = [fileAttributes objectForKey:NSFileSize];

    // Try to get image info
    UIImage *image = [UIImage imageWithContentsOfFile:filePath];
    if (image) {
      NSDictionary *result = @{
        @"width": @(image.size.width),
        @"height": @(image.size.height),
        @"size": fileSize
      };
      resolve(result);
      return;
    }

    // Try to get video info
    AVAsset *asset = [AVAsset assetWithURL:[NSURL fileURLWithPath:filePath]];
    if (asset) {
      AVAssetTrack *videoTrack = [[asset tracksWithMediaType:AVMediaTypeVideo] firstObject];
      if (videoTrack) {
        CGSize size = videoTrack.naturalSize;
        CMTime duration = asset.duration;
        double durationSeconds = CMTimeGetSeconds(duration);

        NSMutableDictionary *result = [NSMutableDictionary dictionaryWithDictionary:@{
          @"width": @(size.width),
          @"height": @(size.height),
          @"size": fileSize,
          @"duration": @(durationSeconds)
        }];

        // Try to get MIME type
        NSArray *formats = [asset availableMediaCharacteristicsWithMediaSelectionOptions];
        if (formats.count > 0) {
          result[@"mimeType"] = @"video/mp4";
        }

        resolve(result);
        return;
      }
    }

    reject(@"UNSUPPORTED_FORMAT", @"Unable to determine media type", nil);
  } @catch (NSException *exception) {
    reject(@"ERROR", exception.reason, nil);
  }
}

@end
