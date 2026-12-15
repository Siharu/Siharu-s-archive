import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COSMIC_STAGES,
  MOBILE_COSMIC_STAGES,
  CYGNUS_STARS,
  CYGNUS_EDGES,
  formatPowerOfTen,
  selectExperienceProfile,
  getStageTargetProgress,
  shouldTriggerBoundaryGlitch,
  evaluateCosmicStage,
  evaluateMobileCosmicStage,
  createGalacticHelixFrame,
  computeHelicalBodyPosition,
  fillHelicalTrailBuffer,
} from './cosmic-voyage-logic.js';

test('formatPowerOfTen formats cosmic meter scales with superscripts', () => {
  assert.equal(formatPowerOfTen(19), '10¹⁹ m');
  assert.equal(formatPowerOfTen(12.2), '10¹² m');
  assert.equal(formatPowerOfTen(6.8), '10⁷ m');
});

test('selectExperienceProfile separates desktop and mobile cleanly and honors URL override', () => {
  assert.equal(selectExperienceProfile({ width: 1440, isCoarsePointer: false }), 'desktop');
  assert.equal(selectExperienceProfile({ width: 390, isCoarsePointer: false }), 'mobile');
  assert.equal(selectExperienceProfile({ width: 1024, isCoarsePointer: true }), 'mobile');
  assert.equal(
    selectExperienceProfile({ width: 1440, isCoarsePointer: false, search: '?experience=mobile' }),
    'mobile'
  );
  assert.equal(
    selectExperienceProfile({ width: 390, isCoarsePointer: true, search: '?experience=desktop' }),
    'desktop'
  );
});

test('Cygnus constellation geometry defines valid named star nodes and connected edges', () => {
  const ids = new Set(CYGNUS_STARS.map((s) => s.id));
  assert.ok(ids.has('deneb'));
  assert.ok(ids.has('sadr'));
  assert.ok(ids.has('albireo'));
  assert.ok(ids.has('cygx1'));
  for (const [a, b] of CYGNUS_EDGES) {
    assert.ok(ids.has(a), `Missing star ${a}`);
    assert.ok(ids.has(b), `Missing star ${b}`);
  }
});

test('evaluateCosmicStage progresses smoothly from Cygnus -> Warp -> Sol -> Earth', () => {
  const cygnus = evaluateCosmicStage(0.05);
  assert.equal(cygnus.stageId, 'cygnus');
  assert.equal(cygnus.profile, 'desktop');
  assert.equal(cygnus.cygnusOpacity, 1);
  assert.equal(cygnus.solOpacity, 0);
  assert.equal(cygnus.earthOpacity, 0);
  assert.ok(cygnus.exponent >= 18);

  const warp = evaluateCosmicStage(0.35);
  assert.equal(warp.stageId, 'warp');
  assert.ok(warp.warpIntensity > 0.7);

  const sol = evaluateCosmicStage(0.58);
  assert.equal(sol.stageId, 'sol');
  assert.equal(sol.solOpacity, 1);
  assert.equal(sol.cygnusOpacity, 0);
  assert.ok(sol.exponent >= 9 && sol.exponent <= 13);

  const earth = evaluateCosmicStage(0.86);
  assert.equal(earth.stageId, 'earth');
  assert.equal(earth.earthOpacity, 1);
  assert.equal(earth.solOpacity, 0);
  assert.ok(earth.exponent <= 8);
});

test('evaluateMobileCosmicStage progresses vertically from Zenith -> Cascade -> Orrery -> Stratosphere -> Hero', () => {
  const zenith = evaluateMobileCosmicStage(0.06);
  assert.equal(zenith.profile, 'mobile');
  assert.equal(zenith.stageId, 'zenith');
  assert.equal(zenith.zenithOpacity, 1);
  assert.equal(zenith.orreryOpacity, 0);
  assert.equal(zenith.stratosphereOpacity, 0);
  assert.ok(zenith.exponent >= 18);

  const cascade = evaluateMobileCosmicStage(0.38);
  assert.equal(cascade.stageId, 'cascade');
  assert.ok(cascade.cascadeIntensity > 0.75);

  const orrery = evaluateMobileCosmicStage(0.62);
  assert.equal(orrery.stageId, 'orrery');
  assert.equal(orrery.orreryOpacity, 1);
  assert.equal(orrery.zenithOpacity, 0);
  assert.ok(orrery.exponent >= 9 && orrery.exponent <= 12);

  const strat = evaluateMobileCosmicStage(0.83);
  assert.equal(strat.stageId, 'stratosphere');
  assert.equal(strat.stratosphereOpacity, 1);
  assert.equal(strat.orreryOpacity, 0);
  assert.equal(strat.heroReveal, 0);

  const breach = evaluateMobileCosmicStage(0.945);
  assert.ok(breach.reentryIntensity > 0.7);
  assert.ok(breach.entryFlash > 0.5);
  assert.ok(breach.cameraPos[1] < strat.cameraPos[1] - 1.5, 'mobile plunge should dive downward along Y');

  const landed = evaluateMobileCosmicStage(1.0);
  assert.equal(landed.entryFlash, 0);
  assert.equal(landed.cosmicCanvasOpacity, 0);
  assert.equal(landed.heroReveal, 1);
  assert.equal(landed.heroTitleReveal, 1);
  assert.equal(landed.cameraRoll, 0);
});

