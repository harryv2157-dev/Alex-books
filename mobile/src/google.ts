import { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } from "@react-native-google-signin/google-signin";
import { Platform } from "react-native";

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

export const googleAvailable = Boolean(webClientId) && (Platform.OS === "android" || (Platform.OS === "ios" && Boolean(iosClientId)));
if (googleAvailable) GoogleSignin.configure({ webClientId, iosClientId });

// Google's signed proof of who they are, or null if they closed the window.
export async function googleIdToken(): Promise<string | null> {
  try {
    await GoogleSignin.hasPlayServices();
    const res = await GoogleSignin.signIn();
    if (!isSuccessResponse(res)) return null;
    if (!res.data.idToken) throw new Error("Google didn't finish signing you in. Please try again.");
    return res.data.idToken;
  } catch (err) {
    if (isErrorWithCode(err) && err.code === statusCodes.IN_PROGRESS) return null;
    if (isErrorWithCode(err) && err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) throw new Error("Google sign-in needs Google Play services on this phone.");
    throw err;
  }
}

export const googleSignOut = () => (googleAvailable ? GoogleSignin.signOut().catch(() => null) : Promise.resolve(null));
