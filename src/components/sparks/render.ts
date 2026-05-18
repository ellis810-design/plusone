// Custom canvas renderer for the PlusOne sparks engine.
//
// Reads matter.js body positions every frame and draws each body
// based on its kind tag. Glow is built via radial gradients cached
// to an offscreen canvas so the hot path is just drawImage.

import type { Body } from "matter-js";
import {
  isBadge,
  isSpark,
  type TaggedBody,
} from "./physics";

const SPARK_TRAIL_MS = 220;
const SPARK_TRAIL_STEP_MS = 20;

let glowCache: Map<string, HTMLCanvasElement> | null = null;

function getGlow(hue: number, brightness: number, radius: number): HTMLCanvasElement {
  if (!glowCache) glowCache = new Map();
  const key = `${Math.round(hue)}_${brightness.toFixed(2)}_${radius.toFixed(1)}`;
  const cached = glowCache.get(key);
  if (cached) return cached;

  const outer = radius * 5;
  const size = Math.ceil(outer * 2);
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const ctx = off.getContext("2d");
  if (!ctx) return off;

  const cx = size / 2;
  const cy = size / 2;

  // Outer halo — alpha values lowered ~50% from v1 so sparks read as
  // ambience rather than competing with foreground text.
  const halo = ctx.createRadialGradient(cx, cy, radius * 0.4, cx, cy, outer);
  const a1 = Math.min(0.45, 0.28 * brightness);
  halo.addColorStop(0, `hsla(${hue}, 95%, 70%, ${a1})`);
  halo.addColorStop(0.45, `hsla(${hue}, 95%, 60%, ${a1 * 0.22})`);
  halo.addColorStop(1, `hsla(${hue}, 95%, 60%, 0)`);
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  // Core dot — dimmer center keeps the spark identifiable as a point
  // without becoming a hot white blob in the additive blend.
  const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 1.2);
  core.addColorStop(0, `hsla(${hue}, 100%, 88%, 0.75)`);
  core.addColorStop(0.55, `hsla(${hue}, 100%, 65%, 0.55)`);
  core.addColorStop(1, `hsla(${hue}, 100%, 60%, 0)`);
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.3, 0, Math.PI * 2);
  ctx.fill();

  glowCache.set(key, off);
  return off;
}

export function renderSpark(
  ctx: CanvasRenderingContext2D,
  body: Body,
  now: number
) {
  if (!isSpark(body)) return;
  const data = (body as TaggedBody).plugin.data as Extract<
    TaggedBody["plugin"]["data"],
    { kind: "spark" }
  >;

  // Trail sampling — every SPARK_TRAIL_STEP_MS we drop a position.
  const last = data.trail[data.trail.length - 1];
  if (!last || now - last.t > SPARK_TRAIL_STEP_MS) {
    data.trail.push({ x: body.position.x, y: body.position.y, t: now });
    while (data.trail.length && now - data.trail[0].t > SPARK_TRAIL_MS) {
      data.trail.shift();
    }
  }

  // Fade out if absorbed.
  let alpha = 1;
  if (data.absorbedAt) {
    const elapsed = now - data.absorbedAt;
    alpha = Math.max(0, 1 - elapsed / 240);
  }

  // Trail dots — halved alpha so the streak doesn't smear bright pixels
  // over text behind the sparks.
  for (let i = 0; i < data.trail.length; i++) {
    const t = data.trail[i];
    const ageRatio = (now - t.t) / SPARK_TRAIL_MS;
    const a = (1 - ageRatio) * 0.3 * alpha;
    if (a <= 0.01) continue;
    ctx.globalAlpha = a;
    const glow = getGlow(data.hue, data.brightness * (1 - ageRatio * 0.7), data.radius * (1 - ageRatio * 0.3));
    ctx.drawImage(glow, t.x - glow.width / 2, t.y - glow.height / 2);
  }

  // Head glow
  ctx.globalAlpha = alpha;
  const head = getGlow(data.hue, data.brightness, data.radius);
  ctx.drawImage(head, body.position.x - head.width / 2, body.position.y - head.height / 2);
  ctx.globalAlpha = 1;
}

export function renderBadge(ctx: CanvasRenderingContext2D, body: Body) {
  if (!isBadge(body)) return;
  const data = (body as TaggedBody).plugin.data as Extract<
    TaggedBody["plugin"]["data"],
    { kind: "badge-graces" | "badge-aura" | "badge-echoes" }
  >;

  const { x, y } = body.position;
  const r = data.radius;
  const angle = body.angle;

  // Outer aura ring
  const aura = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.2);
  aura.addColorStop(0, `${data.color}55`);
  aura.addColorStop(0.5, `${data.color}22`);
  aura.addColorStop(1, `${data.color}00`);
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Disc
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  const disc = ctx.createRadialGradient(0, -r * 0.3, r * 0.1, 0, 0, r);
  disc.addColorStop(0, "rgba(255,255,255,0.18)");
  disc.addColorStop(0.55, `${data.color}38`);
  disc.addColorStop(1, `${data.color}08`);
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Ring stroke
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = `${data.color}cc`;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  // Glyph (size scales with badge radius)
  ctx.fillStyle = data.color;
  const glyphSize = Math.max(11, Math.round(r * 0.95));
  ctx.font = `600 ${glyphSize}px 'Instrument Sans', system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(data.glyph, 0, 1);

  ctx.restore();
}

export function clearGlowCache() {
  glowCache?.clear();
}
