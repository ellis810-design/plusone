"use client";

// ProfilePhysics — the profile-scoped matter.js engine, canvas, and
// per-frame render loop. Provides a context that <SparksJar/> and
// <EndorsementBadges/> use to register themselves as physics bodies
// anchored to their DOM positions.
//
// Behaviour:
//   * On mount, spawn `sparksCount` (capped) spark bodies in the upper
//     viewport with no gravity → they drift.
//   * On mount, spawn graces/aura/echoes badge bodies in a registered
//     constellation zone (if registered).
//   * As the user scrolls past `jarActivateRatio` of page height,
//     downward gravity ramps up → sparks fall toward the jar.
//   * The jar registers a sensor body at its DOM position. Sparks that
//     touch the sensor are flagged absorbed (fade + removed). Absorbed
//     count drives the jar's fill viz via context.
//   * Badges live in their own zone; when that zone enters the viewport,
//     in-zone gravity activates and they settle on the zone floor.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import {
  cappedCount,
  isBadge,
  isJarSensor,
  isSpark,
  makeBadgeOpts,
  makeSparkOpts,
  SPARK_CAP,
  SPARK_CAP_BOOSTED,
  type TaggedBody,
} from "./physics";
import { renderBadge, renderSpark } from "./render";
import { FpsSampler, prefersReducedMotion } from "./perf";
import { useAmbient } from "./AmbientContext";
import { SPARKS_JAR_CAPACITY } from "@/lib/constants";

type Rect = { x: number; y: number; w: number; h: number };

interface ProfilePhysicsContextValue {
  registerJar: (el: HTMLElement | null) => void;
  registerBadgeZone: (el: HTMLElement | null) => void;
  jarFillRatio: number;       // 0..1 — visual fill of the jar (capped by capacity)
  jarTargetRatio: number;     // 0..1 — final fill once sparks finish pouring
  badgeCounts: { graces: number; aura: number; echoes: number };
}

const noopContext: ProfilePhysicsContextValue = {
  registerJar: () => {},
  registerBadgeZone: () => {},
  jarFillRatio: 0,
  jarTargetRatio: 0,
  badgeCounts: { graces: 0, aura: 0, echoes: 0 },
};

const Ctx = createContext<ProfilePhysicsContextValue>(noopContext);

export function useProfilePhysics() {
  return useContext(Ctx);
}

export interface ProfilePhysicsProps {
  sparksCount: number;
  graces: number;
  aura: number;
  echoes: number;
  boosted?: boolean;
  children: ReactNode;
}

