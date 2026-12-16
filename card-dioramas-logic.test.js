import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GAME_DIORAMA_SECTORS,
  RADIO_STATION_PALETTES,
  MOUNTAIN_SUMMIT_Y,
  sampleMountainHeight,
  isInsideRelayCompound,
  generateMountainFoliagePlacements,
  resolveGameSector,
  resolveStationPalette,
  normalizeFmFrequency,
  computeDialNeedlePosition,
  computeFlywheelAngle,
  computeVuMeterAngle,
  computeDialBacklightIntensity,
  clampOrbitOffset,
  stepDampedValue,
  computeFireplaceFlicker,
  computeTuningPostFx,
} from './card-dioramas-logic.js';

test('GAME_DIORAMA_SECTORS defines 4 sectors backed exclusively by original SIHARU plates', () => {
  assert.equal(GAME_DIORAMA_SECTORS.length, 4);
  for (const sector of GAME_DIORAMA_SECTORS) {
    assert.ok(sector.id && sector.label && sector.caption);
    assert.equal(sector.cameraPos.length, 3);
    assert.equal(sector.cameraTarget.length, 3);
    assert.ok(sector.plateSrc.startsWith('/images/opt/'));
    assert.ok(!sector.plateSrc.includes('different-sky-keyart'));
    assert.ok(!sector.plateSrc.includes('fm-receiver-deck'));
  }
  assert.equal(resolveGameSector('outer-ridge').id, 'outer-ridge');
  assert.equal(resolveGameSector('nonexistent').id, 'last-tower');
});

test('sampleMountainHeight forms a stable elevated summit plateau above surrounding valleys', () => {
  const summitCenter = sampleMountainHeight(0, 0);
  const summitEdge = sampleMountainHeight(1.1, -0.9);
  const midSlope = sampleMountainHeight(8.5, 9.0);
  const valley = sampleMountainHeight(14, 15);
  assert.ok(Math.abs(summitCenter - MOUNTAIN_SUMMIT_Y) < 0.05);
  assert.ok(Math.abs(summitEdge - MOUNTAIN_SUMMIT_Y) < 0.4);
  assert.ok(summitCenter > midSlope + 1.5);
  assert.ok(midSlope > valley);
});

test('generateMountainFoliagePlacements populates dense layered forest and undergrowth outside the concrete pad', () => {
  const layout = generateMountainFoliagePlacements();
  assert.ok(layout.spruces.length >= 450, 'dense spruce canopy across mountain range');
  assert.ok(layout.pines.length >= 250, 'dense secondary mountain pines');
  assert.ok(layout.shrubs.length >= 600, 'dense mountain shrubs hiding slopes');
  assert.ok(layout.ferns.length >= 700, 'dense woodland ferns around peak');
  assert.ok(layout.grassTufts.length >= 2000, 'dense alpine grass carpet');

  for (const t of [...layout.spruces, ...layout.pines]) {
    assert.equal(isInsideRelayCompound(t.x, t.z, 0.4), false, 'trees never clip inside concrete relay deck');
    assert.equal(t.z > 2.0 && t.z < 7.0 && Math.abs(t.x + 0.5) < 4.0, false, 'tall trees keep front bunker sightline clear');
    assert.ok(Number.isFinite(t.y) && t.scale > 0);
  }
});

test('FM dial needle position and flywheel rotation sweep monotonically across 88-108 MHz', () => {
  assert.equal(normalizeFmFrequency(88), 0);
  assert.equal(normalizeFmFrequency(98), 0.5);
  assert.equal(normalizeFmFrequency(108), 1);
  assert.equal(normalizeFmFrequency(50), 0);
  assert.equal(normalizeFmFrequency(140), 1);

  const left = computeDialNeedlePosition(88, 2.0);
  const mid = computeDialNeedlePosition(98, 2.0);
  const right = computeDialNeedlePosition(108, 2.0);
  assert.ok(Math.abs(left - -1.0) < 1e-6);
  assert.ok(Math.abs(mid) < 1e-6);
  assert.ok(Math.abs(right - 1.0) < 1e-6);

  assert.ok(computeFlywheelAngle(106.2) < computeFlywheelAngle(90.2));
});

test('VU meter angle and dial backlight respond cleanly to power state and audio energy', () => {
  const offAngle = computeVuMeterAngle({ isPowered: false, audioEnergy: 0.9, signalStrength: 1 });
  const idleOn = computeVuMeterAngle({ isPowered: true, audioEnergy: 0, signalStrength: 0.5 });
  const loudOn = computeVuMeterAngle({ isPowered: true, audioEnergy: 0.85, signalStrength: 1.0 });

  assert.ok(idleOn < offAngle, 'powered VU needle deflects rightward from rest stop');
  assert.ok(loudOn < idleOn, 'higher audio energy deflects VU needle further');

  const offGlow = computeDialBacklightIntensity({ isPowered: false, audioEnergy: 1 });
  const onGlow = computeDialBacklightIntensity({ isPowered: true, signalStrength: 0.9, audioEnergy: 0.5 });
  assert.ok(onGlow > offGlow * 2.5);
});

test('resolveStationPalette matches closest broadcast frequency and orbit clamping stays bounded', () => {
  assert.equal(RADIO_STATION_PALETTES.length, 5);
  assert.equal(resolveStationPalette(94.2).channel, 'CH-02');
  assert.equal(resolveStationPalette(102.1).channel, 'CH-04');

  const clamped = clampOrbitOffset({ yaw: 3.5, pitch: -2.0 });
  assert.equal(clamped.yaw, 0.72);
  assert.equal(clamped.pitch, -0.22);

  const stepped = stepDampedValue(0, 10, 6, 0.05);
  assert.ok(stepped > 2 && stepped < 4);
});

test('computeFireplaceFlicker produces bounded organic flame intensity, color temp, and shadow sway', () => {
  const f0 = computeFireplaceFlicker(0.0, 0);
  const f1 = computeFireplaceFlicker(1.37, 0);
  const fLoud = computeFireplaceFlicker(1.37, 0.9);
  for (const f of [f0, f1, fLoud]) {
    assert.ok(f.intensity >= 0.62 && f.intensity <= 1.55);
    assert.ok(f.colorTemp >= 0 && f.colorTemp <= 1);
    assert.ok(Math.abs(f.posX) <= 0.25 && Math.abs(f.posY) <= 0.35);
  }
  assert.ok(fLoud.intensity > f1.intensity, 'audio energy gently lifts hearth glow');
  assert.notEqual(f0.posX, f1.posX, 'firelight sways organically over time');
});

test('computeTuningPostFx spikes chromatic aberration and film grain during dial tuning while preserving deep AO', () => {
  const idle = computeTuningPostFx({ tuningVelocity: 0, tuningImpulse: 0, signalStrength: 1, isPowered: true });
  const tuning = computeTuningPostFx({ tuningVelocity: 0.85, tuningImpulse: 0.9, signalStrength: 0.2, isPowered: true });

  assert.ok(tuning.chromaticAberration > idle.chromaticAberration * 4, 'dial tuning spikes chromatic aberration strongly');
  assert.ok(tuning.horizontalSplit > idle.horizontalSplit + 0.005, 'tuning adds horizontal RGB signal split');
  assert.ok(tuning.filmGrain > idle.filmGrain, 'tuning lifts cinematic film grain subtly');
  assert.ok(idle.aoIntensity >= 1.2 && tuning.aoIntensity <= 1.65, 'ambient occlusion remains deep and bounded');
});
