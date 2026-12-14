"use client";

import Image from "next/image";
import { useEffect, useRef, type ReactNode } from "react";
import Matter from "matter-js";

export type PhysicsTagItem = {
  id: string;
  label: string;
  /** Bot / tag avatar (optional — label-only pill when omitted). */
  imageUrl?: string;
  className?: string;
};

export type PhysicsTagsProps = {
  items: PhysicsTagItem[];
  tagClassName?: string;
  gravity?: number;
  bounce?: number;
  className?: string;
  onItemClick?: (item: PhysicsTagItem) => void;
  children?: ReactNode;
};

/** Tags that fall and can be dragged (matter.js). Reduced motion: static row. */
export function PhysicsTags({
  items,
  tagClassName = "flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3.5 text-sm font-semibold text-[#17233d] shadow-sm ring-1 ring-[#dbe5f2]",
  gravity = 1,
  bounce = 0.35,
  className = "",
  onItemClick,
  children,
}: PhysicsTagsProps) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = box.current;
    if (!host) return;
    const els = [...host.querySelectorAll<HTMLElement>("[data-tag]")];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      host.dataset.still = "";
      return;
    }
    const { Engine, Bodies, Composite, Body, Mouse, MouseConstraint, Sleeping } =
      Matter;
    const engine = Engine.create({
      gravity: { x: 0, y: gravity, scale: 0.001 },
      enableSleeping: true,
    });
    let bodies: Matter.Body[] = [];
    let walls: Matter.Body[] = [];
    let solids: Matter.Body[] = [];
    let sizes: [number, number][] = [];
    let raf = 0;
    let started = false;
    let visible = false;
    let running = false;
    let last = 0;
    let acc = 0;
    let dropPhase = true;
    let dropStartedAt = 0;

    const bodyRadius = (index: number) => {
      const [bw, bh] = sizes[index] ?? [48, 32];
      return Math.hypot(bw, bh) / 2 + 8;
    };

    const clampBodies = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        const r = bodyRadius(i);
        let x = b.position.x;
        let y = b.position.y;
        const nx = Math.max(r, Math.min(w - r, x));
        let ny = Math.min(h - r, y);
        if (!dropPhase) {
          ny = Math.max(r, ny);
        }
        if (nx === x && ny === y) continue;
        Body.setPosition(b, { x: nx, y: ny });
        Body.setVelocity(b, {
          x: nx !== x ? b.velocity.x * 0.25 : b.velocity.x,
          y: ny !== y ? b.velocity.y * 0.25 : b.velocity.y,
        });
      }
    };

    const build = () => {
      Composite.clear(engine.world, false);
      const w = host.clientWidth;
      const h = host.clientHeight;
      const t = 200;
      walls = [
        Bodies.rectangle(w / 2, h + t / 2, w * 3, t, { isStatic: true }),
        Bodies.rectangle(-t / 2, h / 2, t, h * 4, { isStatic: true }),
        Bodies.rectangle(w + t / 2, h / 2, t, h * 4, { isStatic: true }),
      ];
      sizes = els.map((el) => [el.offsetWidth, el.offsetHeight]);
      bodies = els.map((el, i) => {
        const [bw, bh] = sizes[i];
        const x = bw / 2 + Math.random() * Math.max(1, w - bw);
        const y = -bh - i * (bh * 0.9) - Math.random() * 80;
        const body = Bodies.rectangle(x, y, bw, bh, {
          chamfer: { radius: bh / 2 },
          restitution: bounce,
          friction: 0.3,
          frictionAir: 0.012,
          density: 0.002,
        });
        Body.setAngle(body, (Math.random() - 0.5) * 0.8);
        return body;
      });
      Composite.add(engine.world, [...walls, ...bodies]);
      placeSolids();
    };

    const placeSolids = () => {
      if (solids.length) Composite.remove(engine.world, solids);
      solids = [...host.querySelectorAll<HTMLElement>("[data-solid]")]
        .map((el) => {
          let x = 0;
          let y = 0;
          for (
            let n: HTMLElement | null = el;
            n && n !== host;
            n = n.offsetParent as HTMLElement | null
          ) {
            x += n.offsetLeft;
            y += n.offsetTop;
          }
          return { x, y, w: el.offsetWidth, h: el.offsetHeight };
        })
        .filter((r) => r.w && r.h)
        .map((r) =>
          Bodies.rectangle(r.x + r.w / 2, r.y + r.h / 2, r.w, r.h, {
            isStatic: true,
            friction: 0.4,
            chamfer: { radius: Math.min(r.w, r.h) * 0.12 },
          }),
        );
      Composite.add(engine.world, solids);
    };

    let mouse: Matter.Mouse | null = null;
    if (window.matchMedia("(pointer: fine)").matches) {
      mouse = Mouse.create(host);
      const m = mouse as Matter.Mouse & { mousewheel?: EventListener };
      if (m.mousewheel) {
        host.removeEventListener("wheel", m.mousewheel);
        host.removeEventListener("mousewheel", m.mousewheel);
        host.removeEventListener("DOMMouseScroll", m.mousewheel);
      }
    }

    const STEP = 1000 / 60;
    const tick = (now: number) => {
      if (!visible) {
        running = false;
        return;
      }
      acc = Math.min(acc + (now - last), STEP * 4);
      last = now;
      while (acc >= STEP) {
        Engine.update(engine, STEP);
        if (dropPhase) {
          const allInside = bodies.every(
            (b, i) => b.position.y >= bodyRadius(i) * 0.85,
          );
          if (allInside || performance.now() - dropStartedAt > 5000) {
            dropPhase = false;
          }
        }
        clampBodies();
        acc -= STEP;
      }
      bodies.forEach((b, i) => {
        const [bw, bh] = sizes[i];
        els[i].style.transform = `translate(${b.position.x - bw / 2}px, ${b.position.y - bh / 2}px) rotate(${b.angle}rad)`;
      });
      const held = mouse && mouse.button !== -1;
      if (!held && bodies.every((b) => b.isSleeping)) running = false;
      else raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!started || running || !visible) return;
      running = true;
      last = performance.now();
      acc = 0;
      raf = requestAnimationFrame(tick);
    };
    const stir = () => {
      bodies.forEach((b) => Sleeping.set(b, false));
      wake();
    };

    const start = () => {
      if (started) return;
      started = true;
      dropPhase = true;
      dropStartedAt = performance.now();
      build();
      if (mouse) {
        Composite.add(
          engine.world,
          MouseConstraint.create(engine, {
            mouse,
            constraint: { stiffness: 0.2, render: { visible: false } },
          }),
        );
      }
      host.dataset.live = "";
      wake();
    };

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible && !started) start();
        else wake();
      },
      { threshold: 0.2 },
    );
    io.observe(host);

    const ro = new ResizeObserver(() => {
      if (!started) return;
      const w = host.clientWidth;
      const h = host.clientHeight;
      Body.setPosition(walls[0], { x: w / 2, y: h + 100 });
      Body.setPosition(walls[2], { x: w + 100, y: h / 2 });
      placeSolids();
      stir();
      clampBodies();
    });
    ro.observe(host);

    let alive = true;
    document.fonts?.ready.then(() => {
      if (!alive || !started) return;
      placeSolids();
      stir();
    });
    if (mouse) {
      host.addEventListener("pointerdown", stir);
      host.addEventListener("pointermove", wake);
    }

    return () => {
      alive = false;
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
      host.removeEventListener("pointerdown", stir);
      host.removeEventListener("pointermove", wake);
      Engine.clear(engine);
      if (mouse) Mouse.clearSourceEvents(mouse);
    };
  }, [items, gravity, bounce]);

  return (
    <div
      ref={box}
      className={`group relative overflow-hidden select-none ${className}`}
    >
      {children}
      <ul className="contents">
        {items.map((item, i) => (
          <li
            key={item.id}
            data-tag
            data-item-id={item.id}
            role={onItemClick ? "button" : undefined}
            tabIndex={onItemClick ? 0 : undefined}
            onClick={() => onItemClick?.(item)}
            onKeyDown={(e) => {
              if (!onItemClick) return;
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onItemClick(item);
              }
            }}
            className={`absolute top-0 left-0 cursor-grab opacity-0 will-change-transform group-data-[live]:opacity-100 group-data-[still]:static group-data-[still]:m-1 group-data-[still]:inline-flex group-data-[still]:opacity-100 active:cursor-grabbing ${tagClassName} ${item.className ?? ""}`}
          >
            {item.imageUrl ? (
              <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full bg-white ring-1 ring-black/5">
                <Image
                  src={item.imageUrl}
                  alt=""
                  fill
                  className="object-contain p-0.5"
                  sizes="36px"
                />
              </span>
            ) : null}
            <span className="max-w-[8.5rem] truncate whitespace-nowrap">
              {item.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}