export default function ProfilePhysics({
  sparksCount,
  graces,
  aura,
  echoes,
  boosted = false,
  children,
}: ProfilePhysicsProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const jarRef = useRef<HTMLElement | null>(null);
  const badgeZoneRef = useRef<HTMLElement | null>(null);
  const { acquire } = useAmbient();

  const [jarFillRatio, setJarFillRatio] = useState(0);

  // Hold the ambient lock for the lifetime of this provider so the
  // global SparksCanvas pauses while we're mounted.
  useEffect(() => acquire(), [acquire]);

  const registerJar = useCallback((el: HTMLElement | null) => {
    jarRef.current = el;
  }, []);
  const registerBadgeZone = useCallback((el: HTMLElement | null) => {
    badgeZoneRef.current = el;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let cleanup: (() => void) | null = null;
    const reduced = prefersReducedMotion();

    (async () => {
      const Matter = await import("matter-js");
      if (cancelled || !canvas) return;

      const dpr = window.devicePixelRatio || 1;
      const setSize = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
      };
      setSize();
      const ctx2d = canvas.getContext("2d");
      if (!ctx2d) return;
      ctx2d.scale(dpr, dpr);

      // All physics bodies live in PAGE coordinates (0..pageHeight),
      // not viewport coords. On render we apply ctx.translate(0, -scrollY)
      // so they appear at the correct viewport position. DOM rects come
      // from getBoundingClientRect (viewport-relative) so we add scrollY
      // to put them into page space.
      const pageY = (vpY: number) => vpY + window.scrollY;

      // Gravity is ALWAYS zero on the engine. Down-pull is applied as
      // per-body force, so sparks (scroll-driven) and badges (zone-driven)
      // can move independently.
      const engine = Matter.Engine.create({
        gravity: { x: 0, y: 0, scale: 0 },
      });

      // Soft walls keep particles inside the PAGE bounds. Thick (80px)
      // so a fast body can't tunnel through in a single physics step.
      const wallOpts = {
        isStatic: true,
        render: { visible: false },
        plugin: { data: { kind: "wall" } },
      } as const;
      const WALL_T = 80;
      const w0 = window.innerWidth;
      const pageH0 = Math.max(
        window.innerHeight,
        document.documentElement.scrollHeight
      );
      const walls = [
        Matter.Bodies.rectangle(w0 / 2, -WALL_T / 2, w0 + 160, WALL_T, wallOpts),
        Matter.Bodies.rectangle(w0 / 2, pageH0 + WALL_T / 2, w0 + 160, WALL_T, wallOpts),
        Matter.Bodies.rectangle(-WALL_T / 2, pageH0 / 2, WALL_T, pageH0 + 160, wallOpts),
        Matter.Bodies.rectangle(w0 + WALL_T / 2, pageH0 / 2, WALL_T, pageH0 + 160, wallOpts),
      ];
      Matter.World.add(engine.world, walls);

      // Sparks — spawn across the upper half of THE PAGE so on a tall
      // profile they fill the whole hero / about / pre-jar area.
      const visibleSparks = cappedCount(
        sparksCount,
        boosted ? SPARK_CAP_BOOSTED : SPARK_CAP
      );
      // Spawn inside a safe margin so sparks never start overlapping
      // the side walls — overlap caused Matter to eject them at high
      // velocity and tunnel out.
      const MARGIN = 16;
      const sparkSpawnH = Math.max(window.innerHeight, pageH0 * 0.5);
      const sparks: Matter.Body[] = [];
      for (let i = 0; i < visibleSparks; i++) {
        const opts = makeSparkOpts(boosted);
        const body = Matter.Bodies.circle(
          MARGIN + Math.random() * (w0 - MARGIN * 2),
          MARGIN + Math.random() * (sparkSpawnH - MARGIN * 2),
          opts.plugin.data.radius,
          opts
        );
        Matter.Body.setVelocity(body, {
          x: (Math.random() - 0.5) * 0.6,
          y: (Math.random() - 0.5) * 0.6,
        });
        sparks.push(body);
      }
      Matter.World.add(engine.world, sparks);

      // Jar sensor — wider catchment circle so sparks within ~36px get
      // counted as "fell in" without needing a perfect direct hit.
      const JAR_SENSOR_R = 38;
      const jarSensor = Matter.Bodies.circle(-9999, -9999, JAR_SENSOR_R, {
        isStatic: true,
        isSensor: true,
        plugin: { data: { kind: "jar-sensor" } },
        render: { visible: false },
      });
      Matter.World.add(engine.world, jarSensor);

      // Badge zone — registered after children mount. We'll spawn badges
      // lazily once the zone exists. Floor is created at a stable wide
      // size and just MOVED each frame; recreating vertices was unstable
      // and let badges tunnel through.
      const badgeFloor = Matter.Bodies.rectangle(-9999, -9999, 800, 14, {
        isStatic: true,
        plugin: { data: { kind: "floor" } },
        render: { visible: false },
      });
      Matter.World.add(engine.world, badgeFloor);

      // zoneRect arrives in PAGE coords (already translated).
      const badgesSpawned = { current: false };
      const spawnBadges = (zoneRect: Rect) => {
        if (badgesSpawned.current) return;
        badgesSpawned.current = true;
        const counts = { graces, aura, echoes };
        const kinds: ("badge-graces" | "badge-aura" | "badge-echoes")[] = [];
        for (let i = 0; i < cappedCount(counts.graces, 20); i++) kinds.push("badge-graces");
        for (let i = 0; i < cappedCount(counts.aura, 20); i++) kinds.push("badge-aura");
        for (let i = 0; i < cappedCount(counts.echoes, 20); i++) kinds.push("badge-echoes");
        for (const k of kinds) {
          const opts = makeBadgeOpts(k);
          const x = zoneRect.x + 24 + Math.random() * Math.max(40, zoneRect.w - 48);
          const y = zoneRect.y + 24 + Math.random() * (zoneRect.h * 0.45);
          const body = Matter.Bodies.circle(x, y, opts.plugin.data.radius, opts);
          Matter.Body.setVelocity(body, {
            x: (Math.random() - 0.5) * 1.2,
            y: (Math.random() - 0.5) * 0.8,
          });
          Matter.World.add(engine.world, body);
        }
      };

      // Collision: sparks absorbed by jar sensor.
      let absorbed = 0;
      // Target fill represents the user's REAL sparks_total against the
      // jar's capacity (1000 at tier 1). Amanda at 312 → target 0.312.
      // The visual fill ramps from 0 to target as the user scrolls and
      // sparks pour in — but never exceeds target, so the jar always
      // reflects how filled their actual sparks profile is.
      const targetFillRatio = Math.min(1, sparksCount / SPARKS_JAR_CAPACITY);
      // Pour boost: jar reaches its capped target by the time ~40% of
      // the visual sparks have absorbed, instead of waiting for every
      // single one. The remaining sparks pour in as ambience.
      const POUR_BOOST = 2.5;
      const updateFill = () => {
        const aliveUnabsorbed = engine.world.bodies.reduce((n, b) => {
          if (!isSpark(b)) return n;
          const d = (b as TaggedBody).plugin.data as Extract<
            TaggedBody["plugin"]["data"],
            { kind: "spark" }
          >;
          return n + (d.absorbedAt ? 0 : 1);
        }, 0);
        const denom = Math.max(1, absorbed + aliveUnabsorbed);
        const pourProgress = Math.min(1, (absorbed / denom) * POUR_BOOST);
        setJarFillRatio(Math.min(targetFillRatio, pourProgress * targetFillRatio));
      };
      Matter.Events.on(engine, "collisionStart", (evt) => {
        // Absorption only counts once the pour has started — otherwise
        // idle drifting sparks silently vanish into the jar before the
        // user ever scrolls, and the pour looks sparse.
        if (scrollState.pulling <= 0.12) return;
        for (const pair of evt.pairs) {
          const a = pair.bodyA;
          const b = pair.bodyB;
          const spark = isSpark(a) ? a : isSpark(b) ? b : null;
          const sensor = isJarSensor(a) ? a : isJarSensor(b) ? b : null;
          if (spark && sensor) {
            const data = (spark as TaggedBody).plugin.data as Extract<
              TaggedBody["plugin"]["data"],
              { kind: "spark" }
            >;
            if (!data.absorbedAt) {
              data.absorbedAt = performance.now();
              absorbed += 1;
              updateFill();
            }
          }
        }
      });

      // Scroll state — drives gravity ramp + jar position tracking.
      const scrollState = { pulling: 0 };
      const handleScroll = () => {
        const sy = window.scrollY;
        const max = Math.max(1, document.body.scrollHeight - window.innerHeight);
        scrollState.pulling = Math.min(1, sy / max);
      };
      window.addEventListener("scroll", handleScroll, { passive: true });

      const handleResize = () => {
        setSize();
        // Walls live in PAGE coords — reposition against the full page
        // height, not the viewport. (Using viewport height here used to
        // teleport the bottom wall mid-page, ejecting sparks below it.)
        const nw = window.innerWidth;
        const pageH = Math.max(
          window.innerHeight,
          document.documentElement.scrollHeight
        );
        Matter.Body.setPosition(walls[0], { x: nw / 2, y: -WALL_T / 2 });
        Matter.Body.setPosition(walls[1], { x: nw / 2, y: pageH + WALL_T / 2 });
        Matter.Body.setPosition(walls[2], { x: -WALL_T / 2, y: pageH / 2 });
        Matter.Body.setPosition(walls[3], { x: nw + WALL_T / 2, y: pageH / 2 });
      };
      window.addEventListener("resize", handleResize);

      const sampler = new FpsSampler();
      let rafId = 0;
      let lastFrame = performance.now();

      const loop = (now: number) => {
        if (cancelled) return;
        const dtRaw = now - lastFrame;
        lastFrame = now;
        // Cap at 16.667ms (single 60fps frame). When the tab is in
        // background we'd otherwise pass a huge dt and matter would
        // both warn and simulate badly.
        const dt = Math.min(16.667, Math.max(8, dtRaw));

        const scrollY = window.scrollY;

        // Track jar DOM position → matter body in PAGE coords.
        if (jarRef.current) {
          const r = jarRef.current.getBoundingClientRect();
          const jx = r.left + r.width / 2;
          const jy = pageY(r.top) + r.height * 0.18; // opening near top of visual
          Matter.Body.setPosition(jarSensor, { x: jx, y: jy });
        }

        // Track badge zone → spawn + move floor in PAGE coords.
        const zoneDom = badgeZoneRef.current?.getBoundingClientRect() ?? null;
        const zoneRect: Rect | null = zoneDom
          ? {
              x: zoneDom.left,
              y: pageY(zoneDom.top),
              w: zoneDom.width,
              h: zoneDom.height,
            }
          : null;
        // Inset the physics floor 18px inside the box bottom so badges
        // pile up WITHIN the zone instead of with their aura halos
        // bleeding past the rounded border.
        const FLOOR_INSET = 18;
        if (zoneRect) {
          if (!badgesSpawned.current && zoneRect.h > 50) spawnBadges(zoneRect);
          Matter.Body.setPosition(badgeFloor, {
            x: zoneRect.x + zoneRect.w / 2,
            y: zoneRect.y + zoneRect.h - FLOOR_INSET,
          });
        }

        // Scroll ramp drives spark down-force. Below 12% scrolled they
        // drift; past that, gravity ramps to a hard pull. Stronger
        // ceiling so the jar actually fills in a few seconds rather
        // than minutes.
        const ramp = Math.max(0, (scrollState.pulling - 0.12) / 0.5);
        const sparkDown = reduced ? 0 : Math.min(0.0024, ramp * 0.0024);

        // Zone visible when it's anywhere near the current viewport.
        // Compared in page coords against scrollY..(scrollY+vh).
        const vh = window.innerHeight;
        const zoneVisible =
          !!zoneRect &&
          zoneRect.y + zoneRect.h > scrollY - vh * 0.5 &&
          zoneRect.y < scrollY + vh * 1.5;

        const TERMINAL_V = 7;               // px/frame cap → ~420 px/s
        // Absorption rectangle covers the FULL jar interior (not just
        // the opening) so any spark that enters the jar's vertical band
        // is caught even if it slips past the opening at speed.
        const jx = jarSensor.position.x;
        const jy = jarSensor.position.y;
        const jarActive = !!jarRef.current;
        const JAR_INNER_HALF_W = 50;        // half-width matching SparksJar visual
        const JAR_INNER_TOP = jy - 8;       // jar opening is slightly above sensor
        const JAR_INNER_BOTTOM = jy + 150;  // catches anything that falls in
        // Homing target sits INSIDE the absorption rect (just below the
        // opening) so converging sparks are guaranteed to be caught
        // instead of hovering at an equilibrium above the mouth.
        const HOME_Y = jy + 30;
        const sparksToAbsorb: TaggedBody[] = [];

        for (const body of engine.world.bodies) {
          if (isSpark(body)) {
            const data = (body as TaggedBody).plugin.data as Extract<
              TaggedBody["plugin"]["data"],
              { kind: "spark" }
            >;
            if (data.absorbedAt) continue;

            if (sparkDown > 0) {
              if (jarActive) {
                // Home EVERY spark toward the jar mouth. Sparks above
                // ride gravity in with a sideways converge; sparks that
                // fell past or sit beside the jar are drawn back up and
                // in — so the whole field collectively ends up absorbed
                // instead of only the lucky ones above the opening.
                const ddx = jx - body.position.x;
                const ddy = HOME_Y - body.position.y;
                const dist = Math.hypot(ddx, ddy) || 1;
                const k = sparkDown * 1.4;
                Matter.Body.applyForce(body, body.position, {
                  x: (ddx / dist) * k,
                  // Mild global down-bias keeps the "falling" feel while
                  // the homing component dominates near/below the jar.
                  y: (ddy / dist) * k + sparkDown * 0.3,
                });
                // Damp near the mouth so sparks pour in rather than
                // slingshotting around the opening.
                if (dist < 120) {
                  Matter.Body.setVelocity(body, {
                    x: body.velocity.x * 0.92,
                    y: body.velocity.y * 0.94,
                  });
                }
              } else {
                Matter.Body.applyForce(body, body.position, { x: 0, y: sparkDown });
              }
            }

            // Terminal velocity — keeps sparks from tunneling through
            // walls/sensors at high speed.
            const vy = body.velocity.y;
            if (vy > TERMINAL_V) {
              Matter.Body.setVelocity(body, { x: body.velocity.x, y: TERMINAL_V });
            } else if (vy < -TERMINAL_V) {
              Matter.Body.setVelocity(body, { x: body.velocity.x, y: -TERMINAL_V });
            }
            const vx = body.velocity.x;
            if (Math.abs(vx) > TERMINAL_V) {
              Matter.Body.setVelocity(body, {
                x: TERMINAL_V * Math.sign(vx),
                y: body.velocity.y,
              });
            }

            // Rectangle absorption — full jar interior catches anything.
            // Only while the pour is active (sparkDown > 0); idle sparks
            // drifting through the jar's band should NOT be eaten.
            const dxAbs = Math.abs(body.position.x - jx);
            if (
              sparkDown > 0 &&
              dxAbs < JAR_INNER_HALF_W &&
              body.position.y > JAR_INNER_TOP &&
              body.position.y < JAR_INNER_BOTTOM
            ) {
              sparksToAbsorb.push(body as TaggedBody);
            }
            continue;
          }
          if (isBadge(body)) {
            // Badges only fall once their zone is on-screen, so they
            // congregate inside the constellation rather than wandering.
            if (zoneVisible) {
              Matter.Body.applyForce(
                body,
                body.position,
                {
                  x: (Math.random() - 0.5) * 0.00008,
                  y: 0.0008,
                }
              );
            } else {
              // Off-screen: damp velocity hard so they don't drift away.
              Matter.Body.setVelocity(body, {
                x: body.velocity.x * 0.92,
                y: body.velocity.y * 0.92,
              });
            }
          }
        }

        // Apply proximity absorptions (must happen OUTSIDE the body loop
        // so we don't mutate plugin.data mid-iteration).
        if (sparksToAbsorb.length > 0) {
          for (const spark of sparksToAbsorb) {
            const data = spark.plugin.data as Extract<
              TaggedBody["plugin"]["data"],
              { kind: "spark" }
            >;
            if (!data.absorbedAt) {
              data.absorbedAt = performance.now();
              absorbed += 1;
            }
          }
          updateFill();
        }

        Matter.Engine.update(engine, dt);

        // Render — translate by -scrollY so PAGE-coord bodies appear
        // at the right viewport position. Bodies far off-screen are
        // implicitly culled by the clear rect.
        const cw = window.innerWidth;
        const ch = window.innerHeight;
        ctx2d.clearRect(0, 0, cw, ch);
        ctx2d.save();
        ctx2d.translate(0, -scrollY);

        // "screen" blends additively but capped at 1 (unlike "lighter"
        // which keeps stacking) so overlapping sparks never blow out to
        // hot white in front of text.
        ctx2d.globalCompositeOperation = "screen";
        for (const body of engine.world.bodies) {
          if (!isSpark(body)) continue;
          // Skip clearly off-screen for perf
          if (body.position.y < scrollY - 40 || body.position.y > scrollY + ch + 40) continue;
          renderSpark(ctx2d, body, now);
        }
        ctx2d.globalCompositeOperation = "source-over";

        // Clip badge rendering to the constellation box so nothing
        // (badge disc, aura halo, glyph) ever bleeds past the rounded
        // border. Bodies still simulate everywhere, just the paint is
        // scissored.
        if (zoneRect) {
          ctx2d.save();
          ctx2d.beginPath();
          ctx2d.rect(zoneRect.x, zoneRect.y, zoneRect.w, zoneRect.h);
          ctx2d.clip();
        }
        for (const body of engine.world.bodies) {
          if (!isBadge(body)) continue;
          if (body.position.y < scrollY - 40 || body.position.y > scrollY + ch + 40) continue;
          renderBadge(ctx2d, body);
        }
        if (zoneRect) ctx2d.restore();

        ctx2d.restore();

        // Remove fully faded absorbed sparks AND any escapees that
        // wandered outside the world bounds (failsafe vs. tunneling).
        const pageHCurrent = Math.max(
          window.innerHeight,
          document.documentElement.scrollHeight
        );
        let removed = 0;
        for (const body of engine.world.bodies) {
          if (!isSpark(body)) continue;
          const data = (body as TaggedBody).plugin.data as Extract<
            TaggedBody["plugin"]["data"],
            { kind: "spark" }
          >;
          if (data.absorbedAt && now - data.absorbedAt > 260) {
            Matter.World.remove(engine.world, body);
            removed += 1;
            continue;
          }
          if (
            body.position.y < -200 ||
            body.position.y > pageHCurrent + 200 ||
            body.position.x < -200 ||
            body.position.x > window.innerWidth + 200
          ) {
            Matter.World.remove(engine.world, body);
            removed += 1;
            continue;
          }
        }
        // If escapees just got purged, re-compute fill so the jar
        // trends to 100% rather than stalling at "absorbed / spawned".
        if (removed > 0) updateFill();

        // FPS sampler stays so we can tune later, but we DO NOT cull
        // un-absorbed sparks based on it — the SPARK_CAP is the only
        // protective measure for v1. Day 13 perf pass will revisit.
        sampler.tick(now);

        rafId = requestAnimationFrame(loop);
      };

      rafId = requestAnimationFrame(loop);

      // Dev-only debug handle (removed before prod). Lets us inspect
      // engine state from the preview eval tool while tuning.
      if (process.env.NODE_ENV !== "production") {
        (window as unknown as { __plusone_physics?: unknown }).__plusone_physics = {
          engine,
          countBodies: () => engine.world.bodies.length,
          countByKind: () => {
            const out: Record<string, number> = {};
            for (const b of engine.world.bodies) {
              const k = (b as TaggedBody).plugin?.data?.kind ?? "unknown";
              out[k] = (out[k] ?? 0) + 1;
            }
            return out;
          },
          jarRect: () => jarRef.current?.getBoundingClientRect() ?? null,
          zoneRect: () => badgeZoneRef.current?.getBoundingClientRect() ?? null,
          badgesSpawned: () => badgesSpawned.current,
        };
      }

      cleanup = () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener("scroll", handleScroll);
        window.removeEventListener("resize", handleResize);
        Matter.World.clear(engine.world, false);
        Matter.Engine.clear(engine);
      };
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sparksCount, graces, aura, echoes, boosted]);

  const jarTargetRatio = Math.min(1, sparksCount / SPARKS_JAR_CAPACITY);
  const value: ProfilePhysicsContextValue = {
    registerJar,
    registerBadgeZone,
    jarFillRatio,
    jarTargetRatio,
    badgeCounts: { graces, aura, echoes },
  };

  return (
    <Ctx.Provider value={value}>
      <canvas
        ref={canvasRef}
        style={{
          position: "fixed",
          inset: 0,
          pointerEvents: "none",
          zIndex: 0,
        }}
      />
      <div style={{ position: "relative", zIndex: 1 }}>{children}</div>
    </Ctx.Provider>
  );
}

export type { RefObject };
