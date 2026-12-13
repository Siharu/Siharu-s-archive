// Pure spring-physics, 3D tilt, pixel-shard reassembly, and glyph-decode helpers
// for fluid, kinetic buttons and UI indicators.

export const DEFAULT_SPRING = Object.freeze({
  stiffness: 320,
  damping: 20,
  mass: 1,
  precision: 0.008,
});

export const REASSEMBLY_GLYPHS = '▓▒░▪▫/#+=*×·';

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/**
 * Deterministic PRNG (Mulberry32) so shard patterns and glyph decodes are repeatable and testable.
 */
export function createSeededRandom(seed = 1337) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Advances a 1D damped harmonic spring by dt seconds using semi-implicit Euler
 * with substep clamping for numerical stability on variable frame rates.
 */
export function stepSpring(state, target, config = DEFAULT_SPRING, dt = 1 / 60) {
  const stiffness = config.stiffness ?? DEFAULT_SPRING.stiffness;
  const damping = config.damping ?? DEFAULT_SPRING.damping;
  const mass = Math.max(0.1, config.mass ?? DEFAULT_SPRING.mass);
  const precision = config.precision ?? DEFAULT_SPRING.precision;

  const safeDt = clamp(Number.isFinite(dt) ? dt : 1 / 60, 0.001, 0.04);
  const substeps = safeDt > 0.02 ? 2 : 1;
  const h = safeDt / substeps;

  let value = Number.isFinite(state?.value) ? state.value : 0;
  let velocity = Number.isFinite(state?.velocity) ? state.velocity : 0;

  for (let i = 0; i < substeps; i++) {
    const displacement = value - target;
    const accel = (-stiffness * displacement - damping * velocity) / mass;
    velocity += accel * h;
    value += velocity * h;
  }

  const settled =
    Math.abs(target - value) < precision && Math.abs(velocity) < precision * 4;

  if (settled) {
    return { value: target, velocity: 0, settled: true };
  }

  return { value, velocity, settled: false };
}

/**
 * Computes clamped magnetic lean (tx, ty) in px and normalized pointer UVs (mx, my)
 * in [0, 1] for internal surface sheen and ripple origin.
 */
export function computeMagneticOffset(pointerX, pointerY, rect, options = {}) {
  if (!rect || rect.width <= 0 || rect.height <= 0) {
    return { tx: 0, ty: 0, mx: 0.5, my: 0.5 };
  }

  const strength = options.strength ?? 0.2;
  const maxShift = options.maxShift ?? 8;

  const mx = clamp((pointerX - rect.left) / rect.width, 0, 1);
  const my = clamp((pointerY - rect.top) / rect.height, 0, 1);

  const centeredX = (mx - 0.5) * rect.width;
  const centeredY = (my - 0.5) * rect.height;

  const tx = clamp(centeredX * strength, -maxShift, maxShift);
  const ty = clamp(centeredY * strength, -maxShift, maxShift);

  return { tx, ty, mx, my };
}

/**
 * Computes subtle 3D perspective tilt angles (rx, ry in degrees) from pointer position.
 */
export function computeTilt3D(pointerX, pointerY, rect, maxTiltDeg = 9) {
  if (!rect || rect.width <= 0 || rect.height <= 0 || maxTiltDeg <= 0) {
    return { rx: 0, ry: 0 };
  }
  const mx = clamp((pointerX - rect.left) / rect.width, 0, 1);
  const my = clamp((pointerY - rect.top) / rect.height, 0, 1);
  const ry = clamp((mx - 0.5) * 2 * maxTiltDeg, -maxTiltDeg, maxTiltDeg);
  const rx = clamp((0.5 - my) * 2 * maxTiltDeg, -maxTiltDeg, maxTiltDeg);
  return { rx, ry };
}

/**
 * Resolves the smooth spring target scale for a tactile button state.
 */
export function computePressScale({
  pressed = false,
  hovered = false,
  pressScale = 0.92,
  hoverScale = 1.05,
} = {}) {
  if (pressed) return pressScale;
  if (hovered) return hoverScale;
  return 1;
}

/**
 * Computes the local translateX and width of a sliding tab indicator inside its bar.
 */
export function computeFilterIndicator(tabRect, barRect, inset = 0) {
  if (!tabRect || !barRect || tabRect.width <= 0) {
    return { x: 0, width: 0 };
  }
  const x = Math.max(0, tabRect.left - barRect.left - inset);
  const width = Math.max(0, tabRect.width);
  return { x, width };
}

/**
 * Produces left-to-right kinetic glyph reassembly of targetText at normalized progress [0..1].
 * Preserves whitespace, arrows, and exact string length so button geometry stays rock-solid.
 */
export function scrambleReassembleText(targetText, progress, seed = 0) {
  if (typeof targetText !== 'string' || targetText.length === 0) return '';
  const p = clamp(Number.isFinite(progress) ? progress : 0, 0, 1);
  if (p >= 1) return targetText;

  const len = targetText.length;
  const lockedCount = Math.floor(p * len);
  const glyphLen = REASSEMBLY_GLYPHS.length;
  let out = '';

  for (let i = 0; i < len; i++) {
    const ch = targetText[i];
    // Preserve spaces, punctuation dividers, and directional arrows intact
    if (ch === ' ' || ch === '\n' || ch === '\t' || ch === '·' || ch === '→' || ch === '←' || ch === '◂' || ch === '▸' || ch === '—') {
      out += ch;
      continue;
    }
    if (i < lockedCount) {
      out += ch;
    } else {
      const idx = Math.abs((seed * 7 + i * 13 + Math.floor(p * 29)) % glyphLen);
      out += REASSEMBLY_GLYPHS[idx];
    }
  }
  return out;
}

