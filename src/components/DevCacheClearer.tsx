"use client";

import { useEffect } from "react";

/**
 * Development-only: clears all browser caches when the tab is closed.
 * Rendered only when NODE_ENV === "development".
 */
export default function DevCacheClearer() {
  useEffect(() => {
    const clear = () => {
      sessionStorage.clear();
      localStorage.clear();
      if ("caches" in window) {
        caches.keys().then((keys) => keys.forEach((key) => caches.delete(key)));
      }
    };

    window.addEventListener("beforeunload", clear);
    return () => window.removeEventListener("beforeunload", clear);
  }, []);

  return null;
}
