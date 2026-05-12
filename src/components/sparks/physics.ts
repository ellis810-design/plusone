// Shared physics types + body factories for the PlusOne sparks engine.
//
// Strategy: Matter.js is used purely as a solver. Rendering is hand-rolled
// in render.ts against the same canvas so we can do glow trails and glyph
// drawing without fighting Matter.Render. Bodies are tagged via `label`.

import type { Body, IChamferableBodyDefinition } from "matter-js";

export type BodyKind =
  | "spark"
  | "badge-graces"
  | "badge-aura"
  | "badge-echoes"
  | "jar-sensor"
  | "floor"
  | "wall";

export interface SparkData {
  kind: "spark";
  radius: number;
  hue: number;          // 38 base; 50 boosted; allows subtle variance
  brightness: number;   // 0.7..1.1
  trail: { x: number; y: number; t: number }[];
  bornAt: number;
  absorbedAt: number | null;
}

export interface BadgeData {
  kind: "badge-graces" | "badge-aura" | "badge-echoes";
  radius: number;
  glyph: string;
  color: string;
}

export interface SensorData {
  kind: "jar-sensor";
}

export interface WallData {
  kind: "floor" | "wall";
}

export type AnyData = SparkData | BadgeData | SensorData | WallData;

// We stash kind-specific data on body.plugin so the renderer can dispatch.
export interface TaggedBody extends Body {
  plugin: { data: AnyData };
}

export function isSpark(b: Body): b is TaggedBody {
  return (b as TaggedBody).plugin?.data?.kind === "spark";
}
export function isBadge(b: Body): b is TaggedBody {
  const k = (b as TaggedBody).plugin?.data?.kind;
  return k === "badge-graces" || k === "badge-aura" || k === "badge-echoes";
}
export function isJarSensor(b: Body): b is TaggedBody {
  return (b as TaggedBody).plugin?.data?.kind === "jar-sensor";
}

export const SPARK_COLOR = { h: 42, s: 92, l: 60 };     // gold
export const SPARK_COLOR_BOOSTED = { h: 50, s: 96, l: 72 }; // brighter gold

export const SPARK_CAP = 200;
export const SPARK_CAP_BOOSTED = 260;

export const BADGE_COLORS = {
  graces: "#F0C97A",
  aura: "#A855F7",
  echoes: "#06B6D4",
} as const;

export const BADGE_GLYPHS = {
  graces: "✦",
  aura: "◎",
  echoes: "◐",
} as const;

// Visual count = real count, capped so the engine doesn't melt on a
// power-user profile. Used for both sparks and badges.
export function cappedCount(real: number, cap: number): number {
  if (real <= 0) return 0;
  return Math.min(real, cap);
}

export function makeSparkOpts(
  boosted: boolean
): IChamferableBodyDefinition & { plugin: { data: SparkData } } {
  const base = boosted ? SPARK_COLOR_BOOSTED : SPARK_COLOR;
  const radius = (boosted ? 2.4 : 1.8) + Math.random() * 1.6;
  return {
    restitution: 0.82,
    friction: 0.002,
    frictionAir: 0.015,
    plugin: {
      data: {
        kind: "spark",
        radius,
        hue: base.h + (Math.random() - 0.5) * 8,
        brightness: 0.78 + Math.random() * 0.32,
        trail: [],
        bornAt: performance.now(),
        absorbedAt: null,
      },
    },
  };
}

export function makeBadgeOpts(
  kind: "badge-graces" | "badge-aura" | "badge-echoes"
): IChamferableBodyDefinition & { plugin: { data: BadgeData } } {
  const flavour = kind === "badge-graces"
    ? { color: BADGE_COLORS.graces, glyph: BADGE_GLYPHS.graces }
    : kind === "badge-aura"
      ? { color: BADGE_COLORS.aura, glyph: BADGE_GLYPHS.aura }
      : { color: BADGE_COLORS.echoes, glyph: BADGE_GLYPHS.echoes };
  return {
    restitution: 0.45,
    friction: 0.08,
    frictionAir: 0.025,
    density: 0.0025,
    plugin: {
      data: {
        kind,
        radius: 15, // tighter than v0 (18) so 27+ badges fit the 340px box
        glyph: flavour.glyph,
        color: flavour.color,
      },
    },
  };
}