test('shouldTriggerBoundaryGlitch fires only when crossing cosmic scale boundaries for both profiles', () => {
  assert.equal(shouldTriggerBoundaryGlitch(0.22, 0.27, 'desktop'), true);
  assert.equal(shouldTriggerBoundaryGlitch(0.45, 0.49, 'desktop'), true);
  assert.equal(shouldTriggerBoundaryGlitch(0.70, 0.74, 'desktop'), true);
  assert.equal(shouldTriggerBoundaryGlitch(0.10, 0.14, 'desktop'), false);

  assert.equal(shouldTriggerBoundaryGlitch(0.24, 0.28, 'mobile'), true);
  assert.equal(shouldTriggerBoundaryGlitch(0.48, 0.52, 'mobile'), true);
  assert.equal(shouldTriggerBoundaryGlitch(0.72, 0.76, 'mobile'), true);
  assert.equal(shouldTriggerBoundaryGlitch(0.10, 0.14, 'mobile'), false);
});

test('getStageTargetProgress resolves desktop, mobile, and cross-mapped stage ids', () => {
  for (const s of COSMIC_STAGES) {
    const target = getStageTargetProgress(s.id, 'desktop');
    const evaluated = evaluateCosmicStage(target);
    assert.equal(evaluated.stageId, s.id);
  }
  for (const s of MOBILE_COSMIC_STAGES) {
    const target = getStageTargetProgress(s.id, 'mobile');
    const evaluated = evaluateMobileCosmicStage(target);
    assert.equal(evaluated.stageId, s.id);
  }
  // Cross-mapping ?stage=sol on mobile resolves to orrery
  assert.equal(evaluateMobileCosmicStage(getStageTargetProgress('sol', 'mobile')).stageId, 'orrery');
});

test('atmospheric plunge dives into Earth horizon, crests re-entry bloom, and smoothly hands off to Hero', () => {
  const orbit = evaluateCosmicStage(0.84);
  assert.equal(orbit.reentryIntensity, 0);
  assert.equal(orbit.heroReveal, 0);
  assert.equal(orbit.cosmicCanvasOpacity, 1);

  const breach = evaluateCosmicStage(0.945);
  assert.ok(breach.reentryIntensity > 0.7, 'stratospheric cloud mist should peak during atmospheric breach');
  assert.ok(breach.entryFlash > 0.5, 'cloud-breach bloom should crest mid-transition');
  assert.ok(breach.cameraRoll < -0.05, 'camera should bank smoothly during orbital descent');
  assert.ok(breach.cameraPos[2] < orbit.cameraPos[2] - 2.5, 'camera should plunge close into Earth horizon');
  assert.ok(breach.fov > orbit.fov + 4, 'FOV should open gently at cloud breach');

  const landed = evaluateCosmicStage(1.0);
  assert.equal(landed.entryFlash, 0, 'cloud-breach bloom must clear completely once Hero lands');
  assert.equal(landed.cosmicCanvasOpacity, 0, 'cosmic 3D canvas must dissolve cleanly by end of portal');
  assert.equal(landed.heroReveal, 1, 'Hero artwork must be 100% revealed at portal end');
  assert.equal(landed.heroTitleReveal, 1, 'Hero typography must settle cleanly at portal end');
  assert.equal(landed.cameraRoll, 0, 'camera roll must level back to 0 at landing');
});

test('createGalacticHelixFrame produces orthonormal tilted ecliptic basis for both desktop and vertical mobile axes', () => {
  const desk = createGalacticHelixFrame([0.88, 0.24, -0.41], Math.PI / 6);
  const dotUR = desk.up[0] * desk.right[0] + desk.up[1] * desk.right[1] + desk.up[2] * desk.right[2];
  const dotUF = desk.up[0] * desk.forward[0] + desk.up[1] * desk.forward[1] + desk.up[2] * desk.forward[2];
  assert.ok(Math.abs(dotUR) < 1e-6, 'ecliptic up and right must be orthogonal');
  assert.ok(Math.abs(dotUF - 0.5) < 1e-5, '30 deg tilt from normal yields 60 deg galactic inclination');

  const mob = createGalacticHelixFrame([0, 1, 0], 0.16);
  assert.ok(Math.abs(mob.forward[1] - 1) < 1e-6);
  const mobDot = mob.up[0] * mob.right[0] + mob.up[1] * mob.right[1] + mob.up[2] * mob.right[2];
  assert.ok(Math.abs(mobDot) < 1e-6);
});

test('fillHelicalTrailBuffer anchors vertex 0 on the planet and spirals behind the Sun travel vector', () => {
  const frame = createGalacticHelixFrame([0.88, 0.24, -0.41], Math.PI / 6);
  const head = computeHelicalBodyPosition({ frame, orbitRadius: 9.6, angle: 1.2, wakeLag: 1.5 });
  const segments = 32;
  const buf = new Float32Array((segments + 1) * 3);
  fillHelicalTrailBuffer({
    frame,
    orbitRadius: 9.6,
    currentAngle: 1.2,
    angularSpeed: 0.45,
    driftSpeed: 4.0,
    trailDuration: 10.0,
    segments,
    wakeLag: 1.5,
    outPositions: buf,
  });

  // Head vertex must match instantaneous body position exactly
  assert.ok(Math.abs(buf[0] - head[0]) < 1e-5);
  assert.ok(Math.abs(buf[1] - head[1]) < 1e-5);
  assert.ok(Math.abs(buf[2] - head[2]) < 1e-5);

  // Tail vertex must lie well behind the head along -frame.forward
  const tailIdx = segments * 3;
  const dx = buf[tailIdx] - head[0];
  const dy = buf[tailIdx + 1] - head[1];
  const dz = buf[tailIdx + 2] - head[2];
  const forwardProj = dx * frame.forward[0] + dy * frame.forward[1] + dz * frame.forward[2];
  assert.ok(forwardProj < -25, 'corkscrew trail should stream far behind the Sun forward vector');
});

