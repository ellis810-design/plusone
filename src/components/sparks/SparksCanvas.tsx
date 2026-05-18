"use client";

// Lightweight ambient sparks layer used in the (app) layout as the
// global background. When a page-scoped ProfilePhysics engine mounts,
// it acquires the ambient lock via AmbientContext and this layer
// pauses itself to avoid running two engines in parallel.

import { useEffect, useRef } from "react";
import { useAmbient } from "./AmbientContext";

export type SparksMode = "ambient" | "profile";

interface SparksCanvasProps {
  count: number;
  mode?: SparksMode;
  boosted?: boolean;
  className?: string;
}

// Hard cap so a user with 50k sparks does not melt their phone.
// Day-2 will tune this with FPS-adaptive throttling.
const PARTICLE_CAP = 220;

export default function SparksCanvas({
  count,
  mode = "ambient",
  boosted = false,
  className,
}: SparksCanvasProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<unknown>(null);
  const { paused } = useAmbient();

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || paused) return;

    let cancelled = false;
    let cleanup: (() => void) | null = null;

    (async () => {
      const Matter = await import("matter-js");
      if (cancelled || !wrap) return;

      const w = wrap.clientWidth;
      const h = wrap.clientHeight;

      const engine = Matter.Engine.create({
        gravity: { x: 0, y: mode === "profile" ? 0.18 : 0.02 },
      });
      engineRef.current = engine;

      const render = Matter.Render.create({
        element: wrap,
        engine,
        options: {
          width: w,
          height: h,
          background: "transparent",
          wireframes: false,
          pixelRatio: window.devicePixelRatio || 1,
        },
      });

      // Soft walls so particles drift instead of disappearing
      const wallOpts = {
        isStatic: true,
        render: { visible: false },
      } as const;
      const walls = [
        Matter.Bodies.rectangle(w / 2, -10, w, 20, wallOpts),
        Matter.Bodies.rectangle(w / 2, h + 10, w, 20, wallOpts),
        Matter.Bodies.rectangle(-10, h / 2, 20, h, wallOpts),
        Matter.Bodies.rectangle(w + 10, h / 2, 20, h, wallOpts),
      ];
      Matter.World.add(engine.world, walls);

      const n = Math.min(Math.max(count, 0), PARTICLE_CAP);
      const baseColor = "#F5C242";        // spark gold
      const boostColor = "#FDE68A";       // brighter for boosted
      const color = boosted ? boostColor : baseColor;

      const particles = Array.from({ length: n }, () => {
        const radius = (boosted ? 2.2 : 1.6) + Math.random() * 1.2;
        const body = Matter.Bodies.circle(
          Math.random() * w,
          Math.random() * h,
          radius,
          {
            restitution: 0.85,
            friction: 0.002,
            frictionAir: mode === "profile" ? 0.012 : 0.02,
            render: {
              fillStyle: color,
              // Per-body opacity halved so the ambient layer reads as
              // a faint glow behind text rather than competing with it.
              opacity: 0.4,
            },
          }
        );
        Matter.Body.setVelocity(body, {
          x: (Math.random() - 0.5) * 1.2,
          y: (Math.random() - 0.5) * 1.2,
        });
        return body;
      });
      Matter.World.add(engine.world, particles);

      const runner = Matter.Runner.create();
      Matter.Runner.run(runner, engine);
      Matter.Render.run(render);

      const handleResize = () => {
        if (!wrap) return;
        const nw = wrap.clientWidth;
        const nh = wrap.clientHeight;
        render.canvas.width = nw * (window.devicePixelRatio || 1);
        render.canvas.height = nh * (window.devicePixelRatio || 1);
        render.canvas.style.width = `${nw}px`;
        render.canvas.style.height = `${nh}px`;
        render.options.width = nw;
        render.options.height = nh;
      };
      window.addEventListener("resize", handleResize);

      cleanup = () => {
        window.removeEventListener("resize", handleResize);
        Matter.Render.stop(render);
        Matter.Runner.stop(runner);
        Matter.World.clear(engine.world, false);
        Matter.Engine.clear(engine);
        render.canvas.remove();
        render.textures = {};
      };
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [count, mode, boosted, paused]);

  if (paused) return null;

  return (
    <div
      ref={wrapRef}
      className={className}
      style={{
        position: mode === "ambient" ? "fixed" : "absolute",
        inset: 0,
        zIndex: 0,
        pointerEvents: "none",
        overflow: "hidden",
        // Wrapper-level dim so the ambient sparks always sit behind
        // foreground text without us having to fight per-pixel alpha.
        opacity: 0.55,
      }}
    />
  );
}
