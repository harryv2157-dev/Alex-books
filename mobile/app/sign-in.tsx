import * as AppleAuthentication from "expo-apple-authentication";
import { useEffect, useState } from "react";
import { Linking, Platform, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { APP_NAME } from "../../lib/brand";
import { SERVER, message, tradeForToken } from "../src/api";
import { googleAvailable, googleIdToken } from "../src/google";
import { useSession } from "../src/session";
import { Button, Problem, T, color } from "../src/ui";

export default function SignIn() {
  const { signIn } = useSession();
  const [apple, setApple] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS === "ios") AppleAuthentication.isAvailableAsync().then(setApple, () => {});
  }, []);

  const attempt = async (proof: () => Promise<Parameters<typeof tradeForToken>[0] | null>) => {
    setBusy(true);
    setError(null);
    try {
      const p = await proof();
      if (p) await signIn(await tradeForToken(p));
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  };

  const withApple = () =>
    attempt(async () => {
      try {
        const c = await AppleAuthentication.signInAsync({
          requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
        });
        if (!c.identityToken) throw new Error("Apple didn't finish signing you in. Please try again.");
        const name = [c.fullName?.givenName, c.fullName?.familyName].filter(Boolean).join(" ");
        return { provider: "apple", idToken: c.identityToken, code: c.authorizationCode, name: name || null };
      } catch (err) {
        if ((err as { code?: string }).code === "ERR_REQUEST_CANCELED") return null;
        throw err;
      }
    });
  const withGoogle = () =>
    attempt(async () => {
      const idToken = await googleIdToken();
      return idToken ? { provider: "google", idToken } : null;
    });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.bg, padding: 24, justifyContent: "center" }}>
      <View style={{ gap: 16, width: "100%", maxWidth: 420, alignSelf: "center" }}>
        <T kind="title" style={{ fontSize: 40, lineHeight: 46 }}>
          {APP_NAME}
        </T>
        <T kind="muted" style={{ marginBottom: 16 }}>
          The reading journal you talk to. Say what you thought, watch your shelf fill up, and find out what kind of reader you are.
        </T>
        {apple ? (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
            cornerRadius={12}
            style={{ height: 50, opacity: busy ? 0.55 : 1 }}
            onPress={() => !busy && withApple()}
          />
        ) : null}
        {googleAvailable ? <Button label="Sign in with Google" tone="primary" busy={busy} onPress={withGoogle} /> : null}
        <Problem>{error}</Problem>
        <Button label="Privacy" tone="quiet" onPress={() => Linking.openURL(`${SERVER}/privacy`)} />
      </View>
    </SafeAreaView>
  );
}
