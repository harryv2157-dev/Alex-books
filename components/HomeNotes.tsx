"use client";

import { useState } from "react";
import { markAnnouncementRead } from "@/app/actions";
import type { Announcement } from "@/lib/announcements";
import LoveNote from "./LoveNote";
import NewsNote from "./NewsNote";

// Pop-ups on opening the app, one at a time: her love note first, then any "what's new" note.
export default function HomeNotes({
  loveNote,
  announcement,
}: {
  loveNote: { message: string; showInstall: boolean; unread: boolean } | null;
  announcement: Announcement | null;
}) {
  const [loveDone, setLoveDone] = useState(!loveNote);
  const [showNews, setShowNews] = useState(true);

  const closeNews = () => {
    setShowNews(false);
    if (announcement) markAnnouncementRead(announcement.key).catch(() => {});
  };

  return (
    <>
      {loveNote ? <LoveNote {...loveNote} onDone={() => setLoveDone(true)} /> : null}
      {loveDone && announcement && showNews ? (
        <NewsNote note={announcement} onClose={closeNews} />
      ) : null}
    </>
  );
}
