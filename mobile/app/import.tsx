import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { useState } from "react";
import { call, message } from "../src/api";
import { Button, Card, Page, Problem, T } from "../src/ui";

export default function Import() {
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (kind: "goodreads" | "kindle") => {
    setError(null);
    setDone(null);
    try {
      // Phones label CSV files inconsistently, so accept anything and let the server check it.
      const picked = await DocumentPicker.getDocumentAsync({ type: "*/*", copyToCacheDirectory: true });
      if (picked.canceled) return;
      const [asset] = picked.assets;
      if ((asset.size ?? 0) > 3_800_000) return setError("That file is too big to import (over 3.8 MB).");
      setBusy(kind);
      const res = await call("importFile", kind, await new File(asset.uri).text());
      if (res.ok) {
        setDone(`Added ${res.added} book${res.added === 1 ? "" : "s"}${res.matched ? `, found ${res.matched} already here` : ""}${kind === "kindle" ? `, saved ${res.highlights} new highlights` : ""}.`);
      } else setError(res.error);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Page>
      {done ? <T kind="bold">{done}</T> : null}
      <Problem>{error}</Problem>
      <Card>
        <T kind="heading">Goodreads or StoryGraph</T>
        <T kind="muted">
          On the Goodreads website, open My Books, then Import and export, and choose Export Library. In StoryGraph, it’s under Manage Account. Save the CSV
          file to your phone and pick it here.
        </T>
        <Button label="Choose file" busy={busy === "goodreads"} disabled={busy !== null} onPress={() => run("goodreads")} />
      </Card>
      <Card>
        <T kind="heading">Kindle highlights</T>
        <T kind="muted">
          Plug your Kindle into a computer, copy My Clippings.txt from its documents folder to your phone, and pick it here. New books go in as finished.
        </T>
        <Button label="Choose file" busy={busy === "kindle"} disabled={busy !== null} onPress={() => run("kindle")} />
      </Card>
    </Page>
  );
}
