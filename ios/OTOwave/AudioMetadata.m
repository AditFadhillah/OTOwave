#import <AVFoundation/AVFoundation.h>
#import <React/RCTBridgeModule.h>
#import <math.h>

@interface AudioMetadata : NSObject <RCTBridgeModule>
@end

@implementation AudioMetadata

RCT_EXPORT_MODULE();

RCT_EXPORT_METHOD(getDuration:(NSString *)url
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  NSURL *assetURL = [NSURL URLWithString:url];
  if (assetURL == nil) {
    reject(@"DURATION_ERROR", @"The audio URL is invalid.", nil);
    return;
  }
  AVURLAsset *asset = [AVURLAsset URLAssetWithURL:assetURL options:nil];
  [asset loadValuesAsynchronouslyForKeys:@[@"duration"] completionHandler:^{
    NSError *error = nil;
    AVKeyValueStatus status = [asset statusOfValueForKey:@"duration" error:&error];
    if (status != AVKeyValueStatusLoaded) {
      reject(@"DURATION_ERROR", @"Could not read the audio duration.", error);
      return;
    }
    double seconds = CMTimeGetSeconds(asset.duration);
    if (!isfinite(seconds) || seconds <= 0) {
      reject(@"DURATION_UNAVAILABLE", @"The audio duration is unavailable.", nil);
      return;
    }
    resolve(@(seconds));
  }];
}

@end
