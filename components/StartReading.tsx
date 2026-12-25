"use client";

import { useTransition } from "react";
import { startReading } from "@/app/actions";

export default function StartReading({ bookId }: { bookId: number }) {
  const [pending, start] = useTransition();
  return (
    <section className="card stack">
      <p>Saved for later. Ready to open it?</p>
      <button className="btn btn-primary" disabled={pending} onClick={() => start(() => startReading(bookId))}>
        {pending ? "Putting it on your shelf…" : "Start reading"}
      </button>
    </section>
  );
}
