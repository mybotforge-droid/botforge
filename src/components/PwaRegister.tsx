"use client";

import { useEffect } from "react";

/**
 * Registers the BOTFORGE service worker for installable PWA (HTTPS or localhost).
 */
export function PwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV === "development") {
      // Avoid SW fighting Turbopack HMR during local dev.
      return;
    }
    void navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then((reg) => {
        reg.addEventListener("updatefound", () => {
          const next = reg.installing;
          if (!next) return;
          next.addEventListener("statechange", () => {
            if (
              next.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              void reg.update();
            }
          });
        });
      });
  }, []);

  return null;
}
