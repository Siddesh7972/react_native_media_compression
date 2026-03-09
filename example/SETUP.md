# Setup Instructions for Example App

## Why the Native Module Error Occurs

The `RnMediaCompressor` native module error happens because:

1. **Expo Go doesn't support custom native modules** - You need a development build
2. **Native code needs to be compiled** - The iOS/Android native code must be built into the app
3. **Module must be properly linked** - React Native needs to know about the native module

## Solution: Create a Development Build

### Step 1: Install Dependencies
```bash
cd example
yarn install
```

### Step 2: Prebuild Native Projects
```bash
# This generates the native iOS and Android projects
npx expo prebuild --clean
```

### Step 3: Install iOS Pods (for iOS only)
```bash
cd ios
pod install
cd ..
```

### Step 4: Build and Run

**For iOS:**
```bash
npx expo run:ios
# Or open ios/example.xcworkspace in Xcode and run from there
```

**For Android:**
```bash
npx expo run:android
# Or open android/ in Android Studio and run from there
```

## Alternative: Use EAS Build (Recommended for Production)

If you want to build for physical devices or distribute:

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Configure the project
eas build:configure

# Build for iOS
eas build --platform ios

# Build for Android
eas build --platform android
```

## Important Notes

- **Don't use Expo Go** - Custom native modules won't work in Expo Go
- **Rebuild after changes** - Any changes to native code require a full rebuild
- **Development builds** - Use `expo run:ios` or `expo run:android` for development
- **Metro bundler** - Still use `expo start` for JavaScript hot reloading

## Troubleshooting

If you still see the error after rebuilding:

1. **Clean build folders:**
   ```bash
   cd example
   rm -rf ios/build android/app/build
   ```

2. **Reinstall pods (iOS):**
   ```bash
   cd ios
   rm -rf Pods Podfile.lock
   pod install
   cd ..
   ```

3. **Clean and rebuild:**
   ```bash
   npx expo prebuild --clean
   npx expo run:ios  # or run:android
   ```

4. **Check if module is linked:**
   - iOS: Check `ios/Podfile` should include the pod
   - Android: Check `android/settings.gradle` should include the module


