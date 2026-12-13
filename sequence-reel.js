// sequence-reel.js — High-Fidelity 5-Act Real-Time 3D WebGL / GLSL Raymarched Demoscene
// Pure procedural volumetric & SDF raymarched obsidian-crimson cinema
// Zero gallery images · Zero letters, words, or digits inside the viewport

import * as THREE from 'three';

export const FRAME_COUNT = 120;

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function detectSoftwareWebGL() {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa OffScreen/i.test(gpu);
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

function buildFragmentShader(maxSteps) {
  return /* glsl */ `
    precision highp float;

    varying vec2 vUv;
    uniform float uProgress;
    uniform float uTime;
    uniform vec2 uResolution;

    #define PI 3.14159265359
    #define TAU 6.28318530718
    #define MAX_STEPS ${maxSteps}

    mat2 rot(float a) {
      float s = sin(a), c = cos(a);
      return mat2(c, -s, s, c);
    }

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise2(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 5; i++) {
        v += a * noise2(p);
        p = m * p * 2.04 + vec2(1.7, 9.2);
        a *= 0.5;
      }
      return v;
    }

    float sdBox(vec3 p, vec3 b) {
      vec3 q = abs(p) - b;
      return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
    }

    float sdOctahedron(vec3 p, float s) {
      p = abs(p);
      return (p.x + p.y + p.z - s) * 0.57735027;
    }

    float sdTorus(vec3 p, vec2 t) {
      vec2 q = vec2(length(p.xz) - t.x, p.y);
      return length(q) - t.y;
    }

    // ── ACT I: RELATIVISTIC SINGULARITY & GRAVITATIONAL LENSING ──
    vec3 renderSingularity(vec2 uv, float t, float live) {
      float time = t * 5.0 + live * 0.65;
      vec3 ro = vec3(0.0, 0.55 + sin(time * 0.3) * 0.25, -4.6);
      vec3 rd = normalize(vec3(uv, 1.55));
      rd.yz *= rot(0.11);
      rd.xy *= rot(sin(time * 0.22) * 0.12 - 0.24);

      vec3 p = ro;
      vec3 col = vec3(0.015, 0.014, 0.022);
      float bhRadius = 0.62;
      float glow = 0.0;
      bool swallowed = false;

      for (int i = 0; i < MAX_STEPS; i++) {
        float r = length(p);
        if (r < bhRadius) {
          swallowed = true;
          break;
        }
        // Gravitational light bending toward origin
        vec3 toCenter = -p / max(r, 0.001);
        float bend = 0.165 / (r * r + 0.04);
        rd = normalize(rd + toCenter * bend * 0.22);

        float stepLen = clamp(r * 0.14, 0.055, 0.42);
        vec3 nextP = p + rd * stepLen;

        // Volumetric relativistic accretion disk around y = 0
        float diskDist = abs(p.y);
        float radial = length(p.xz);
        if (radial > bhRadius * 1.15 && radial < 3.6 && diskDist < 0.34) {
          float ang = atan(p.z, p.x);
          float spiral = fbm(vec2(radial * 2.8 - time * 0.45, ang * 2.5 + radial * 3.8 - time * 1.2));
          float spiral2 = fbm(vec2(radial * 5.6 + time * 0.3, ang * 5.0 - time * 1.7));
          float band = exp(-diskDist * 14.0) * smoothstep(bhRadius * 1.12, bhRadius * 1.65, radial) * smoothstep(3.6, 1.35, radial);
          // Relativistic Doppler beaming (left approaching side hotter/brighter)
          float doppler = 0.72 + 0.58 * clamp(-p.x / max(radial, 0.2), -1.0, 1.0);
          vec3 innerHot = vec3(1.0, 0.88, 0.72);
          vec3 midCrim = vec3(0.95, 0.19, 0.18);
          vec3 outerEmber = vec3(0.32, 0.05, 0.09);
          vec3 dCol = mix(outerEmber, midCrim, smoothstep(3.1, 1.4, radial));
          dCol = mix(dCol, innerHot, smoothstep(1.55, 0.85, radial) * (0.65 + spiral * 0.5));
          float density = band * (0.45 + spiral * 0.65 + spiral2 * 0.35) * doppler;
          col += dCol * density * stepLen * 1.45;
        }

        // Razor photon sphere halo
        float photon = exp(-abs(r - bhRadius * 1.32) * 9.5);
        glow += photon * stepLen * 0.16;

        p = nextP;
        if (r > 12.0) break;
      }

      if (!swallowed) {
        // Lensed deep-space background starfield + subtle nebula dust
        vec2 starUv = vec2(atan(rd.z, rd.x) * 3.2, rd.y * 5.0);
        float sGrid = hash21(floor(starUv * 18.0));
        vec2 sCell = fract(starUv * 18.0) - 0.5;
        float star = smoothstep(0.14, 0.01, length(sCell)) * step(0.94, sGrid);
        float neb = fbm(starUv * 1.3 + vec2(time * 0.05, 0.0));
        col += vec3(0.14, 0.03, 0.05) * pow(neb, 2.2) * 0.65;
        col += mix(vec3(0.95, 0.92, 0.88), vec3(0.95, 0.3, 0.3), step(0.98, sGrid)) * star * 1.35;
      } else {
        col *= 0.96;
      }

      col += vec3(1.0, 0.34, 0.28) * glow * 1.15;
      return col;
    }

    // ── ACT II: RAYMARCHED OBSIDIAN MONOLITH CATHEDRAL & DARK ECLIPSE ──
    float mapCathedral(vec3 p, float flow, out float matId) {
      matId = 0.0;
      // Reflective obsidian floor
      float floorD = p.y + 1.15;

      // Infinite repeating monolithic colonnade along Z
      vec3 q = p;
      q.z = mod(q.z + flow, 3.2) - 1.6;
      float sideSign = sign(q.x);
      vec3 mP = q;
      mP.x = abs(mP.x) - 2.15;
      // Tiered brutalist monolith spire with recessed crimson vertical channel
      float mainTower = sdBox(mP - vec3(0.0, 0.85, 0.0), vec3(0.36, 2.6, 0.34));
      float innerTower = sdBox(vec3(abs(q.x) - 3.65, q.y - 1.35, mod(q.z + 1.6, 3.2) - 1.6), vec3(0.48, 3.2, 0.44));
      float archBeam = sdBox(vec3(q.x, q.y - 3.1, q.z), vec3(2.4, 0.14, 0.18));

      // Floating vertical crimson laser slit on inner face of each monolith
      float slit = sdBox(vec3(abs(q.x) - 1.78, q.y - 0.65, q.z), vec3(0.025, 1.35, 0.04));

      float solid = min(floorD, min(min(mainTower, innerTower), archBeam));
      if (slit < solid) {
        matId = 2.0; // Emissive crimson slit
        return slit;
      }
      if (floorD <= mainTower && floorD <= innerTower && floorD <= archBeam) {
        matId = 1.0; // Wet obsidian grid floor
      } else {
        matId = 0.0; // Brushed basalt monolith
      }
      return solid;
    }

    vec3 calcCathedralNormal(vec3 p, float flow) {
      float m;
      vec2 e = vec2(0.004, 0.0);
      return normalize(vec3(
        mapCathedral(p + e.xyy, flow, m) - mapCathedral(p - e.xyy, flow, m),
        mapCathedral(p + e.yxy, flow, m) - mapCathedral(p - e.yxy, flow, m),
        mapCathedral(p + e.yyx, flow, m) - mapCathedral(p - e.yyx, flow, m)
      ));
    }

    vec3 renderCathedral(vec2 uv, float t, float live) {
      float flow = t * 9.5 + live * 1.4;
      vec3 ro = vec3(sin(t * PI * 2.0) * 0.28, -0.05 + cos(live * 0.5) * 0.06, 0.0);
      vec3 rd = normalize(vec3(uv, 1.32));

      // Horizon eclipse backdrop
      vec2 sunPos = vec2(0.0, 0.12);
      float sunDist = length(uv - sunPos);
      float eclipseCore = smoothstep(0.205, 0.195, sunDist);
      float eclipseRim = exp(-abs(sunDist - 0.205) * 34.0) * 1.55;
      float eclipseGlow = exp(-sunDist * 3.8) * 0.65;
      vec3 skyCol = vec3(0.015, 0.014, 0.02)
        + vec3(0.92, 0.18, 0.18) * eclipseGlow
        + vec3(1.0, 0.62, 0.42) * eclipseRim;
      skyCol = mix(skyCol, vec3(0.008, 0.008, 0.012), eclipseCore);

      float dist = 0.0;
      float matId = 0.0;
      float crimsonAccum = 0.0;
      bool hit = false;

      for (int i = 0; i < MAX_STEPS; i++) {
        vec3 p = ro + rd * dist;
        float d = mapCathedral(p, flow, matId);
        if (matId > 1.5) {
          crimsonAccum += 0.018 / (abs(d) + 0.045);
        }
        if (d < 0.004) {
          hit = true;
          break;
        }
        dist += max(d * 0.82, 0.02);
        if (dist > 34.0) break;
      }

      vec3 col = skyCol;
      if (hit) {
        vec3 p = ro + rd * dist;
        vec3 n = calcCathedralNormal(p, flow);
        vec3 lightDir = normalize(vec3(0.0, 0.45, 1.0));
        float diff = max(dot(n, lightDir), 0.0);
        float spec = pow(max(dot(reflect(-lightDir, n), -rd), 0.0), 28.0);
        float fres = pow(1.0 - max(dot(n, -rd), 0.0), 4.0);

        if (matId > 1.5) {
          col = vec3(1.0, 0.28, 0.24) * 1.9;
        } else if (matId > 0.5) {
          // Wet specular obsidian floor with crisp crimson architectural grid + eclipse reflection
          vec2 gp = vec2(p.x, p.z + flow);
          vec2 grid = abs(fract(gp * 0.85 - 0.5) - 0.5) / max(0.012, dist * 0.016);
          float line = 1.0 - min(min(grid.x, grid.y), 1.0);
          float reflSun = exp(-abs(p.x) * (1.8 / max(1.0, dist * 0.22))) * 0.72;
          col = vec3(0.02, 0.02, 0.028)
            + vec3(0.88, 0.16, 0.18) * line * 0.52
            + vec3(0.95, 0.26, 0.22) * reflSun * (0.4 + fres * 0.8);
        } else {
          // Basalt monolith surface with crimson grazing rim light
          float rib = 0.85 + 0.15 * sin(p.y * 18.0);
          col = vec3(0.045, 0.044, 0.055) * rib
            + vec3(0.75, 0.16, 0.16) * (diff * 0.35 + fres * 0.75)
            + vec3(0.96, 0.86, 0.82) * spec * 0.45;
        }

        float fog = 1.0 - exp(-dist * dist * 0.0052);
        col = mix(col, skyCol, clamp(fog, 0.0, 1.0));
      }

      col += vec3(0.95, 0.18, 0.18) * min(crimsonAccum * 0.11, 0.85);
      return col;
    }

    // ── ACT III: 4D HYPER-POLYTOPE & SACRED ASTROLABE REACTOR ──
    float mapAstrolabe(vec3 p, float time, out float matId) {
      matId = 0.0;
      vec3 rp = p;
      rp.xz *= rot(time * 0.55);
      rp.xy *= rot(time * 0.38);

      // Pulsing incandescent inner core
      float core = length(p) - (0.34 + sin(time * 2.4) * 0.03);

      // Folded crystalline octahedral cage (carved shell)
      float octOuter = sdOctahedron(rp, 1.18);
      float octHollow = -(length(rp) - 0.82);
      float cage = max(octOuter, octHollow);
      // Carve geometric slits into faces
      vec3 cp = abs(rp);
      float carve = min(min(sdBox(cp, vec3(0.18, 1.4, 0.18)), sdBox(cp, vec3(1.4, 0.18, 0.18))), sdBox(cp, vec3(0.18, 0.18, 1.4)));
      cage = max(cage, -carve);

      // Three orthogonal counter-rotating machined astrolabe gimbals
      vec3 g1 = p; g1.xy *= rot(time * 0.7); g1.yz *= rot(0.45);
      float ring1 = sdTorus(g1, vec2(1.42, 0.032));

      vec3 g2 = p; g2.yz *= rot(-time * 0.85 + 0.9); g2.xz *= rot(0.6);
      float ring2 = sdTorus(g2, vec2(1.68, 0.026));

      vec3 g3 = p; g3.xz *= rot(time * 0.42); g3.xy *= rot(1.25);
      float ring3 = sdTorus(g3, vec2(1.92, 0.018));

      float rings = min(ring1, min(ring2, ring3));
      float d = min(core, min(cage, rings));

      if (d == core) matId = 2.0;
      else if (d == rings) matId = 1.0;
      else matId = 0.0;
      return d;
    }

    vec3 calcAstrolabeNormal(vec3 p, float time) {
      float m;
      vec2 e = vec2(0.003, 0.0);
      return normalize(vec3(
        mapAstrolabe(p + e.xyy, time, m) - mapAstrolabe(p - e.xyy, time, m),
        mapAstrolabe(p + e.yxy, time, m) - mapAstrolabe(p - e.yxy, time, m),
        mapAstrolabe(p + e.yyx, time, m) - mapAstrolabe(p - e.yyx, time, m)
      ));
    }

    vec3 renderAstrolabe(vec2 uv, float t, float live) {
      float time = t * 5.2 + live * 0.72;
      vec3 ro = vec3(0.0, 0.0, -4.3);
      vec3 rd = normalize(vec3(uv, 1.48));

      // Subtle polar radial field behind the reactor
      float r2d = length(uv);
      float ang2d = atan(uv.y, uv.x);
      float spokes = pow(0.5 + 0.5 * cos(ang2d * 24.0 + time * 0.4), 16.0) * smoothstep(0.95, 0.18, r2d) * 0.14;
      vec3 col = vec3(0.016, 0.015, 0.022) + vec3(0.85, 0.18, 0.2) * (exp(-r2d * 2.8) * 0.34 + spokes);

      float dist = 0.0;
      float matId = 0.0;
      float coreGlow = 0.0;
      bool hit = false;

      for (int i = 0; i < MAX_STEPS; i++) {
        vec3 p = ro + rd * dist;
        float d = mapAstrolabe(p, time, matId);
        float cDist = length(p) - 0.35;
        coreGlow += 0.016 / (abs(cDist) + 0.14);
        if (d < 0.0035) {
          hit = true;
          break;
        }
        dist += max(d * 0.85, 0.018);
        if (dist > 12.0) break;
      }

      if (hit) {
        vec3 p = ro + rd * dist;
        vec3 n = calcAstrolabeNormal(p, time);
        vec3 l1 = normalize(vec3(1.2, 1.5, -1.6));
        vec3 l2 = normalize(vec3(-1.4, -0.8, 0.6));
        float d1 = max(dot(n, l1), 0.0);
        float d2 = max(dot(n, l2), 0.0);
        float spec = pow(max(dot(reflect(-l1, n), -rd), 0.0), 42.0);
        float fres = pow(1.0 - max(dot(n, -rd), 0.0), 3.2);

        if (matId > 1.5) {
          col = mix(vec3(0.95, 0.16, 0.18), vec3(1.0, 0.86, 0.72), max(dot(n, -rd), 0.0)) * 1.65;
        } else if (matId > 0.5) {
          // Machined silver-crimson precision gimbal rings
          col = vec3(0.08, 0.08, 0.10) + vec3(0.92, 0.90, 0.86) * (d1 * 0.55 + spec * 1.1) + vec3(0.92, 0.22, 0.22) * (d2 * 0.45 + fres * 0.7);
        } else {
          // Sculpted obsidian-chrome polytope shell
          col = vec3(0.03, 0.03, 0.04)
            + vec3(0.94, 0.92, 0.88) * (d1 * 0.42 + spec * 0.95)
            + vec3(0.95, 0.2, 0.2) * (fres * 0.88 + d2 * 0.32);
        }
      }

      col += vec3(0.96, 0.22, 0.20) * min(coreGlow * 0.08, 0.78);
      return col;
    }

    // ── ACT IV: DOMAIN-WARPED CATHODE FLUID & CAUSTIC INTERFERENCE ──
    float fluidHeight(vec2 p, float time) {
      vec2 q = vec2(
        fbm(p * 1.35 + vec2(time * 0.18, -time * 0.14)),
        fbm(p * 1.35 + vec2(-time * 0.16 + 4.2, time * 0.21 + 1.8))
      );
      vec2 r = vec2(
        fbm(p * 2.1 + q * 2.4 + vec2(1.7, 9.2) + time * 0.12),
        fbm(p * 2.1 + q * 2.4 + vec2(8.3, 2.8) - time * 0.15)
      );
      float h = fbm(p * 1.9 + r * 2.2);
      // Standing wave moire ripples
      float wave = sin(length(p - vec2(sin(time * 0.4) * 0.7, cos(time * 0.35) * 0.4)) * 11.0 - time * 2.4) * 0.065;
      float wave2 = sin(length(p + vec2(sin(time * 0.4) * 0.7, cos(time * 0.35) * 0.4)) * 11.0 - time * 2.4) * 0.065;
      return h + wave + wave2;
    }

    vec3 renderFluid(vec2 uv, float t, float live) {
      float time = t * 5.5 + live * 0.65;
      vec2 p = uv * 1.85;
      float h = fluidHeight(p, time);
      vec2 e = vec2(0.012, 0.0);
      float hx = fluidHeight(p + e.xy, time);
      float hy = fluidHeight(p + e.yx, time);
      vec3 n = normalize(vec3((h - hx) * 7.5, (h - hy) * 7.5, 1.0));

      vec3 l1 = normalize(vec3(0.65, 0.55, 0.7));
      vec3 l2 = normalize(vec3(-0.75, -0.4, 0.6));
      float spec1 = pow(max(dot(reflect(-l1, n), vec3(0.0, 0.0, 1.0)), 0.0), 26.0);
      float spec2 = pow(max(dot(reflect(-l2, n), vec3(0.0, 0.0, 1.0)), 0.0), 18.0);
      float diff = max(dot(n, l1), 0.0);

      // Sharp topographic caustic contour lines
      float contour = smoothstep(0.055, 0.008, abs(fract(h * 11.0) - 0.5));
      vec3 baseObs = mix(vec3(0.015, 0.014, 0.022), vec3(0.16, 0.025, 0.035), smoothstep(0.32, 0.72, h));
      vec3 col = baseObs * (0.65 + diff * 0.9)
        + vec3(0.95, 0.22, 0.20) * (spec1 * 0.95 + contour * 0.42)
        + vec3(0.96, 0.88, 0.82) * (spec2 * 0.52 + pow(contour, 2.0) * 0.38);
      return col;
    }

    // ── ACT V: INFINITE HYPERSPACE METRIC FOLD TUNNEL ──
    float mapTunnel(vec3 p, float flow, out float matId) {
      matId = 0.0;
      vec3 q = p;
      q.z += flow;
      // Gentle serpentine path twist
      q.xy *= rot(q.z * 0.14);
      // Fold space into symmetric octagonal architectural ribs
      float ang = atan(q.y, q.x);
      float seg = TAU / 8.0;
      float sector = mod(ang + seg * 0.5, seg) - seg * 0.5;
      float rad = length(q.xy);
      vec2 fp = vec2(cos(sector), sin(sector)) * rad;

      float shell = 2.05 - fp.x;
      // Repeating metallic structural ribs along Z
      float zMod = mod(q.z, 1.15) - 0.575;
      float rib = sdBox(vec3(fp.x - 1.88, fp.y, zMod), vec3(0.18, 0.65, 0.09));
      float strip = sdBox(vec3(fp.x - 1.78, fp.y, zMod), vec3(0.03, 0.52, 0.025));

      float solid = min(shell, rib);
      if (strip < solid) {
        matId = 1.0; // Emissive crimson ring strip
        return strip;
      }
      return solid;
    }

    vec3 calcTunnelNormal(vec3 p, float flow) {
      float m;
      vec2 e = vec2(0.005, 0.0);
      return normalize(vec3(
        mapTunnel(p + e.xyy, flow, m) - mapTunnel(p - e.xyy, flow, m),
        mapTunnel(p + e.yxy, flow, m) - mapTunnel(p - e.yxy, flow, m),
        mapTunnel(p + e.yyx, flow, m) - mapTunnel(p - e.yyx, flow, m)
      ));
    }

    vec3 renderTunnel(vec2 uv, float t, float live) {
      float flow = t * 14.0 + live * 2.2;
      vec3 ro = vec3(0.0, 0.0, 0.0);
      vec3 rd = normalize(vec3(uv, 1.18));
      rd.xy *= rot(t * 0.8 + live * 0.12);

      float dist = 0.0;
      float matId = 0.0;
      float glow = 0.0;
      bool hit = false;

      for (int i = 0; i < MAX_STEPS; i++) {
        vec3 p = ro + rd * dist;
        float d = mapTunnel(p, flow, matId);
        if (matId > 0.5) glow += 0.015 / (abs(d) + 0.05);
        if (d < 0.004) {
          hit = true;
          break;
        }
        dist += max(d * 0.78, 0.02);
        if (dist > 28.0) break;
      }

      vec3 coreFog = vec3(0.02, 0.012, 0.016) + vec3(0.95, 0.22, 0.20) * exp(-length(uv) * 3.2) * 0.95;
      vec3 col = coreFog;

      if (hit) {
        vec3 p = ro + rd * dist;
        vec3 n = calcTunnelNormal(p, flow);
        vec3 lDir = normalize(vec3(0.0, 0.0, 1.0));
        float fres = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
        float diff = max(dot(n, lDir), 0.0);
        if (matId > 0.5) {
          col = vec3(1.0, 0.34, 0.28) * 1.7;
        } else {
          col = vec3(0.032, 0.032, 0.042)
            + vec3(0.88, 0.86, 0.82) * diff * 0.34
            + vec3(0.92, 0.18, 0.18) * fres * 0.78;
        }
        float fog = 1.0 - exp(-dist * dist * 0.0085);
        col = mix(col, coreFog, clamp(fog, 0.0, 1.0));
      }

      col += vec3(0.95, 0.22, 0.22) * min(glow * 0.1, 0.72);
      return col;
    }

    vec3 sampleScene(vec2 uv, float p, float live) {
      // Smooth crossfade weights across all 5 high-fidelity acts
      float w1 = 1.0 - smoothstep(0.16, 0.24, p);
      float w2 = smoothstep(0.16, 0.24, p) * (1.0 - smoothstep(0.36, 0.44, p));
      float w3 = smoothstep(0.36, 0.44, p) * (1.0 - smoothstep(0.56, 0.64, p));
      float w4 = smoothstep(0.56, 0.64, p) * (1.0 - smoothstep(0.76, 0.84, p));
      float w5 = smoothstep(0.76, 0.84, p);

      vec3 col = vec3(0.0);
      if (w1 > 0.005) col += renderSingularity(uv, clamp(p / 0.24, 0.0, 1.0), live) * w1;
      if (w2 > 0.005) col += renderCathedral(uv, clamp((p - 0.16) / 0.28, 0.0, 1.0), live) * w2;
      if (w3 > 0.005) col += renderAstrolabe(uv, clamp((p - 0.36) / 0.28, 0.0, 1.0), live) * w3;
      if (w4 > 0.005) col += renderFluid(uv, clamp((p - 0.56) / 0.28, 0.0, 1.0), live) * w4;
      if (w5 > 0.005) col += renderTunnel(uv, clamp((p - 0.76) / 0.24, 0.0, 1.0), live) * w5;
      return col;
    }

    void main() {
      vec2 fragUv = vUv;
      vec2 aspectUv = (fragUv - 0.5) * vec2(uResolution.x / max(1.0, uResolution.y), 1.0) * 2.0;

      // Subtle optical edge chromatic dispersion
      float r2 = dot(fragUv - 0.5, fragUv - 0.5);
      vec2 caOff = (fragUv - 0.5) * (0.011 + r2 * 0.018);

      vec3 baseCol = sampleScene(aspectUv, uProgress, uTime);
      vec3 redShift = sampleScene(aspectUv + caOff * 1.4, uProgress, uTime);
      vec3 col = vec3(mix(baseCol.r, redShift.r, 0.42), baseCol.g, baseCol.b * 0.98);

      // Filmic ACES-like tone curve for lush highlights & obsidian blacks
      col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
      col = pow(clamp(col, 0.0, 1.0), vec3(0.95));

      // Fine phosphor CRT micro-scanlines & organic grain
      float scan = 0.93 + 0.07 * sin(fragUv.y * uResolution.y * 1.4);
      float grain = (hash21(fragUv * uResolution + fract(uTime * 17.0)) - 0.5) * 0.032;
      col = col * scan + grain;

      // Deep optical vignette
      float vig = smoothstep(0.92, 0.22, length(fragUv - 0.5) * 1.15);
      col *= mix(0.28, 1.0, vig);

      // Minimal crisp geometric corner registration ticks (pure geometry, zero text)
      vec2 px = fragUv * uResolution;
      vec2 edge = min(px, uResolution - px);
      float pad = min(uResolution.x, uResolution.y) * 0.042;
      float arm = min(uResolution.x, uResolution.y) * 0.026;
      bool hArm = abs(edge.y - pad) < 1.2 && edge.x >= pad && edge.x <= pad + arm;
      bool vArm = abs(edge.x - pad) < 1.2 && edge.y >= pad && edge.y <= pad + arm;
      if (hArm || vArm) {
        col = mix(col, vec3(0.91, 0.23, 0.23), 0.62);
      }

      gl_FragColor = vec4(col, 1.0);
    }
  `;
}

export function createSequenceReel({ canvas, sliderEl, onFrameChange }) {
  const noop = { setProgress: () => {}, setFrame: () => {}, renderTick: () => {}, destroy: () => {} };
  if (!canvas) return noop;

  const isSoftwareGl = detectSoftwareWebGL();
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return noop;
  }

  renderer.setClearColor(0x040407, 1);
  const dpr = isSoftwareGl ? 0.72 : Math.min(window.devicePixelRatio || 1, 1.6);
  renderer.setPixelRatio(dpr);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    uProgress: { value: 0 },
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(1280, 720) },
  };

  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: buildFragmentShader(isSoftwareGl ? 34 : 58),
    uniforms,
    depthTest: false,
    depthWrite: false,
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  scene.add(quad);

  let currentFrame = 0;
  let liveTime = 0;
  let lastSwDrawAt = 0;

  function renderNow() {
    uniforms.uProgress.value = currentFrame / (FRAME_COUNT - 1);
    uniforms.uTime.value = liveTime;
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
    const curDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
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
    if (ensureSize(true)) {
      renderNow();
    }
  }

  function drawFrame(frameIndex, { fromInput = false } = {}) {
    const clamped = Math.max(0, Math.min(FRAME_COUNT - 1, Math.floor(frameIndex)));
    const changed = clamped !== currentFrame;
    currentFrame = clamped;
    if (ensureSize(false)) {
      renderNow();
    }
    if (sliderEl && !fromInput && document.activeElement !== sliderEl) {
      sliderEl.value = String(clamped);
    }
    if (changed && !fromInput && typeof onFrameChange === 'function') {
      onFrameChange(clamped);
    }
  }

  if (sliderEl) {
    sliderEl.max = String(FRAME_COUNT - 1);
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
  resize();

  return {
    setProgress(progress) {
      const clampedP = clamp01(progress);
      drawFrame(Math.min(FRAME_COUNT - 1, Math.floor(clampedP * FRAME_COUNT)));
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
      if (isSoftwareGl && performance.now() - lastSwDrawAt < 135) return;
      renderNow();
    },
    destroy() {
      window.removeEventListener('resize', resize);
      resizeObserver?.disconnect();
      quad.geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
