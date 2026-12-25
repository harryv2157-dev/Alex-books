"use client";

import { useEffect, useRef, useState } from "react";

type Detector = { detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]> };
type DetectorClass = { new (opts: { formats: string[] }): Detector; getSupportedFormats(): Promise<string[]> };
const detectorClass = () => (window as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector;

// Reads the ISBN barcode on the back of a book. Only offered where the browser can do it (Chrome on Android).
export default function BarcodeScanner({ onFound }: { onFound: (isbn: string) => void }) {
  const [supported, setSupported] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const found = useRef(onFound);
  found.current = onFound;

  useEffect(() => {
    detectorClass()
      ?.getSupportedFormats()
      .then((f) => setSupported(f.includes("ean_13")))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!open) return;
    let live = true;
    let stream: MediaStream | null = null;
    let timer = 0;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (!live || !video.current) return stream.getTracks().forEach((t) => t.stop());
        video.current.srcObject = stream;
        await video.current.play();
        const detector = new (detectorClass()!)({ formats: ["ean_13"] });
        const look = async () => {
          if (!live || !video.current) return;
          const codes = await detector.detect(video.current).catch(() => []);
          const isbn = codes.map((c) => c.rawValue).find((v) => /^97[89]\d{10}$/.test(v));
          if (isbn && live) {
            found.current(isbn);
            setOpen(false);
          } else if (live) timer = window.setTimeout(look, 250);
        };
        look();
      } catch {
        if (live) {
          setError("The camera couldn't start. Allow camera access for this site, or type the title instead.");
          setOpen(false);
        }
      }
    })();
    return () => {
      live = false;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [open]);

  if (!supported) return null;
  return (
    <>
      <button
        type="button"
        className="btn"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        Scan the barcode
      </button>
      {error ? <p className="error small">{error}</p> : null}
      {open ? (
        <div className="overlay scanner" role="dialog" aria-modal="true" aria-label="Scan a barcode">
          <video ref={video} playsInline muted />
          <p>Point at the barcode on the back cover</p>
          <button className="btn" onClick={() => setOpen(false)}>
            Cancel
          </button>
        </div>
      ) : null}
    </>
  );
}
