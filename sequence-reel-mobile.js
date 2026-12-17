// sequence-reel-mobile.js — Mobile-Exclusive 5-Act Vertical "Signal & Prism" Real-Time GLSL Demoscene
// Tailored specifically for vertical portrait touchscreens (distinct from Desktop's 5-Act horizontal demoscene)
// Zero gallery images · Zero letters, words, or digits inside the viewport · Interactive touch field warp

import * as THREE from 'three';

export const MOBILE_FRAME_COUNT = 120;

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function detectSoftwareGlFromContext(gl) {
  if (typeof window !== 'undefined' && window.__siharuGpuInfo) {
    return Boolean(window.__siharuGpuInfo.isSoftwareGl);
  }
  try {
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa OffScreen/i.test(gpu);
    if (typeof window !== 'undefined') window.__siharuGpuInfo = { isSoftwareGl, renderer: gpu };
    return isSoftwareGl;
  } catch {
    return true;
  }
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

function buildMobileFragmentShader(maxSteps) {
  return /* glsl */ `
    precision highp float;

    varying vec2 vUv;
    uniform float uProgress;
    uniform float uTime;
    uniform vec2 uResolution;
    uniform vec2 uTouch;
    uniform float uTouchEnergy;

    #define PI 3.14159265359
    #define TAU 6.28318530718
    #define MAX_STEPS ${maxSteps}

    mat2 rot(float a) {
      float s = sin(a), c = cos(a);
      return mat2(c, -s, s, c);
    }

    float hash21(vec2 p) {
      p = fract(p * vec2(127.1, 311.7));
      p += dot(p, p + 34.53);
      return fract(p.x * p.y);
    }

    vec2 hash22(vec2 p) {
      float n = sin(dot(p, vec2(41.0, 289.0)));
      return fract(vec2(262144.0, 32768.0) * n);
    }

    float sdBox(vec3 p, vec3 b) {
      vec3 q = abs(p) - b;
      return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
    }

    float sdCylinder(vec3 p, float r, float h) {
      vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h);
      return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
    }

    // ── ACT I: CRIMSON PRISM CASCADE (VERTICAL FACETED MONOLITH SPIRE) ──
    float mapPrism(vec3 p, float time, out float matId) {
      matId = 0.0;
      vec3 rp = p;
      rp.xz *= rot(time * 0.65 + p.y * 0.42 + uTouch.x * 1.1);
      // Fold into 6-sided crystalline prism
      float ang = atan(rp.z, rp.x);
      float seg = TAU / 6.0;
      float sec = mod(ang + seg * 0.5, seg) - seg * 0.5;
      float rad = length(rp.xz);
      vec3 fp = vec3(cos(sec) * rad, rp.y, sin(sec) * rad);

      // Tapered vertical crystalline spire with crisp faceted ribs
      float taper = max(0.20, 0.68 - abs(p.y) * 0.21);
      float coreSpire = sdBox(fp, vec3(taper, 2.05, taper * 0.58)) - 0.03;
      float notch = abs(mod(p.y + time * 0.42, 0.48) - 0.24) - 0.025;
      coreSpire = max(coreSpire, -notch * 0.45);

      // Orbiting refractive prism shards along vertical axis
      vec3 sp = p;
      sp.xz *= rot(-time * 0.85);
      sp.y = mod(sp.y + time * 0.85, 1.25) - 0.625;
      float sAng = atan(sp.z, sp.x);
      float sSeg = TAU / 3.0;
      float sSec = mod(sAng + sSeg * 0.5, sSeg) - sSeg * 0.5;
      vec3 sfp = vec3(cos(sSec) * length(sp.xz) - 1.08, sp.y, sin(sSec) * length(sp.xz));
      float shard = sdBox(sfp, vec3(0.055, 0.22, 0.08));

      float d = min(coreSpire, shard);
      if (d == shard) matId = 1.0;
      return d;
    }

    vec3 calcPrismNormal(vec3 p, float time) {
      float m;
      vec2 e = vec2(0.004, 0.0);
      return normalize(vec3(
        mapPrism(p + e.xyy, time, m) - mapPrism(p - e.xyy, time, m),
        mapPrism(p + e.yxy, time, m) - mapPrism(p - e.yxy, time, m),
        mapPrism(p + e.yyx, time, m) - mapPrism(p - e.yyx, time, m)
      ));
    }

    vec3 renderPrism(vec2 uv, float t, float live) {
      float time = t * 4.8 + live * 0.7;
      vec3 ro = vec3(uTouch.x * 0.45, uTouch.y * 0.4, -4.45);
      vec3 rd = normalize(vec3(uv, 1.48));

      // Luminous vertical crimson-cyan optical axis behind the monolith
      float axisCore = exp(-abs(uv.x) * 32.0) * smoothstep(1.35, 0.15, abs(uv.y));
      float spineGlow = exp(-abs(uv.x) * 4.6) * 0.44;
      vec3 col = vec3(0.012, 0.014, 0.024)
        + vec3(0.92, 0.18, 0.22) * spineGlow
        + vec3(1.0, 0.68, 0.62) * axisCore * 0.95
        + vec3(0.18, 0.58, 0.92) * exp(-length(uv) * 2.2) * 0.30;

      float dist = 0.0;
      float matId = 0.0;
      float beamGlow = 0.0;
      bool hit = false;

      for (int i = 0; i < MAX_STEPS; i++) {
        vec3 p = ro + rd * dist;
        float d = mapPrism(p, time, matId);
        float bDist = length(p.xz) - 0.06;
        beamGlow += (0.01 / (abs(bDist) + 0.08)) * smoothstep(2.6, 0.3, abs(p.y));
        if (d < 0.004) {
          hit = true;
          break;
        }
        dist += max(d * 0.82, 0.02);
        if (dist > 11.0) break;
      }

      if (hit) {
        vec3 p = ro + rd * dist;
        vec3 n = calcPrismNormal(p, time);
        vec3 l1 = normalize(vec3(1.1, 1.4, -1.2));
        vec3 l2 = normalize(vec3(-1.2, -0.6, -0.8));
        float d1 = max(dot(n, l1), 0.0);
        float d2 = max(dot(n, l2), 0.0);
        float spec = pow(max(dot(reflect(-l1, n), -rd), 0.0), 42.0);
        float fres = pow(1.0 - max(dot(n, -rd), 0.0), 2.8);

        if (matId > 0.5) {
          col = vec3(0.05, 0.06, 0.09)
            + vec3(0.32, 0.82, 1.0) * (fres * 0.95 + spec * 0.95)
            + vec3(0.96, 0.22, 0.24) * d2 * 0.55;
        } else {
          // Refractive dark obsidian glass with prismatic crimson/cyan edge caustics
          float caustic = pow(0.5 + 0.5 * sin(p.y * 12.0 + n.x * 6.0 - time * 2.2), 4.0);
          col = vec3(0.022, 0.024, 0.036)
            + vec3(0.96, 0.20, 0.22) * (fres * 1.05 + caustic * 0.42)
            + vec3(0.28, 0.74, 0.98) * (d2 * 0.45 + fres * 0.42)
            + vec3(1.0, 0.94, 0.88) * (spec * 1.25 + d1 * 0.24);
        }
      }

      col += vec3(0.96, 0.22, 0.24) * min(beamGlow * 0.09, 0.72);
      return col;
    }

    // ── ACT II: RAIN-GLASS INTERFERENCE MATRIX (VERTICAL STORM OSCILLOSCOPE) ──
    vec3 renderRainMatrix(vec2 uv, float t, float live) {
      float time = t * 5.2 + live * 0.9;
      vec2 p = uv;

      // Multi-layered falling luminous rain streaks with parallax depth
      vec3 rainAccum = vec3(0.0);
      for (int layerIdx = 0; layerIdx < 3; layerIdx++) {
        float layer = float(layerIdx);
        float scaleX = 14.0 + layer * 10.0;
        float speed = (1.8 + layer * 1.15) * time;
        vec2 g = vec2(p.x * scaleX + uTouch.x * (1.2 + layer), p.y * (2.6 + layer * 1.1) + speed);
        float colId = floor(g.x);
        float rnd = hash21(vec2(colId, layer * 19.3 + 4.1));
        float dropY = fract(g.y + rnd * 9.0);
        float xCell = abs(fract(g.x) - 0.5);
        float streak = smoothstep(0.18, 0.02, xCell) * smoothstep(0.55, 0.98, dropY) * step(0.32, rnd);
        float bead = smoothstep(0.22, 0.03, length(vec2(xCell * 1.8, (dropY - 0.96) * 4.5))) * step(0.45, rnd);
        vec3 tint = mod(colId, 5.0) < 1.0 ? vec3(0.98, 0.22, 0.24) : vec3(0.52, 0.78, 0.98);
        rainAccum += tint * (streak * 0.45 + bead * 1.15) * (1.0 - layer * 0.22);
      }

      // Vertical harmonic standing-wave interference bands across wet dark glass
      float freq1 = sin(p.y * 18.0 - time * 3.4 + sin(p.x * 6.0) * 1.4);
      float freq2 = cos(p.y * 31.0 + time * 2.2 - abs(p.x) * 8.0);
      float carrier = pow(0.5 + 0.5 * (freq1 * 0.6 + freq2 * 0.4), 5.0);
      float centerAxis = exp(-abs(p.x - sin(p.y * 2.4 + time) * 0.12 - uTouch.x * 0.3) * 5.2);

      // Rippling concentric wave from touch point
      float touchDist = length(p - uTouch * 0.65);
      float ripple = sin(touchDist * 26.0 - time * 5.0) * exp(-touchDist * 3.4) * (0.28 + uTouchEnergy * 0.72);

      vec3 col = vec3(0.015, 0.017, 0.026)
        + vec3(0.92, 0.20, 0.22) * (centerAxis * (0.38 + carrier * 0.85) + max(0.0, ripple) * 0.65)
        + vec3(0.84, 0.92, 0.98) * carrier * centerAxis * 0.42
        + rainAccum;
      return col;
    }

    // ── ACT III: KINETIC DOUBLE-HELIX SIGNAL TOWER (VERTICAL RAYMARCH) ──
    float mapHelix(vec3 p, float flow, out float matId) {
      matId = 0.0;
      vec3 q = p;
      q.y += flow;

      // Twin twisting helical signal conduits along Y
      float twist = q.y * 1.55;
      vec2 h1 = vec2(cos(twist), sin(twist)) * 0.92;
      vec2 h2 = -h1;
      float strand1 = length(q.xz - h1) - 0.14;
      float strand2 = length(q.xz - h2) - 0.14;
      float strands = min(strand1, strand2);

      // Horizontal obsidian structural rungs connecting the double helix
      vec3 rp = q;
      rp.y = mod(q.y, 0.78) - 0.39;
      float rungTwist = floor(q.y / 0.78) * 0.78 * 1.55;
      rp.xz *= rot(-rungTwist);
      float rung = sdBox(rp, vec3(0.92, 0.045, 0.055));

      // Glowing crimson relay core spheres nested along the spine
      vec3 np = q;
      np.y = mod(q.y + 0.39, 1.56) - 0.78;
      float node = length(np) - 0.22;

      // Outer floating astrometric collar rings
      vec3 cp = q;
      cp.y = mod(q.y, 2.34) - 1.17;
      float collar = length(vec2(length(cp.xz) - 1.48, cp.y)) - 0.028;

      float d = min(min(strands, rung), min(node, collar));
      if (d == node) matId = 2.0;
      else if (d == collar) matId = 1.0;
      return d;
    }

    vec3 calcHelixNormal(vec3 p, float flow) {
      float m;
      vec2 e = vec2(0.004, 0.0);
      return normalize(vec3(
        mapHelix(p + e.xyy, flow, m) - mapHelix(p - e.xyy, flow, m),
        mapHelix(p + e.yxy, flow, m) - mapHelix(p - e.yxy, flow, m),
        mapHelix(p + e.yyx, flow, m) - mapHelix(p - e.yyx, flow, m)
      ));
    }

    vec3 renderHelix(vec2 uv, float t, float live) {
      float flow = t * 9.0 + live * 1.35;
      vec3 ro = vec3(sin(live * 0.4 + uTouch.x * 1.4) * 0.35, 0.0, -3.9);
      vec3 rd = normalize(vec3(uv, 1.42));

      vec3 col = vec3(0.015, 0.014, 0.022)
        + vec3(0.86, 0.16, 0.20) * exp(-abs(uv.x) * 3.8) * 0.24;

      float dist = 0.0;
      float matId = 0.0;
      float nodeGlow = 0.0;
      bool hit = false;

      for (int i = 0; i < MAX_STEPS; i++) {
        vec3 p = ro + rd * dist;
        float d = mapHelix(p, flow, matId);
        if (matId > 1.5) nodeGlow += 0.018 / (abs(d) + 0.06);
        if (d < 0.004) {
          hit = true;
          break;
        }
        dist += max(d * 0.82, 0.02);
        if (dist > 14.0) break;
      }

      if (hit) {
        vec3 p = ro + rd * dist;
        vec3 n = calcHelixNormal(p, flow);
        vec3 lDir = normalize(vec3(0.8, 0.7, -1.0));
        float diff = max(dot(n, lDir), 0.0);
        float spec = pow(max(dot(reflect(-lDir, n), -rd), 0.0), 32.0);
        float fres = pow(1.0 - max(dot(n, -rd), 0.0), 3.2);

        if (matId > 1.5) {
          col = vec3(1.0, 0.32, 0.24) * 1.95;
        } else if (matId > 0.5) {
          col = vec3(0.10, 0.11, 0.15) + vec3(0.95, 0.92, 0.88) * (diff * 0.6 + spec * 1.1) + vec3(0.95, 0.22, 0.22) * fres * 0.7;
        } else {
          col = vec3(0.035, 0.035, 0.048)
            + vec3(0.92, 0.90, 0.88) * (diff * 0.42 + spec * 0.85)
            + vec3(0.94, 0.19, 0.20) * fres * 0.85;
        }
        float fog = 1.0 - exp(-dist * dist * 0.012);
        col = mix(col, vec3(0.015, 0.014, 0.022), clamp(fog, 0.0, 1.0));
      }

      col += vec3(0.98, 0.22, 0.20) * min(nodeGlow * 0.11, 0.85);
      return col;
    }

    // ── ACT IV: VORONOI ECLIPSE FRACTURES (TECTONIC OBSIDIAN PLATES) ──
    vec3 voronoiField(vec2 x, float time) {
      vec2 n = floor(x);
      vec2 f = fract(x);
      float md = 8.0;
      float md2 = 8.0;
      float cellId = 0.0;

      for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
          vec2 g = vec2(float(i), float(j));
          vec2 o = hash22(n + g);
          o = 0.5 + 0.42 * sin(time * 0.85 + TAU * o);
          vec2 r = g + o - f;
          float d = dot(r, r);
          if (d < md) {
            md2 = md;
            md = d;
            cellId = hash21(n + g);
          } else if (d < md2) {
            md2 = d;
          }
        }
      }
      return vec3(sqrt(md), sqrt(md2) - sqrt(md), cellId);
    }

    vec3 renderVoronoi(vec2 uv, float t, float live) {
      float time = t * 4.5 + live * 0.75;
      vec2 p = uv * 2.45 + vec2(0.0, -time * 0.28) + uTouch * 0.35;
      vec3 v = voronoiField(p, time);
      vec3 vx = voronoiField(p + vec2(0.02, 0.0), time);
      vec3 vy = voronoiField(p + vec2(0.0, 0.02), time);

      vec3 norm = normalize(vec3((v.x - vx.x) * 6.5, (v.x - vy.x) * 6.5, 1.0));
      vec3 lDir = normalize(vec3(0.6 + uTouch.x * 0.5, 0.7 + uTouch.y * 0.5, 0.9));
      float diff = max(dot(norm, lDir), 0.0);
      float spec = pow(max(dot(reflect(-lDir, norm), vec3(0.0, 0.0, 1.0)), 0.0), 28.0);

      // Molten crimson fissure light along hairline cell cracks
      float fissure = smoothstep(0.095, 0.008, v.y);
      float pulseRing = smoothstep(0.06, 0.0, abs(fract(length(uv - uTouch * 0.4) * 2.2 - time * 0.55) - 0.5));
      float cellLift = 0.65 + 0.35 * sin(v.z * 14.0 + time * 1.4);

      vec3 plateCol = vec3(0.024, 0.025, 0.036) * cellLift + vec3(0.18, 0.20, 0.26) * diff * 0.55 + vec3(0.95, 0.92, 0.88) * spec * 0.48;
      vec3 lava = mix(vec3(0.94, 0.16, 0.18), vec3(1.0, 0.78, 0.52), fissure * (0.55 + pulseRing * 0.45));
      return plateCol + lava * (fissure * (0.85 + pulseRing * 0.65) + pulseRing * 0.16);
    }

    // ── ACT V: CRYPTIC ZENITH POLAR SANCTUM (INFINITE VERTICAL STAR-WELL) ──
    float mobileCrypticSigil(vec2 uv, float time) {
      float r = length(uv);
      float ang = atan(uv.y, uv.x);
      float ringA = smoothstep(0.012, 0.002, abs(r - 0.62)) * smoothstep(0.08, 0.26, sin(ang * 6.0 + time * 0.45));
      float ringB = smoothstep(0.010, 0.002, abs(r - 0.36)) * smoothstep(0.05, 0.22, cos(ang * 3.0 - time * 0.6));
      vec2 tu = uv * rot(time * 0.22);
      float aTri = mod(atan(tu.y, tu.x) + PI / 3.0, TAU / 3.0) - PI / 3.0;
      float tri = smoothstep(0.009, 0.002, abs(cos(aTri) * length(tu) - 0.26)) * step(length(tu), 0.62);
      float ticks = smoothstep(0.022, 0.004, abs(r - 0.68)) * pow(0.5 + 0.5 * cos(ang * 36.0 - time * 0.25), 14.0);
      return ringA * 0.58 + ringB * 0.52 + tri * 0.36 + ticks * 0.55;
    }

    vec3 renderZenithWell(vec2 uv, float t, float live) {
      float time = t * 6.2 + live * 1.2;
      vec2 p = uv - uTouch * 0.25;
      float r = max(0.04, length(p));
      float ang = atan(p.y, p.x);

      // Perspective projection straight up a hexagonal cryptic monolith well
      float depth = 1.18 / r + time * 1.32;
      float sectors = 6.0;
      float secAng = abs(fract((ang / TAU) * sectors + 0.5) - 0.5);
      float ringBand = abs(fract(depth * 0.52) - 0.5);

      float ribLine = smoothstep(0.058, 0.010, secAng);
      float tierLine = smoothstep(0.048, 0.008, ringBand);
      float lattice = max(ribLine, tierLine);

      // Traveling crimson & Kapton-gold pulse waves shooting upward toward the zenith eye
      float wave = pow(0.5 + 0.5 * sin(depth * 3.1 - time * 3.5), 6.0);
      float zenithCore = exp(-r * 3.8);
      float depthShade = smoothstep(0.08, 0.85, r);
      float sigil = mobileCrypticSigil(p, time * 0.7);
      float rays = pow(0.5 + 0.5 * cos(ang * 6.0 - time * 0.4), 5.0) * exp(-r * 2.2) * 0.42;

      vec3 wall = vec3(0.012, 0.014, 0.024) + vec3(0.05, 0.06, 0.11) * (1.0 - lattice);
      vec3 crimsonGrid = mix(vec3(0.96, 0.20, 0.22), vec3(1.0, 0.72, 0.36), wave * 0.65) * lattice * (0.46 + wave * 0.98) * depthShade;
      vec3 apex = mix(vec3(0.98, 0.24, 0.24), vec3(1.0, 0.92, 0.80), zenithCore) * (zenithCore * 1.65 + rays);
      vec3 sealCol = mix(vec3(1.0, 0.72, 0.36), vec3(0.32, 0.76, 1.0), 0.32) * sigil * 0.72;
      return wall + crimsonGrid + apex + sealCol;
    }

    vec3 sampleMobileScene(vec2 uv, float p, float live) {
      float w1 = 1.0 - smoothstep(0.16, 0.24, p);
      float w2 = smoothstep(0.16, 0.24, p) * (1.0 - smoothstep(0.36, 0.44, p));
      float w3 = smoothstep(0.36, 0.44, p) * (1.0 - smoothstep(0.56, 0.64, p));
      float w4 = smoothstep(0.56, 0.64, p) * (1.0 - smoothstep(0.76, 0.84, p));
      float w5 = smoothstep(0.76, 0.84, p);

      vec3 col = vec3(0.0);
      if (w1 > 0.005) col += renderPrism(uv, clamp(p / 0.24, 0.0, 1.0), live) * w1;
      if (w2 > 0.005) col += renderRainMatrix(uv, clamp((p - 0.16) / 0.28, 0.0, 1.0), live) * w2;
      if (w3 > 0.005) col += renderHelix(uv, clamp((p - 0.36) / 0.28, 0.0, 1.0), live) * w3;
      if (w4 > 0.005) col += renderVoronoi(uv, clamp((p - 0.56) / 0.28, 0.0, 1.0), live) * w4;
      if (w5 > 0.005) col += renderZenithWell(uv, clamp((p - 0.76) / 0.24, 0.0, 1.0), live) * w5;
      return col;
    }

    void main() {
      vec2 fragUv = vUv;
      float minDim = max(1.0, min(uResolution.x, uResolution.y));
      vec2 aspectUv = (fragUv - 0.5) * (uResolution / minDim) * 2.0;

      // Subtle vertical-tuned chromatic aberration
      float r2 = dot(fragUv - 0.5, fragUv - 0.5);
      vec2 caOff = (fragUv - 0.5) * (0.009 + r2 * 0.014 + uTouchEnergy * 0.010);

      vec3 baseCol = sampleMobileScene(aspectUv, uProgress, uTime);
      vec3 redShift = sampleMobileScene(aspectUv + caOff * 1.3, uProgress, uTime);
      vec3 col = vec3(mix(baseCol.r, redShift.r, 0.42), baseCol.g, baseCol.b * 0.99);

      // Subtle cryptic halo & optical highlight halation bloom
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      col += col * smoothstep(0.72, 1.65, lum) * 0.22;

      // Filmic ACES-like tone curve
      col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
      col = pow(clamp(col, 0.0, 1.0), vec3(0.94));

      // Fine phosphor micro-scanlines & organic grain
      float scan = 0.955 + 0.045 * sin(fragUv.y * uResolution.y * 1.2);
      float grain = (hash21(fragUv * uResolution + fract(uTime * 15.0)) - 0.5) * 0.024;
      col = col * scan + grain;

      // Vignette
      float vig = smoothstep(0.95, 0.24, length(fragUv - 0.5) * 1.15);
      col *= mix(0.32, 1.0, vig);

      // Minimal geometric corner ticks (zero text/digits inside canvas)
      vec2 px = fragUv * uResolution;
      vec2 edge = min(px, uResolution - px);
      float pad = min(uResolution.x, uResolution.y) * 0.044;
      float arm = min(uResolution.x, uResolution.y) * 0.032;
      bool hArm = abs(edge.y - pad) < 1.3 && edge.x >= pad && edge.x <= pad + arm;
      bool vArm = abs(edge.x - pad) < 1.3 && edge.y >= pad && edge.y <= pad + arm;
      if (hArm || vArm) {
        col = mix(col, vec3(0.94, 0.26, 0.26), 0.68);
      }

      gl_FragColor = vec4(col, 1.0);
    }
  `;
}

export function createMobileSequenceReel({ canvas, sliderEl, onFrameChange }) {
  const noop = { setProgress: () => {}, setFrame: () => {}, renderTick: () => {}, resize: () => {}, destroy: () => {} };
  if (!canvas) return noop;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'default',
    });
  } catch {
    return noop;
  }

  const isSoftwareGl = detectSoftwareGlFromContext(renderer.getContext());
  renderer.setClearColor(0x040407, 1);
  const dpr = isSoftwareGl ? 0.8 : Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dpr);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    uProgress: { value: 0 },
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(390, 480) },
    uTouch: { value: new THREE.Vector2(0, 0) },
    uTouchEnergy: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: buildMobileFragmentShader(isSoftwareGl ? 28 : 44),
    uniforms,
    depthTest: false,
    depthWrite: false,
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  scene.add(quad);

  let currentFrame = 0;
  let liveTime = 0;
  let lastSwDrawAt = 0;

  // Interactive touch/pointer field warp (smooth exponential decay)
  let touchTargetX = 0;
  let touchTargetY = 0;
  let touchCurX = 0;
  let touchCurY = 0;
  let touchEnergy = 0;

  const onPointerInteract = (e) => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    touchTargetX = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    touchTargetY = Math.max(-1, Math.min(1, 1 - ((e.clientY - r.top) / r.height) * 2));
    touchEnergy = Math.min(1, touchEnergy + 0.45);
  };
  const onPointerReset = () => {
    touchTargetX = 0;
    touchTargetY = 0;
  };
  canvas.addEventListener('pointerdown', onPointerInteract, { passive: true });
  canvas.addEventListener('pointermove', onPointerInteract, { passive: true });
  canvas.addEventListener('pointerup', onPointerReset, { passive: true });
  canvas.addEventListener('pointerleave', onPointerReset, { passive: true });

  function renderNow() {
    uniforms.uProgress.value = currentFrame / (MOBILE_FRAME_COUNT - 1);
    uniforms.uTime.value = liveTime;
    uniforms.uTouch.value.set(touchCurX, touchCurY);
    uniforms.uTouchEnergy.value = touchEnergy;
    renderer.render(scene, camera);
    lastSwDrawAt = performance.now();
  }

  let lastBufW = 0;
  let lastBufH = 0;

  function ensureSize(force = false) {
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.round(rect.width);
    const cssH = Math.round(rect.height);
    if (cssW < 2 || cssH < 2) return false;
    const curDpr = isSoftwareGl ? 0.85 : Math.min(window.devicePixelRatio || 1, 1.5);
    const bufW = Math.round(cssW * curDpr);
    const bufH = Math.round(cssH * curDpr);
    if (!force && lastBufW === bufW && lastBufH === bufH && canvas.width === bufW && canvas.height === bufH) {
      return true;
    }
    lastBufW = bufW;
    lastBufH = bufH;
    renderer.setPixelRatio(curDpr);
    renderer.setSize(cssW, cssH, false);
    uniforms.uResolution.value.set(bufW, bufH);
    return true;
  }

  function resize() {
    if (ensureSize(true)) renderNow();
  }

  function drawFrame(frameIndex, { fromInput = false } = {}) {
    const clamped = Math.max(0, Math.min(MOBILE_FRAME_COUNT - 1, Math.floor(frameIndex)));
    const changed = clamped !== currentFrame;
    currentFrame = clamped;
    if (ensureSize(false)) renderNow();
    if (sliderEl && !fromInput && document.activeElement !== sliderEl) {
      sliderEl.value = String(clamped);
    }
    if (changed && !fromInput && typeof onFrameChange === 'function') {
      onFrameChange(clamped);
    }
  }

  if (sliderEl) {
    sliderEl.max = String(MOBILE_FRAME_COUNT - 1);
    sliderEl.addEventListener('input', (e) => {
      drawFrame(Number(e.target.value), { fromInput: true });
    });
  }

  let resizeObserver = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      if (ensureSize(false)) renderNow();
    });
    if (canvas.parentElement) resizeObserver.observe(canvas.parentElement);
    resizeObserver.observe(canvas);
  }

  window.addEventListener('resize', resize, { passive: true });
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  resize();

  return {
    setProgress(progress) {
      const clampedP = clamp01(progress);
      drawFrame(Math.min(MOBILE_FRAME_COUNT - 1, Math.floor(clampedP * MOBILE_FRAME_COUNT)));
    },
    setFrame(frameIndex) {
      drawFrame(frameIndex);
    },
    resize,
    renderTick(dt) {
      if (document.hidden) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      if (rect.bottom < -80 || rect.top > window.innerHeight + 80) return;
      ensureSize(false);
      liveTime += dt;
      const k = 1 - Math.exp(-5.5 * dt);
      touchCurX += (touchTargetX - touchCurX) * k;
      touchCurY += (touchTargetY - touchCurY) * k;
      touchEnergy *= Math.exp(-2.8 * dt);
      if (isSoftwareGl && performance.now() - lastSwDrawAt < 135) return;
      renderNow();
    },
    destroy() {
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', onPointerInteract);
      canvas.removeEventListener('pointermove', onPointerInteract);
      canvas.removeEventListener('pointerup', onPointerReset);
      canvas.removeEventListener('pointerleave', onPointerReset);
      resizeObserver?.disconnect();
      quad.geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
