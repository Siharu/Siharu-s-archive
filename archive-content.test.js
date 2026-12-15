import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GAME_META,
  NOVEL_CHAPTERS,
  TRANSMISSIONS,
  resolveSpaRoute,
  getRoutePushPath,
  getRouteShutterLabel,
  filterTransmissions,
  estimateReadMinutes,
  formatPressFactSheet,
} from './archive-content.js';

test('resolveSpaRoute maps all dedicated routes and falls back to notFound', () => {
  assert.equal(resolveSpaRoute('/'), 'home');
  assert.equal(resolveSpaRoute('/index.html'), 'home');
  assert.equal(resolveSpaRoute('/game'), 'game');
  assert.equal(resolveSpaRoute('/game/'), 'game');
  assert.equal(resolveSpaRoute('/play'), 'game');
  assert.equal(resolveSpaRoute('/radio'), 'radio');
  assert.equal(resolveSpaRoute('/radio/'), 'radio');
  assert.equal(resolveSpaRoute('/gallery'), 'gallery');
  assert.equal(resolveSpaRoute('/novel'), 'novel');
  assert.equal(resolveSpaRoute('/transmissions'), 'transmissions');
  assert.equal(resolveSpaRoute('/devlog'), 'transmissions');
  assert.equal(resolveSpaRoute('/about'), 'about');
  assert.equal(resolveSpaRoute('/unknown-signal'), 'notFound');
});

test('getRoutePushPath and getRouteShutterLabel return valid paths and labels', () => {
  assert.equal(getRoutePushPath('game'), '/game');
  assert.equal(getRoutePushPath('radio'), '/radio');
  assert.equal(getRoutePushPath('novel'), '/novel');
  assert.equal(getRoutePushPath('transmissions'), '/transmissions');
  assert.equal(getRoutePushPath('home'), '/');
  assert.equal(getRouteShutterLabel('game'), 'A DIFFERENT SKY');
  assert.equal(getRouteShutterLabel('radio'), 'FM RECEIVER');
  assert.equal(getRouteShutterLabel('novel'), 'ANOTHER SKY · NOVEL');
  assert.equal(getRouteShutterLabel('transmissions'), 'TRANSMISSIONS');
});

test('filterTransmissions returns all or filtered entries cleanly', () => {
  assert.equal(filterTransmissions(TRANSMISSIONS, 'all').length, TRANSMISSIONS.length);
  const gameLogs = filterTransmissions(TRANSMISSIONS, 'game');
  assert.ok(gameLogs.length >= 2);
  assert.ok(gameLogs.every((entry) => entry.category === 'game'));
  const artLogs = filterTransmissions(TRANSMISSIONS, 'art');
  assert.equal(artLogs.length, 1);
  assert.equal(filterTransmissions(TRANSMISSIONS, 'nonexistent').length, 0);
});

test('estimateReadMinutes computes positive reading time for novel chapters', () => {
  for (const chapter of NOVEL_CHAPTERS) {
    const mins = estimateReadMinutes(chapter.paragraphs);
    assert.ok(Number.isInteger(mins) && mins >= 1);
  }
  assert.equal(estimateReadMinutes([]), 1);
});

test('formatPressFactSheet includes title, developer, game URL, and synopsis', () => {
  const text = formatPressFactSheet(GAME_META);
  assert.match(text, /A Different Sky/);
  assert.match(text, /Siharu Production/);
  assert.match(text, /https:\/\/siharu\.vercel\.app\/game/);
  assert.match(text, /Synopsis:/);
});
