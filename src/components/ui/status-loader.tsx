"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import {
  PlayfulSkin,
  QuietSkin,
  WarmSkin,
  type Motion,
} from "@/components/ui/loader-utils/loader-skins";
import styles from "./status-loader.module.css";

/**
 * Status loader from [21st loader-in-card](https://21st.dev/@sarat-asymmetrica/components/loader/loader-in-card)
 * (Susegad UI sg-loader, MIT).
 */

export type StatusLoaderRegister = "quiet" | "warm" | "playful";

const STRINGS = {
  loading: {
    quiet: "Loading",
    warm: "Loading",
    playful: "Loading",
  },
} as const;

function loaderText({
  label = "",
  text = "",
  register = "warm" as StatusLoaderRegister,
}: {
  label?: string;
  text?: string;
  register?: StatusLoaderRegister;
}) {
  const own = (label || text || "").trim();
  return own || STRINGS.loading[register] || STRINGS.loading.warm;
}

export type StatusLoaderProps = {
  label?: string;
  register?: StatusLoaderRegister;
  children?: React.ReactNode;
  className?: string;
};

export function StatusLoader({
  label = "",
  register = "warm",
  children,
  className,
}: StatusLoaderProps) {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [liveText, setLiveText] = React.useState("");

  const ownText = typeof children === "string" ? children.trim() : "";
  const text = loaderText({ label, text: ownText, register });

  const textRef = React.useRef(text);
  textRef.current = text;
  const announcedRef = React.useRef(false);

  React.useEffect(() => {
    const t = window.setTimeout(() => {
      setLiveText(textRef.current);
      announcedRef.current = true;
    }, 120);
    return () => window.clearTimeout(t);
  }, []);

  React.useEffect(() => {
    if (announcedRef.current) setLiveText(text);
  }, [text]);

  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const motion: Motion = reducedMotion ? "still" : "ambient";
  const Skin =
    register === "quiet"
      ? QuietSkin
      : register === "playful"
        ? PlayfulSkin
        : WarmSkin;

  return (
    <div
      ref={hostRef}
      data-skin={register}
      className={cn(styles.root, className)}
    >
      <Skin motion={motion} visible />
      <span className={styles.text} aria-hidden="true">
        {text}
      </span>
      <span className={styles.live} role="status">
        {liveText}
      </span>
    </div>
  );
}

export default StatusLoader;