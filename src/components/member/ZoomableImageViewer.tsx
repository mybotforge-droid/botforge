"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type TouchList as ReactTouchList,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";

const MIN_SCALE = 1;
const MAX_SCALE = 6;

function touchDistance(touches: ReactTouchList): number {
  if (touches.length < 2) return 0;
  const dx = touches[0]!.clientX - touches[1]!.clientX;
  const dy = touches[0]!.clientY - touches[1]!.clientY;
  return Math.hypot(dx, dy);
}

type Props = {
  open: boolean;
  onClose: () => void;
  src: string;
  alt: string;
};

export function ZoomableImageViewer({ open, onClose, src, alt }: Props) {
  const [mounted, setMounted] = useState(false);
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const viewportRef = useRef<HTMLDivElement>(null);
  const pinchRef = useRef<{ dist: number; scale: number } | null>(null);
  const panRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    setScale(1);
    setPos({ x: 0, y: 0 });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const clampScale = useCallback((s: number) => {
    return Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));
  }, []);

  const bumpScale = useCallback(
    (delta: number) => {
      setScale((s) => {
        const next = clampScale(s + delta);
        if (next <= MIN_SCALE) setPos({ x: 0, y: 0 });
        return next;
      });
    },
    [clampScale],
  );

  const onWheel = useCallback(
    (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.08 : 1 / 1.08;
      setScale((s) => {
        const next = clampScale(s * factor);
        if (next <= MIN_SCALE) setPos({ x: 0, y: 0 });
        return next;
      });
    },
    [clampScale],
  );

  useEffect(() => {
    const el = viewportRef.current;
    if (!open || !el) return;
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [open, onWheel]);

  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      pinchRef.current = {
        dist: touchDistance(e.touches),
        scale,
      };
      panRef.current = null;
    } else if (e.touches.length === 1 && scale > MIN_SCALE) {
      const t = e.touches[0]!;
      panRef.current = {
        pointerId: t.identifier,
        startX: t.clientX,
        startY: t.clientY,
        originX: pos.x,
        originY: pos.y,
      };
    }
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchRef.current) {
      e.preventDefault();
      const dist = touchDistance(e.touches);
      if (dist <= 0) return;
      const ratio = dist / pinchRef.current.dist;
      setScale(clampScale(pinchRef.current.scale * ratio));
    } else if (e.touches.length === 1 && panRef.current && scale > MIN_SCALE) {
      const t = e.touches[0]!;
      if (t.identifier !== panRef.current.pointerId) return;
      e.preventDefault();
      const dx = t.clientX - panRef.current.startX;
      const dy = t.clientY - panRef.current.startY;
      setPos({
        x: panRef.current.originX + dx,
        y: panRef.current.originY + dy,
      });
    }
  };

  const onTouchEnd = () => {
    pinchRef.current = null;
    panRef.current = null;
    setScale((s) => {
      if (s <= MIN_SCALE) setPos({ x: 0, y: 0 });
      return s;
    });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (scale <= MIN_SCALE || e.pointerType === "touch") return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    panRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: pos.x,
      originY: pos.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!panRef.current || panRef.current.pointerId !== e.pointerId) return;
    if (scale <= MIN_SCALE) return;
    const dx = e.clientX - panRef.current.startX;
    const dy = e.clientY - panRef.current.startY;
    setPos({
      x: panRef.current.originX + dx,
      y: panRef.current.originY + dy,
    });
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (panRef.current?.pointerId === e.pointerId) panRef.current = null;
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[200] flex flex-col bg-black/95"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal
          aria-label={alt}
        >
          <header className="flex shrink-0 items-center justify-between gap-3 px-4 py-3 text-white">
            <p className="truncate text-sm text-white/80">
              Pinch or scroll to zoom · drag to pan
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => bumpScale(-0.35)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                aria-label="Zoom out"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => bumpScale(0.35)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                aria-label="Zoom in"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                aria-label="Close viewer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </header>

          <div
            ref={viewportRef}
            className={cn(
              "relative min-h-0 flex-1 touch-none select-none overflow-hidden",
              scale > MIN_SCALE ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in",
            )}
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
            onTouchCancel={onTouchEnd}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onClick={(e) => {
              if (scale <= MIN_SCALE && e.target === e.currentTarget) bumpScale(0.5);
            }}
          >
            <div
              className="absolute left-1/2 top-1/2 will-change-transform"
              style={{
                transform: `translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px)) scale(${scale})`,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={alt}
                draggable={false}
                className="max-h-[85vh] max-w-[min(100%,42rem)] object-contain"
              />
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}