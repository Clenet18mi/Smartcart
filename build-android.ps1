# Build Android local script
# Usage: .\build-android.ps1

echo "Cleaning up previous build..."
if (Test-Path "android/app/build/outputs/apk/release") {
    Remove-Item -Path "android/app/build/outputs/apk/release" -Recurse -Force
}

echo "Generating native android project (prebuild)..."
npx expo prebuild --platform android --clean

echo "Building APK..."
cd android
.\gradlew assembleRelease
cd ..

echo "Build complete. APK location: android/app/build/outputs/apk/release/app-release.apk"
