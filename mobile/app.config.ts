import type { ExpoConfig } from "expo/config";

// Ids can't change once the app is in the stores, so settle APP_ID before the first upload.
const APP_ID = "com.vassiliou.library";
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

const microphone = "Speak your thoughts and they're typed into your reading journal.";
const camera = "Take photos of your book covers and scan their barcodes.";

const config: ExpoConfig = {
  name: "Your Library",
  slug: "your-library",
  scheme: "yourlibrary",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "dark",
  backgroundColor: "#1f1712",
  ios: {
    bundleIdentifier: APP_ID,
    usesAppleSignIn: true,
    config: { usesNonExemptEncryption: false },
  },
  android: {
    package: APP_ID,
    blockedPermissions: ["android.permission.SYSTEM_ALERT_WINDOW"],
    adaptiveIcon: { foregroundImage: "./assets/icon.png", backgroundColor: "#1f1712" },
  },
  web: { bundler: "metro", output: "single" },
  plugins: [
    "expo-router",
    ["expo-secure-store", { faceIDPermission: false }],
    "expo-apple-authentication",
    "expo-font",
    ["expo-splash-screen", { image: "./assets/icon.png", imageWidth: 160, backgroundColor: "#1f1712" }],
    // These two would switch the microphone off for the whole app if told they don't need it, which breaks voice notes.
    ["expo-camera", { cameraPermission: camera, microphonePermission: microphone }],
    ["expo-image-picker", { cameraPermission: camera, photosPermission: "Choose a photo of a book cover.", microphonePermission: microphone }],
    ["expo-speech-recognition", { microphonePermission: microphone, speechRecognitionPermission: microphone }],
    // Google sign-in on iPhone needs its own client id; without one the button is hidden there.
    ...(iosClientId
      ? [
          [
            "@react-native-google-signin/google-signin",
            { iosUrlScheme: `com.googleusercontent.apps.${iosClientId.replace(".apps.googleusercontent.com", "")}` },
          ] as [string, unknown],
        ]
      : []),
  ],
};

export default config;
