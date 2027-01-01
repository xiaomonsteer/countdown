const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const L = require('../js/logic.js');

test('formatMs', () => {
  assert.strictEqual(L.formatMs(0), '00:00');
  assert.strictEqual(L.formatMs(1000), '00:01');
  assert.strictEqual(L.formatMs(59000), '00:59');
  assert.strictEqual(L.formatMs(60000), '01:00');
  assert.strictEqual(L.formatMs(5 * 60000), '05:00');
  assert.strictEqual(L.formatMs(3599000), '59:59');
  assert.strictEqual(L.formatMs(3600000), '1:00:00');
  assert.strictEqual(L.formatMs(3723000), '1:02:03');
  // rounds up: 4:59.2 still reads 05:00
  assert.strictEqual(L.formatMs(299200), '05:00');
  assert.strictEqual(L.formatMs(-500), '00:00');
});

test('parseHMS clamps', () => {
  assert.strictEqual(L.parseHMS(0, 5, 0), 300000);
  assert.strictEqual(L.parseHMS(1, 2, 3), 3723000);
  assert.strictEqual(L.parseHMS(0, 99, 99), (59 * 60 + 59) * 1000);
  assert.strictEqual(L.parseHMS('x', '', null), 0);
});

test('timer runs, pauses, resumes, finishes once', () => {
  const t = L.createTimer(10000);
  assert.strictEqual(t.status, 'idle');
  assert.strictEqual(t.remainingMs(0), 10000);
  assert.strictEqual(t.start(1000), true);
  assert.strictEqual(t.remainingMs(4000), 7000);
  assert.strictEqual(t.pause(4000), true);
  assert.strictEqual(t.status, 'paused');
  assert.strictEqual(t.remainingMs(99999), 7000); // frozen while paused
  assert.strictEqual(t.start(100000), true);
  assert.strictEqual(t.tick(106999), false);
  assert.strictEqual(t.tick(107000), true); // done edge exactly once
  assert.strictEqual(t.tick(108000), false);
  assert.strictEqual(t.status, 'done');
  assert.strictEqual(t.remainingMs(108000), 0);
  assert.strictEqual(t.progress(108000), 0);
});

test('toggle and restart after done', () => {
  const t = L.createTimer(5000);
  assert.strictEqual(t.toggle(0), 'running');
  assert.strictEqual(t.toggle(1000), 'paused');
  assert.strictEqual(t.toggle(2000), 'running');
  assert.strictEqual(t.tick(6000), true);
  assert.strictEqual(t.toggle(7000), 'running'); // restarts full duration
  assert.strictEqual(t.remainingMs(7000), 5000);
});

test('reset and setDuration', () => {
  const t = L.createTimer(60000);
  t.start(0);
  t.reset();
  assert.strictEqual(t.status, 'idle');
  assert.strictEqual(t.remainingMs(123456), 60000);
  t.setDuration(3000);
  assert.strictEqual(t.totalMs, 3000);
  assert.strictEqual(t.remainingMs(0), 3000);
});

test('+1 minute while running / paused / done', () => {
  const t = L.createTimer(60000);
  t.start(0);
  t.addMs(60000, 30000);
  assert.strictEqual(t.remainingMs(30000), 90000);
  assert.strictEqual(t.totalMs, 120000);
  t.pause(30000);
  t.addMs(60000, 40000);
  assert.strictEqual(t.remainingMs(40000), 150000);
  const d = L.createTimer(1000);
  d.start(0);
  assert.strictEqual(d.tick(1000), true);
  d.addMs(60000, 2000);
  assert.strictEqual(d.status, 'paused');
  assert.strictEqual(d.remainingMs(2000), 60000);
});

test('progress fraction', () => {
  const t = L.createTimer(20000);
  assert.strictEqual(t.progress(0), 1);
  t.start(0);
  assert.strictEqual(t.progress(5000), 0.75);
  assert.strictEqual(t.progress(20000), 0);
});

test('36 unique themes with valid layouts', () => {
  assert.strictEqual(L.THEMES.length, 36);
  assert.strictEqual(new Set(L.THEMES.map(t => t.id)).size, 36);
  assert.strictEqual(new Set(L.THEMES.map(t => t.name)).size, 36);
  const layouts = new Set(['ring', 'bar', 'plain', 'flip', 'blocks', 'dial']);
  for (const t of L.THEMES) assert.ok(layouts.has(t.layout), t.id);
  // every theme has a CSS block
  const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'themes.css'), 'utf8');
  for (const t of L.THEMES) assert.ok(css.includes(`[data-theme="${t.id}"]`), 'css for ' + t.id);
});

test('36 unique sounds, files exist and look like mp3', () => {
  assert.strictEqual(L.SOUNDS.length, 36);
  assert.strictEqual(new Set(L.SOUNDS.map(s => s.id)).size, 36);
  assert.strictEqual(new Set(L.SOUNDS.map(s => s.name)).size, 36);
  // every sound is credited
  const credits = fs.readFileSync(path.join(__dirname, '..', 'CREDITS.md'), 'utf8');
  for (const s of L.SOUNDS) assert.ok(credits.includes('`' + s.file + '`'), 'credit for ' + s.id);
  for (const s of L.SOUNDS) {
    const p = path.join(__dirname, '..', s.file);
    const buf = fs.readFileSync(p);
    assert.ok(buf.length > 8000, s.file + ' too small: ' + buf.length);
    const isId3 = buf.toString('ascii', 0, 3) === 'ID3';
    const isFrame = buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0;
    assert.ok(isId3 || isFrame, s.file + ' not mp3');
  }
});

test('presets sane', () => {
  assert.deepStrictEqual(L.PRESETS_MIN, [1, 3, 5, 10, 15, 30, 45, 60]);
});