/**
 * Generates pixel-fragment shards for either:
 * - 'hover': scattered shards around button perimeter that fly inward and snap-reassemble onto the edge
 * - 'click': shards spawned at click origin / button frame that burst outward, pause, then magnetically curl back to reassemble
 */
export function generateReassemblyShards(mode, rect, originX, originY, count = 12, seed = 42) {
  if (!rect || rect.width <= 0 || rect.height <= 0 || count <= 0) return [];
  const rand = createSeededRandom(seed);
  const cx = Number.isFinite(originX) ? originX : rect.left + rect.width * 0.5;
  const cy = Number.isFinite(originY) ? originY : rect.top + rect.height * 0.5;
  const palette = ['#ff3b3b', '#ff3b3b', '#f3f1ec', '#2ee8ff'];
  const shards = [];

  for (let i = 0; i < count; i++) {
    // Pick a crisp anchor point along the button perimeter
    const perimeterSlot = (i + rand() * 0.6) / count;
    let targetX = rect.left;
    let targetY = rect.top;
    if (perimeterSlot < 0.35) {
      const t = perimeterSlot / 0.35;
      targetX = rect.left + t * rect.width;
      targetY = rect.top + (rand() - 0.5) * 3;
    } else if (perimeterSlot < 0.7) {
      const t = (perimeterSlot - 0.35) / 0.35;
      targetX = rect.left + t * rect.width;
      targetY = rect.bottom + (rand() - 0.5) * 3;
    } else if (perimeterSlot < 0.85) {
      const t = (perimeterSlot - 0.7) / 0.15;
      targetX = rect.left + (rand() - 0.5) * 3;
      targetY = rect.top + t * rect.height;
    } else {
      const t = (perimeterSlot - 0.85) / 0.15;
      targetX = rect.right + (rand() - 0.5) * 3;
      targetY = rect.top + t * rect.height;
    }

    const dx = targetX - (rect.left + rect.width * 0.5);
    const dy = targetY - (rect.top + rect.height * 0.5);
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;
    const color = palette[Math.floor(rand() * palette.length)];
    const w = 3 + Math.floor(rand() * 6);
    const h = 2 + Math.floor(rand() * 3);

    if (mode === 'click') {
      const burstDist = 20 + rand() * 36;
      const angle = Math.atan2(targetY - cy, targetX - cx) + (rand() - 0.5) * 0.65;
      shards.push({
        mode: 'click',
        startX: cx + (rand() - 0.5) * Math.min(28, rect.width * 0.4),
        startY: cy + (rand() - 0.5) * Math.min(14, rect.height * 0.4),
        peakX: targetX + Math.cos(angle) * burstDist,
        peakY: targetY + Math.sin(angle) * burstDist,
        targetX,
        targetY,
        w,
        h,
        color,
        delay: rand() * 0.04,
        duration: 0.38 + rand() * 0.14,
      });
    } else {
      const scatterDist = 14 + rand() * 24;
      shards.push({
        mode: 'hover',
        startX: targetX + nx * scatterDist + (rand() - 0.5) * 14,
        startY: targetY + ny * scatterDist + (rand() - 0.5) * 10,
        peakX: targetX,
        peakY: targetY,
        targetX,
        targetY,
        w,
        h,
        color,
        delay: rand() * 0.05,
        duration: 0.28 + rand() * 0.12,
      });
    }
  }

  return shards;
}

/**
 * Evaluates a shard's position (x, y) and alpha at normalized lifetime progress t in [0..1].
 * - 'hover': smooth cubic-out convergence into targetX/Y with bright lock flash
 * - 'click': fast outward shatter (0..0.38), then magnetic spring-like curve back to targetX/Y (0.38..1)
 */
export function evaluateShardPosition(shard, t) {
  const p = clamp(Number.isFinite(t) ? t : 0, 0, 1);

  if (shard.mode === 'click') {
    if (p < 0.38) {
      const u = p / 0.38;
      const easeOut = 1 - Math.pow(1 - u, 3);
      return {
        x: shard.startX + (shard.peakX - shard.startX) * easeOut,
        y: shard.startY + (shard.peakY - shard.startY) * easeOut,
        alpha: Math.min(1, 0.35 + u * 0.9),
        scale: 1 + (1 - easeOut) * 0.35,
      };
    }
    const u = (p - 0.38) / 0.62;
    const easeInOut = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    const fadeOut = u > 0.72 ? 1 - (u - 0.72) / 0.28 : 1;
    return {
      x: shard.peakX + (shard.targetX - shard.peakX) * easeInOut,
      y: shard.peakY + (shard.targetY - shard.peakY) * easeInOut,
      alpha: clamp(fadeOut, 0, 1),
      scale: 1 - u * 0.35,
    };
  }

  // Hover mode: scattered shards fly inward and lock-reassemble onto the button edge
  const easeOut = 1 - Math.pow(1 - p, 3);
  const alpha = p < 0.2 ? p / 0.2 : p > 0.75 ? 1 - (p - 0.75) / 0.25 : 1;
  return {
    x: shard.startX + (shard.targetX - shard.startX) * easeOut,
    y: shard.startY + (shard.targetY - shard.startY) * easeOut,
    alpha: clamp(alpha, 0, 1),
    scale: 1.15 - easeOut * 0.35,
  };
}
