import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BAND_MIN,
  BAND_MAX,
  clampFrequency,
  formatFrequency,
  frequencyToRatio,
  ratioToFrequency,
  frequencyToKnobAngle,
  normalizeAngleDelta,
  angleDeltaToFreqDelta,
  evaluateSignal,
  computeMagneticSnap,
  findAdjacentStation,
} from './radio-tuner-logic.js';

const STATIONS = [
  { num: '01', freq: 90.2, title: 'Another Sky Lament' },
  { num: '02', freq: 94.2, title: 'After The Last Traveler' },
  { num: '03', freq: 98.2, title: 'Beneath Silent Glass' },
  { num: '04', freq: 102.2, title: 'Abo ang Kalibutan' },
  { num: '05', freq: 106.2, title: 'Echoes of a Family' },
];

test('clampFrequency restricts to FM band with 0.1 MHz resolution', () => {
  assert.equal(clampFrequency(80.2), BAND_MIN);
  assert.equal(clampFrequency(112.9), BAND_MAX);
  assert.equal(clampFrequency(94.24), 94.2);
  assert.equal(formatFrequency(90.2), '90.2');
});

test('frequencyToRatio and ratioToFrequency invert cleanly across the dial', () => {
  assert.equal(frequencyToRatio(88.0), 0);
  assert.equal(frequencyToRatio(98.0), 0.5);
  assert.equal(frequencyToRatio(108.0), 1);
  assert.equal(ratioToFrequency(0.5), 98.0);
  assert.equal(ratioToFrequency(1.4), 108.0);
});

test('rotary knob angle math handles wrap-around across +/-180 deg boundary', () => {
  assert.equal(frequencyToKnobAngle(98.0), 0);
  assert.equal(frequencyToKnobAngle(99.0), 54);
  assert.equal(normalizeAngleDelta(350), -10);
  assert.equal(normalizeAngleDelta(-350), 10);
  assert.equal(angleDeltaToFreqDelta(54), 1);
});

test('evaluateSignal distinguishes LOCKED, DRIFTING, and pure STATIC', () => {
  const locked = evaluateSignal(94.2, STATIONS);
  assert.equal(locked.locked, true);
  assert.equal(locked.status, 'LOCKED');
  assert.equal(locked.station.title, 'After The Last Traveler');
  assert.equal(locked.signalStrength, 1);
  assert.equal(locked.staticLevel, 0);
  assert.equal(locked.signalBars, 5);

  const drifting = evaluateSignal(95.1, STATIONS);
  assert.equal(drifting.locked, false);
  assert.equal(drifting.status, 'DRIFTING');
  assert.equal(drifting.station.title, 'After The Last Traveler');
  assert.ok(drifting.signalStrength > 0.14 && drifting.signalStrength < 0.72);
  assert.ok(drifting.staticLevel > 0.4);

  const deadAir = evaluateSignal(96.2, STATIONS);
  assert.equal(deadAir.locked, false);
  assert.equal(deadAir.status, 'STATIC');
  assert.equal(deadAir.station, null);
  assert.equal(deadAir.signalStrength, 0);
  assert.equal(deadAir.staticLevel, 1);
  assert.equal(deadAir.signalBars, 0);
});

test('computeMagneticSnap pulls near-tuned frequencies onto station center', () => {
  assert.equal(computeMagneticSnap(90.4, STATIONS), 90.2);
  assert.equal(computeMagneticSnap(98.0, STATIONS), 98.2);
  assert.equal(computeMagneticSnap(96.2, STATIONS), 96.2);
});

test('findAdjacentStation seeks next and previous frequencies with band wrap', () => {
  assert.equal(findAdjacentStation(90.2, STATIONS, 1).freq, 94.2);
  assert.equal(findAdjacentStation(94.2, STATIONS, 1).freq, 98.2);
  assert.equal(findAdjacentStation(106.2, STATIONS, 1).freq, 90.2);
  assert.equal(findAdjacentStation(98.2, STATIONS, -1).freq, 94.2);
  assert.equal(findAdjacentStation(90.2, STATIONS, -1).freq, 106.2);
});
