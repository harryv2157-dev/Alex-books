"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

const typing = () => {
  const el = document.activeElement;
  return el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
};

// The page itself never scrolls; <body> scrolls inside it, so iPhones can't leave the tab bar stranded mid-screen.
// That means looking after two things the browser normally does: where each screen was scrolled to, and
// settling the view after the keyboard closes.
export default function ScrollKeeper() {
  const path = usePathname();
  const spots = useRef(new Map<string, number>());
  const here = useRef(path);
  const wentBack = useRef(false);

  useEffect(() => {
    const body = document.body;
    const remember = () => spots.current.set(here.current, body.scrollTop);
    const back = () => {
      wentBack.current = true;
    };
    let timer = 0;
    const settle = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        const view = window.visualViewport;
        if (typing() || (view && view.scale > 1.01)) return;
        if (window.scrollY || (view && view.offsetTop > 0)) {
          window.scrollTo(0, 1);
          window.scrollTo(0, 0);
        }
      }, 150);
    };
    body.addEventListener("scroll", remember, { passive: true });
    window.addEventListener("popstate", back);
    document.addEventListener("focusout", settle);
    document.addEventListener("visibilitychange", settle);
    window.addEventListener("pageshow", settle);
    window.visualViewport?.addEventListener("resize", settle);
    window.visualViewport?.addEventListener("scroll", settle);
    return () => {
      clearTimeout(timer);
      body.removeEventListener("scroll", remember);
      window.removeEventListener("popstate", back);
      document.removeEventListener("focusout", settle);
      document.removeEventListener("visibilitychange", settle);
      window.removeEventListener("pageshow", settle);
      window.visualViewport?.removeEventListener("resize", settle);
      window.visualViewport?.removeEventListener("scroll", settle);
    };
  }, []);

  useLayoutEffect(() => {
    if (here.current === path) return;
    const to = wentBack.current ? (spots.current.get(path) ?? 0) : 0;
    here.current = path;
    wentBack.current = false;
    // Keep trying for a moment: a screen can't scroll that far until its content has arrived.
    const body = document.body;
    const until = performance.now() + 1500;
    let frame = 0;
    const stop = () => cancelAnimationFrame(frame);
    const go = () => {
      body.scrollTo(0, to);
      if (Math.abs(body.scrollTop - to) > 1 && performance.now() < until) frame = requestAnimationFrame(go);
    };
    go();
    if (!to) frame = requestAnimationFrame(go);
    window.addEventListener("touchstart", stop, { passive: true });
    window.addEventListener("wheel", stop, { passive: true });
    return () => {
      stop();
      window.removeEventListener("touchstart", stop);
      window.removeEventListener("wheel", stop);
    };
  }, [path]);

  return null;
}
