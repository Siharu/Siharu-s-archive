// sequence-reel.js — High-Fidelity 5-Act Real-Time 3D WebGL / GLSL Raymarched Demoscene
// Pure procedural volumetric & SDF raymarched obsidian-crimson cinema
// Zero gallery images · Zero letters, words, or digits inside the viewport

import * as THREE from 'three';

export const FRAME_COUNT = 120;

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
      for (int i = 0; i < 4; i++) {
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

    float sdSegment2D(vec2 p, vec2 a, vec2 b) {
      vec2 pa = p - a, ba = b - a;
      float h = clamp(dot(pa, ba) / max(0.0001, dot(ba, ba)), 0.0, 1.0);
      return length(pa - ba * h);
    }

    // Pure procedural cryptic astral glyph (zero letters/digits — abstract sacred line-geometry)
    float crypticGlyph(vec2 uv, float seed) {
      vec2 p = uv;
      float r1 = hash21(vec2(seed, 1.37));
      float r2 = hash21(vec2(seed, 5.91));
      float r3 = hash21(vec2(seed, 9.43));
      float d = 1e5;

      // Vertical spine or twin parallel rails
      if (r1 > 0.35) {
        d = min(d, sdSegment2D(p, vec2(0.0, -0.34), vec2(0.0, 0.34)));
      } else {
        d = min(d, sdSegment2D(p, vec2(-0.14, -0.30), vec2(-0.14, 0.30)));
        d = min(d, sdSegment2D(p, vec2(0.14, -0.30), vec2(0.14, 0.30)));
      }

      // Inscribed eclipse ring or diamond seal
      if (r2 > 0.48) {
        float ringR = 0.16 + r3 * 0.09;
        d = min(d, abs(length(p - vec2(0.0, (r1 - 0.5) * 0.18)) - ringR));
      } else {
        vec2 dp = abs(p);
        d = min(d, abs(dp.x + dp.y - (0.22 + r3 * 0.08)) * 0.7071);
      }

      // Cryptic diagonal chevron / bar stroke
      float dir = r3 > 0.5 ? 1.0 : -1.0;
      d = min(d, sdSegment2D(p, vec2(-0.24, -0.14 * dir), vec2(0.24, 0.14 * dir)));
      if (r1 + r2 > 1.05) {
        d = min(d, sdSegment2D(p, vec2(-0.20, 0.24), vec2(0.20, 0.24)));
      }
      // Small terminal node dot
      d = min(d, length(p - vec2(0.0, -0.34 * dir)) - 0.035);

      return smoothstep(0.036, 0.008, d);
    }

    // Sacred astrometric cipher seal floating in screen/polar space
    float crypticSealOverlay(vec2 uv, float time, float phase) {
      float r = length(uv);
      float ang = atan(uv.y, uv.x);

      // Outer segmented azimuth ring with slow counter-rotation
      float ringA = smoothstep(0.006, 0.0012, abs(r - 0.78));
      float segA = smoothstep(0.15, 0.28, sin(ang * 6.0 + time * 0.35 + phase));
      float ticksA = smoothstep(0.018, 0.004, abs(r - 0.815)) * pow(0.5 + 0.5 * cos(ang * 48.0 - time * 0.2), 14.0);

      // Inner cryptic broken harmonic ring
      float ringB = smoothstep(0.005, 0.001, abs(r - 0.52));
      float segB = smoothstep(0.05, 0.22, cos(ang * 3.0 - time * 0.45 + phase * 1.7));

      // Delicate rotating triadic alignment vectors (inscribed triangle hairlines)
      vec2 tu = uv * rot(time * 0.18 + phase * 0.5);
      float aTri = mod(atan(tu.y, tu.x) + PI / 3.0, TAU / 3.0) - PI / 3.0;
      float triDist = abs(cos(aTri) * length(tu) - 0.38);
      float triLine = smoothstep(0.0045, 0.001, triDist) * step(length(tu), 0.78);

      // Cardinal needle ticks
      float crossH = smoothstep(0.003, 0.0008, abs(uv.y)) * smoothstep(0.92, 0.72, abs(uv.x)) * smoothstep(0.56, 0.62, abs(uv.x));
      float crossV = smoothstep(0.003, 0.0008, abs(uv.x)) * smoothstep(0.92, 0.72, abs(uv.y)) * smoothstep(0.56, 0.62, abs(uv.y));

      return ringA * segA * 0.42 + ticksA * 0.55 + ringB * segB * 0.36 + triLine * 0.24 + (crossH + crossV) * 0.48;
    }

    // ── ACT I: CYGNUS SINGULARITY & CELESTIAL CIPHER SEAL ──
    vec3 renderSingularity(vec2 uv, float t, float live) {
      float time = t * 5.0 + live * 0.65;
      vec3 ro = vec3(0.0, 0.52 + sin(time * 0.3) * 0.22, -4.65);
      vec3 rd = normalize(vec3(uv, 1.56));
      rd.yz *= rot(0.10);
      rd.xy *= rot(sin(time * 0.22) * 0.11 - 0.22);

      vec3 p = ro;
      vec3 col = vec3(0.011, 0.013, 0.022);
      float bhRadius = 0.62;
      float glow = 0.0;
      float jetGlow = 0.0;
      bool swallowed = false;

      for (int i = 0; i < MAX_STEPS; i++) {
        float r = length(p);
        if (r < bhRadius) {
          swallowed = true;
          break;
        }
        vec3 toCenter = -p / max(r, 0.001);
        float bend = 0.168 / (r * r + 0.04);
        rd = normalize(rd + toCenter * bend * 0.22);

        float stepLen = clamp(r * 0.135, 0.052, 0.40);
        vec3 nextP = p + rd * stepLen;

        // Volumetric relativistic accretion disk with Doppler sapphire-gold-crimson shift
        float diskDist = abs(p.y);
        float radial = length(p.xz);
        if (radial > bhRadius * 1.14 && radial < 3.85 && diskDist < 0.34) {
          float ang = atan(p.z, p.x);
          float spiral = fbm(vec2(radial * 2.9 - time * 0.48, ang * 2.5 + radial * 4.0 - time * 1.25));
          float spiral2 = fbm(vec2(radial * 5.8 + time * 0.32, ang * 5.0 - time * 1.75));
          float band = exp(-diskDist * 14.5) * smoothstep(bhRadius * 1.10, bhRadius * 1.62, radial) * smoothstep(3.85, 1.32, radial);
          float doppler = 0.70 + 0.62 * clamp(-p.x / max(radial, 0.2), -1.0, 1.0);
          vec3 innerHot = vec3(1.0, 0.90, 0.74);
          vec3 midCrim = vec3(0.96, 0.20, 0.20);
          vec3 outerSapphire = vec3(0.16, 0.28, 0.48);
          vec3 dCol = mix(outerSapphire, midCrim, smoothstep(3.45, 1.55, radial));
          dCol = mix(dCol, innerHot, smoothstep(1.52, 0.82, radial) * (0.62 + spiral * 0.52));
          float density = band * (0.44 + spiral * 0.68 + spiral2 * 0.36) * doppler;
          col += dCol * density * stepLen * 1.52;
        }

        // Relativistic polar energy needles
        float polarRad = length(p.xz);
        if (abs(p.y) > bhRadius * 0.95 && abs(p.y) < 4.5 && polarRad < 0.45) {
          float cone = 0.06 + abs(p.y) * 0.065;
          float beam = exp(-pow(polarRad / cone, 2.0)) * smoothstep(4.5, 0.9, abs(p.y));
          float knot = 0.65 + 0.35 * sin(abs(p.y) * 5.5 - time * 3.8);
          jetGlow += beam * knot * stepLen * 0.19;
        }

        float photon = exp(-abs(r - bhRadius * 1.30) * 10.5);
        glow += photon * stepLen * 0.17;

        p = nextP;
        if (r > 12.0) break;
      }

      if (!swallowed) {
        vec2 starUv = vec2(atan(rd.z, rd.x) * 3.2, rd.y * 5.0);
        float sGrid = hash21(floor(starUv * 18.0));
        vec2 sCell = fract(starUv * 18.0) - 0.5;
        float star = smoothstep(0.13, 0.01, length(sCell)) * step(0.935, sGrid);
        float neb = fbm(starUv * 1.35 + vec2(time * 0.05, 0.0));
        col += mix(vec3(0.08, 0.14, 0.24), vec3(0.22, 0.04, 0.07), neb) * pow(neb, 1.9) * 0.68;
        col += mix(vec3(0.88, 0.93, 1.0), vec3(1.0, 0.54, 0.36), step(0.975, sGrid)) * star * 1.4;
      }

      col += vec3(1.0, 0.46, 0.30) * glow * 1.18;
      col += vec3(0.45, 0.72, 1.0) * jetGlow * 0.62 + vec3(1.0, 0.28, 0.28) * jetGlow * 0.55;

      // Subtle orbiting cryptic astrometric seal around the singularity
      float seal = crypticSealOverlay(uv, time, 0.4);
      col += mix(vec3(0.94, 0.72, 0.36), vec3(0.96, 0.24, 0.24), 0.55) * seal * 0.42;
      return col;
    }

    // ── ACT II: OBSIDIAN MONOLITH CATHEDRAL & CRYPTIC ECLIPSE ──
    float mapCathedral(vec3 p, float flow, out float matId) {
      matId = 0.0;
      float floorD = p.y + 1.15;

      vec3 q = p;
      q.z = mod(q.z + flow, 3.2) - 1.6;
      vec3 mP = q;
      mP.x = abs(mP.x) - 2.15;

      // Chamfered monolithic spires + overhead ribbed archways
      float mainTower = sdBox(mP - vec3(0.0, 0.85, 0.0), vec3(0.36, 2.6, 0.34)) - 0.025;
      float innerTower = sdBox(vec3(abs(q.x) - 3.65, q.y - 1.35, mod(q.z + 1.6, 3.2) - 1.6), vec3(0.46, 3.2, 0.42)) - 0.03;
      float archBeam = sdBox(vec3(q.x, q.y - 3.05, q.z), vec3(2.45, 0.13, 0.16));
      float slit = sdBox(vec3(abs(q.x) - 1.77, q.y - 0.65, q.z), vec3(0.022, 1.45, 0.036));

      float solid = min(floorD, min(min(mainTower, innerTower), archBeam));
      if (slit < solid) {
        matId = 2.0;
        return slit;
      }
      matId = (floorD <= mainTower && floorD <= innerTower && floorD <= archBeam) ? 1.0 : 0.0;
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
      vec3 ro = vec3(sin(t * PI * 2.0) * 0.26, -0.05 + cos(live * 0.5) * 0.05, 0.0);
      vec3 rd = normalize(vec3(uv, 1.32));

      // Cryptic eclipsed sun with volumetric god-rays
      vec2 sunPos = vec2(0.0, 0.12);
      vec2 toSun = uv - sunPos;
      float sunDist = length(toSun);
      float sunAng = atan(toSun.y, toSun.x);
      float godRays = pow(0.5 + 0.5 * cos(sunAng * 12.0 + live * 0.25), 5.0) * exp(-sunDist * 2.4) * 0.36;
      float eclipseCore = smoothstep(0.205, 0.194, sunDist);
      float eclipseRim = exp(-abs(sunDist - 0.205) * 38.0) * 1.75;
      float eclipseGlow = exp(-sunDist * 3.6) * 0.68;

      vec3 skyCol = vec3(0.012, 0.013, 0.022)
        + vec3(0.92, 0.18, 0.20) * (eclipseGlow + godRays)
        + vec3(1.0, 0.72, 0.42) * eclipseRim;
      skyCol = mix(skyCol, vec3(0.006, 0.007, 0.011), eclipseCore);
      // Faint cryptic halo ring around the eclipse
      float haloSeal = smoothstep(0.005, 0.001, abs(sunDist - 0.34)) * smoothstep(0.1, 0.3, sin(sunAng * 8.0 - live * 0.4));
      skyCol += vec3(0.95, 0.68, 0.36) * haloSeal * 0.55;

      float dist = 0.0;
      float matId = 0.0;
      float crimsonAccum = 0.0;
      bool hit = false;

      for (int i = 0; i < MAX_STEPS; i++) {
        vec3 p = ro + rd * dist;
        float d = mapCathedral(p, flow, matId);
        if (matId > 1.5) crimsonAccum += 0.017 / (abs(d) + 0.045);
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
        float spec = pow(max(dot(reflect(-lightDir, n), -rd), 0.0), 32.0);
        float fres = pow(1.0 - max(dot(n, -rd), 0.0), 3.6);

        if (matId > 1.5) {
          col = vec3(1.0, 0.36, 0.24) * 1.95;
        } else if (matId > 0.5) {
          vec2 gp = vec2(p.x, p.z + flow);
          vec2 grid = abs(fract(gp * 0.85 - 0.5) - 0.5) / max(0.012, dist * 0.016);
          float line = 1.0 - min(min(grid.x, grid.y), 1.0);
          float reflSun = exp(-abs(p.x) * (1.7 / max(1.0, dist * 0.22))) * 0.78;
          col = vec3(0.016, 0.018, 0.026)
            + vec3(0.92, 0.19, 0.20) * line * 0.48
            + vec3(0.98, 0.42, 0.24) * reflSun * (0.4 + fres * 0.85)
            + vec3(0.24, 0.54, 0.86) * fres * 0.14;
        } else {
          // Etched glowing cryptic rune-glyphs inlaid into the dark basalt monolith faces
          float colIndex = floor((p.z + flow) / 3.2);
          float zLocal = mod(p.z + flow, 3.2) - 1.6;
          vec2 gUv = vec2(zLocal * 1.35, fract(p.y * 0.72) - 0.5);
          float glyphRow = floor(p.y * 0.72);
          float glyph = crypticGlyph(gUv * 1.35, colIndex * 7.3 + glyphRow * 3.1 + sign(p.x) * 2.0);
          float glyphMask = smoothstep(0.45, 0.1, abs(zLocal)) * step(abs(n.x), 0.95);
          float pulse = 0.55 + 0.45 * sin(live * 2.4 + colIndex * 1.4 - p.y * 0.9);
          float rib = 0.86 + 0.14 * sin(p.y * 18.0);
          col = vec3(0.036, 0.038, 0.052) * rib
            + vec3(0.84, 0.18, 0.18) * (diff * 0.34 + fres * 0.78)
            + vec3(0.30, 0.64, 0.96) * fres * 0.18
            + vec3(0.98, 0.88, 0.78) * spec * 0.48
            + mix(vec3(0.98, 0.24, 0.22), vec3(1.0, 0.76, 0.40), pulse) * glyph * glyphMask * (0.75 + pulse * 0.65);
        }

        float fog = 1.0 - exp(-dist * dist * 0.0050);
        col = mix(col, skyCol, clamp(fog, 0.0, 1.0));
      }

      col += vec3(0.96, 0.20, 0.20) * min(crimsonAccum * 0.11, 0.88);
      return col;
    }

    // ── ACT III: CRYPTIC ASTROLABE RELIQUARY & SACRED CIPHER RINGS ──
    float mapAstrolabe(vec3 p, float time, out float matId) {
      matId = 0.0;
      vec3 rp = p;
      rp.xz *= rot(time * 0.55);
      rp.xy *= rot(time * 0.38);

      float core = length(p) - (0.34 + sin(time * 2.4) * 0.03);

      float octOuter = sdOctahedron(rp, 1.18);
      float octHollow = -(length(rp) - 0.82);
      float cage = max(octOuter, octHollow);
      vec3 cp = abs(rp);
      float carve = min(min(sdBox(cp, vec3(0.18, 1.4, 0.18)), sdBox(cp, vec3(1.4, 0.18, 0.18))), sdBox(cp, vec3(0.18, 0.18, 1.4)));
      cage = max(cage, -carve);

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
      vec3 ro = vec3(0.0, 0.0, -4.35);
      vec3 rd = normalize(vec3(uv, 1.48));

      float r2d = length(uv);
      float ang2d = atan(uv.y, uv.x);
      float spokes = pow(0.5 + 0.5 * cos(ang2d * 24.0 + time * 0.4), 16.0) * smoothstep(0.95, 0.18, r2d) * 0.14;
      float seal = crypticSealOverlay(uv, time * 0.9, 1.8);
      vec3 col = vec3(0.012, 0.013, 0.022)
        + vec3(0.88, 0.18, 0.20) * (exp(-r2d * 2.8) * 0.36 + spokes)
        + vec3(0.92, 0.70, 0.36) * seal * 0.45;

      // Orbiting miniature cryptic sigils suspended in polar constellation
      for (int ki = 0; ki < 4; ki++) {
        float k = float(ki);
        float ga = k * (TAU * 0.25) + time * 0.24;
        vec2 gCenter = vec2(cos(ga), sin(ga)) * 0.68;
        float gVal = crypticGlyph((uv - gCenter) * 4.2, k * 5.7 + 1.1);
        col += vec3(0.98, 0.62, 0.38) * gVal * 0.55;
      }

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
        float spec = pow(max(dot(reflect(-l1, n), -rd), 0.0), 46.0);
        float fres = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);

        if (matId > 1.5) {
          col = mix(vec3(0.98, 0.18, 0.18), vec3(1.0, 0.90, 0.72), max(dot(n, -rd), 0.0)) * 1.8;
        } else if (matId > 0.5) {
          // Machined titanium & Kapton-gold cipher ticks along gimbals
          float notch = step(0.84, fract(atan(p.y, p.x) * 9.0 + p.z * 6.0));
          col = vec3(0.06, 0.07, 0.10)
            + vec3(0.92, 0.90, 0.88) * (d1 * 0.58 + spec * 1.2)
            + vec3(0.95, 0.68, 0.32) * (notch * 0.55 + fres * 0.38)
            + vec3(0.94, 0.22, 0.22) * (d2 * 0.45 + fres * 0.55);
        } else {
          col = vec3(0.026, 0.028, 0.040)
            + vec3(0.94, 0.92, 0.90) * (d1 * 0.42 + spec * 1.05)
            + vec3(0.30, 0.70, 0.98) * fres * 0.28
            + vec3(0.96, 0.20, 0.20) * (fres * 0.88 + d2 * 0.32);
        }
      }

      col += vec3(0.98, 0.26, 0.20) * min(coreGlow * 0.085, 0.84);
      return col;
    }

    // ── ACT IV: CRYPTIC SIGNAL BATHYMETRY & FERROFLUID INTERFERENCE ──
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
      float wave = sin(length(p - vec2(sin(time * 0.4) * 0.7, cos(time * 0.35) * 0.4)) * 11.0 - time * 2.4) * 0.068;
      float wave2 = sin(length(p + vec2(sin(time * 0.4) * 0.7, cos(time * 0.35) * 0.4)) * 11.0 - time * 2.4) * 0.068;
      return h + wave + wave2;
    }

    vec3 renderFluid(vec2 uv, float t, float live) {
      float time = t * 5.5 + live * 0.65;
      vec2 p = uv * 1.85;
      float h = fluidHeight(p, time);
      vec2 e = vec2(0.012, 0.0);
      float hx = fluidHeight(p + e.xy, time);
      float hy = fluidHeight(p + e.yx, time);
      vec3 n = normalize(vec3((h - hx) * 7.8, (h - hy) * 7.8, 1.0));

      vec3 l1 = normalize(vec3(0.65, 0.55, 0.7));
      vec3 l2 = normalize(vec3(-0.75, -0.4, 0.6));
      float spec1 = pow(max(dot(reflect(-l1, n), vec3(0.0, 0.0, 1.0)), 0.0), 28.0);
      float spec2 = pow(max(dot(reflect(-l2, n), vec3(0.0, 0.0, 1.0)), 0.0), 20.0);
      float diff = max(dot(n, l1), 0.0);

      float contour = smoothstep(0.052, 0.007, abs(fract(h * 11.5) - 0.5));
      float goldContour = smoothstep(0.025, 0.004, abs(fract(h * 3.83) - 0.5));
      vec3 baseObs = mix(vec3(0.012, 0.014, 0.024), vec3(0.18, 0.025, 0.042), smoothstep(0.30, 0.74, h));

      // Cryptic resonant sonar seal emerging through the ferrofluid surface
      float seal = crypticSealOverlay(uv + n.xy * 0.04, time * 0.6, 3.1);
      float centerGlyph = crypticGlyph((uv + n.xy * 0.03) * 1.65, floor(time * 0.5) + 4.0);

      vec3 col = baseObs * (0.65 + diff * 0.9)
        + vec3(0.96, 0.22, 0.22) * (spec1 * 0.95 + contour * 0.44)
        + vec3(0.96, 0.74, 0.40) * (goldContour * 0.45 + seal * 0.34)
        + vec3(0.32, 0.68, 0.96) * spec2 * 0.42
        + vec3(1.0, 0.88, 0.76) * (pow(contour, 2.0) * 0.34 + centerGlyph * 0.42);
      return col;
    }

    // ── ACT V: THE CRYPTIC MONOLITH SANCTUM (SCULPTED APERTURE + FLOATING SIGIL RINGS) ──
    float mapTunnel(vec3 p, float flow, out float matId) {
      matId = 0.0;
      vec3 q = p;
      q.z += flow;

      // Subtle architectural counter-twist along depth
      float twist = q.z * 0.11 + sin(q.z * 0.22) * 0.18;
      q.xy *= rot(twist);

      // Fold into 6 majestic hexagonal monolith chambers (richer than blocky 8-box grid)
      float ang = atan(q.y, q.x);
      float seg = TAU / 6.0;
      float sector = mod(ang + seg * 0.5, seg) - seg * 0.5;
      float rad = length(q.xy);
      vec2 fp = vec2(cos(sector), sin(sector)) * rad;

      // Outer fluted obsidian vault wall
      float flute = sin(fp.y * 8.0) * 0.035;
      float shell = 2.38 + flute - fp.x;

      // Repeating chamfered monolithic archway ribs along Z
      float zPeriod = 1.65;
      float zMod = mod(q.z, zPeriod) - zPeriod * 0.5;
      // Sculpted tapering arch pillar with beveled edge
      float pillar = sdBox(vec3(fp.x - 2.02, fp.y, zMod), vec3(0.24, 0.46, 0.12)) - 0.04;
      // Sleek recessed crimson-gold light fin inlaid inside each rib
      float lightFin = sdBox(vec3(fp.x - 1.76, fp.y, zMod), vec3(0.022, 0.42, 0.018));

      // Floating suspended cryptic sanctuary portal ring every second bay
      float ringZ = mod(q.z + zPeriod * 0.5, zPeriod * 2.0) - zPeriod;
      float portalRing = length(vec2(rad - 1.24, ringZ)) - 0.028;

      float solid = min(shell, pillar);
      if (lightFin < solid && lightFin < portalRing) {
        matId = 1.0; // Emissive crimson-gold arch slit
        return lightFin;
      }
      if (portalRing < solid) {
        matId = 2.0; // Machined floating sanctuary ring
        return portalRing;
      }
      return solid;
    }

    vec3 calcTunnelNormal(vec3 p, float flow) {
      float m;
      vec2 e = vec2(0.0045, 0.0);
      return normalize(vec3(
        mapTunnel(p + e.xyy, flow, m) - mapTunnel(p - e.xyy, flow, m),
        mapTunnel(p + e.yxy, flow, m) - mapTunnel(p - e.yxy, flow, m),
        mapTunnel(p + e.yyx, flow, m) - mapTunnel(p - e.yyx, flow, m)
      ));
    }

    vec3 renderTunnel(vec2 uv, float t, float live) {
      float flow = t * 12.5 + live * 1.95;
      vec3 ro = vec3(sin(live * 0.45) * 0.08, cos(live * 0.35) * 0.06, 0.0);
      vec3 rd = normalize(vec3(uv, 1.26));
      rd.xy *= rot(t * 0.42 + live * 0.09);

      float dist = 0.0;
      float matId = 0.0;
      float finGlow = 0.0;
      float ringGlow = 0.0;
      bool hit = false;

      for (int i = 0; i < MAX_STEPS; i++) {
        vec3 p = ro + rd * dist;
        float d = mapTunnel(p, flow, matId);
        if (matId > 0.5 && matId < 1.5) finGlow += 0.014 / (abs(d) + 0.055);
        else if (matId > 1.5) ringGlow += 0.011 / (abs(d) + 0.065);
        if (d < 0.004) {
          hit = true;
          break;
        }
        dist += max(d * 0.78, 0.02);
        if (dist > 30.0) break;
      }

      // Radiant cryptic triple-ring sigil eye at the vanishing core + volumetric crepuscular shafts
      float r2d = length(uv);
      float ang2d = atan(uv.y, uv.x);
      float rays = pow(0.5 + 0.5 * cos(ang2d * 6.0 - live * 0.35), 4.0) * exp(-r2d * 2.1) * 0.55;
      float eyeRing1 = smoothstep(0.014, 0.002, abs(r2d - 0.15)) * 1.45;
      float eyeRing2 = smoothstep(0.010, 0.002, abs(r2d - 0.25)) * smoothstep(0.0, 0.25, sin(ang2d * 3.0 + live * 0.7)) * 1.1;
      float eyeCore = exp(-r2d * 5.2);
      float coreGlyph = crypticGlyph(uv * rot(-live * 0.22) * 3.4, 7.1);

      vec3 coreFog = vec3(0.010, 0.011, 0.018)
        + vec3(0.94, 0.18, 0.22) * (exp(-r2d * 2.7) * 0.85 + rays)
        + vec3(1.0, 0.76, 0.44) * (eyeCore * 1.15 + eyeRing1 * 0.75 + eyeRing2 * 0.55 + coreGlyph * 0.95)
        + vec3(0.28, 0.62, 0.96) * exp(-abs(r2d - 0.32) * 9.0) * 0.25;

      vec3 col = coreFog;

      if (hit) {
        vec3 p = ro + rd * dist;
        vec3 n = calcTunnelNormal(p, flow);
        vec3 lDir = normalize(vec3(0.0, 0.15, 1.0));
        vec3 lRim = normalize(vec3(-0.6, 0.8, -0.5));
        float fres = pow(1.0 - max(dot(n, -rd), 0.0), 2.8);
        float diff = max(dot(n, lDir), 0.0);
        float spec = pow(max(dot(reflect(-lRim, n), -rd), 0.0), 34.0);

        float zWorld = p.z + flow;
        float surge = pow(0.5 + 0.5 * sin(zWorld * 1.45 - live * 3.6), 5.0);

        if (matId > 1.5) {
          // Floating brushed titanium-gold portal ring with traveling cipher wave
          float pAng = atan(p.y, p.x);
          float dash = smoothstep(0.1, 0.3, cos(pAng * 12.0 + zWorld * 0.8 - live * 1.2));
          col = vec3(0.08, 0.09, 0.13)
            + vec3(0.95, 0.92, 0.88) * spec * 1.15
            + vec3(1.0, 0.72, 0.36) * (fres * 0.85 + dash * 0.92)
            + vec3(0.96, 0.22, 0.22) * (0.45 + surge * 0.75);
        } else if (matId > 0.5) {
          // Emissive crimson-gold arch slit
          col = mix(vec3(1.0, 0.26, 0.24), vec3(1.0, 0.82, 0.46), surge) * (1.65 + surge * 0.65);
        } else {
          // Brushed dark basalt-titanium chamber ribs with etched cryptic glyphs
          float bayId = floor(zWorld / 1.65);
          float faceAng = atan(p.y, p.x);
          float seg = TAU / 6.0;
          float faceIdx = floor((faceAng + PI) / seg);
          vec2 glyphUv = vec2(fract(zWorld * 0.606) - 0.5, fract((faceAng / seg) + 0.5) - 0.5);
          float glyph = crypticGlyph(glyphUv * 1.9, bayId * 5.3 + faceIdx * 2.7);

          col = vec3(0.022, 0.024, 0.036)
            + vec3(0.86, 0.88, 0.94) * (diff * 0.26 + spec * 0.62)
            + vec3(0.94, 0.20, 0.22) * fres * (0.68 + surge * 0.42)
            + vec3(0.24, 0.62, 0.96) * fres * 0.22
            + mix(vec3(0.96, 0.24, 0.24), vec3(1.0, 0.74, 0.38), surge) * glyph * (0.42 + surge * 0.62);
        }

        float fog = 1.0 - exp(-dist * dist * 0.0068);
        col = mix(col, coreFog, clamp(fog, 0.0, 1.0));
      }

      // Drifting backlit cosmic dust motes & volumetric arch glow
      vec2 dustGrid = uv * 9.0 + vec2(0.0, -live * 0.25);
      float dHash = hash21(floor(dustGrid));
      float dDot = smoothstep(0.09, 0.01, length(fract(dustGrid) - 0.5)) * step(0.91, dHash);

      col += vec3(0.98, 0.24, 0.22) * min(finGlow * 0.095, 0.78);
      col += vec3(1.0, 0.70, 0.36) * min(ringGlow * 0.075, 0.55);
      col += vec3(1.0, 0.86, 0.72) * dDot * 0.48 * smoothstep(1.2, 0.15, r2d);
      return col;
    }

    vec3 sampleScene(vec2 uv, float p, float live) {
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

      // Single-pass full raymarch + lightweight optical lens dispersion & anamorphic halation
      float r2 = dot(fragUv - 0.5, fragUv - 0.5);
      vec2 caOff = (fragUv - 0.5) * (0.009 + r2 * 0.015);
      vec3 col = sampleScene(aspectUv, uProgress, uTime);

      // Analytic chromatic prism split on subtle perimeter astrometric fringe (zero extra raymarch cost)
      float edgePrism = smoothstep(0.14, 0.48, r2);
      float sealR = crypticSealOverlay(aspectUv + caOff * 1.35, uTime * 0.55, uProgress * 6.0);
      float sealB = crypticSealOverlay(aspectUv - caOff * 1.15, uTime * 0.55, uProgress * 6.0);
      col += vec3(sealR * 0.16, 0.0, sealB * 0.18) * (0.35 + edgePrism * 0.65);

      // Subtle anamorphic optical halation bloom around bright crimson/gold highlights
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      float bright = smoothstep(0.68, 1.65, lum);
      float anamorphic = exp(-abs(aspectUv.y) * 14.0) * exp(-abs(aspectUv.x) * 1.8) * 0.14;
      col += col * bright * 0.24 + vec3(0.95, 0.32, 0.26) * anamorphic * (0.45 + bright * 0.8);
      col.r += edgePrism * bright * 0.08;
      col.b += edgePrism * (0.04 + bright * 0.06);

      // Filmic ACES tone curve for luminous highlights & obsidian depth
      col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
      col = pow(clamp(col, 0.0, 1.0), vec3(0.94));

      // Whisper-fine phosphor micro-scanlines & organic darkroom film grain
      float scan = 0.955 + 0.045 * sin(fragUv.y * uResolution.y * 1.35);
      float grain = (hash21(fragUv * uResolution + fract(uTime * 17.0)) - 0.5) * 0.026;
      col = col * scan + grain;

      // Deep optical vignette
      float vig = smoothstep(0.94, 0.22, length(fragUv - 0.5) * 1.14);
      col *= mix(0.28, 1.0, vig);

      // Crisp optical corner registration reticles + subtle midpoint alignment pips (zero text)
      vec2 px = fragUv * uResolution;
      vec2 edge = min(px, uResolution - px);
      float minDim = min(uResolution.x, uResolution.y);
      float pad = minDim * 0.042;
      float arm = minDim * 0.026;
      bool hArm = abs(edge.y - pad) < 1.2 && edge.x >= pad && edge.x <= pad + arm;
      bool vArm = abs(edge.x - pad) < 1.2 && edge.y >= pad && edge.y <= pad + arm;
      bool topPip = abs(px.x - uResolution.x * 0.5) < 1.1 && edge.y >= pad * 0.7 && edge.y <= pad * 1.15;
      if (hArm || vArm) {
        col = mix(col, vec3(0.94, 0.26, 0.26), 0.68);
      } else if (topPip) {
        col = mix(col, vec3(0.96, 0.72, 0.36), 0.45);
      }

      gl_FragColor = vec4(col, 1.0);
    }
  `;
}

export function createSequenceReel({ canvas, sliderEl, onFrameChange }) {
  const noop = { setProgress: () => {}, setFrame: () => {}, renderTick: () => {}, destroy: () => {} };
  if (!canvas) return noop;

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

  const isSoftwareGl = detectSoftwareGlFromContext(renderer.getContext());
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
    const curDpr = isSoftwareGl ? 0.65 : Math.min(window.devicePixelRatio || 1, 1.5);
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
