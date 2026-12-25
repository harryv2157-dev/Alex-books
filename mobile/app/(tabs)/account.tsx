import { File, Paths } from "expo-file-system";
import { router } from "expo-router";
import * as Sharing from "expo-sharing";
import { useState } from "react";
import { Alert, Linking, Switch } from "react-native";
import { SERVER, authHeaders, call, message } from "../../src/api";
import { googleSignOut } from "../../src/google";
import { useSession } from "../../src/session";
import { Button, Card, Loading, Page, Problem, Row, T, color } from "../../src/ui";
import { useLoad } from "../../src/useLoad";

export default function Account() {
  const { data: me, setData, error: loadError } = useLoad(() => call("me"));
  const { signOut } = useSession();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"export" | "delete" | null>(null);

  const leave = async () => {
    await googleSignOut();
    await signOut();
  };
  if (!me) {
    return loadError ? (
      <Page>
        <Problem>{loadError}</Problem>
        <Button label="Sign out" onPress={leave} />
      </Page>
    ) : (
      <Loading />
    );
  }

  const work = async (kind: "export" | "delete", job: () => Promise<void>) => {
    setBusy(kind);
    setError(null);
    try {
      await job();
    } catch (err) {
      setError(message(err));
    }
    setBusy(null);
  };
  const exportAll = () =>
    work("export", async () => {
      const file = new File(Paths.cache, "my-library.json");
      if (file.exists) file.delete();
      await File.downloadFileAsync(`${SERVER}/api/export`, file, { headers: authHeaders() });
      await Sharing.shareAsync(file.uri, { mimeType: "application/json", dialogTitle: "Save your library" });
    });
  const remove = () =>
    Alert.alert("Delete your account?", "This removes your books, photos, notes and reviews straight away. It can't be undone.", [
      { text: "Keep my account", style: "cancel" },
      {
        text: "Delete everything",
        style: "destructive",
        onPress: () =>
          work("delete", async () => {
            await call("deleteAccount");
            await leave();
          }),
      },
    ]);
  const setAi = async (on: boolean) => {
    setData({ ...me, aiConsent: on });
    try {
      await call("setAiConsent", on);
    } catch (err) {
      setData(me);
      setError(message(err));
    }
  };

  return (
    <Page>
      <T kind="muted">Signed in as {me.email}</T>
      <Card>
        <Row style={{ justifyContent: "space-between" }}>
          <T style={{ flex: 1 }}>Let Claude read my notes to tidy, recap and suggest</T>
          <Switch value={me.aiConsent === true} onValueChange={setAi} trackColor={{ true: color.accent }} accessibilityLabel="Let Claude read my notes" />
        </Row>
        <T kind="small">When this is off, nothing you write is sent to Anthropic.</T>
      </Card>
      <Button label="Reading stats" onPress={() => router.push("/stats")} />
      <Button label="What to read next" onPress={() => router.push("/next")} />
      <Button label="Import books" onPress={() => router.push("/import")} />
      <Button label="Download everything" busy={busy === "export"} onPress={exportAll} />
      <Button label="Sign out" onPress={leave} />
      <Problem>{error}</Problem>
      <Button label="Delete my account" tone="danger" busy={busy === "delete"} onPress={remove} />
      <Button label="Privacy" tone="quiet" onPress={() => Linking.openURL(`${SERVER}/privacy`)} />
    </Page>
  );
}
