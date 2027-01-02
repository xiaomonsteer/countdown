const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const L = require('../js/logic.js');
const DEV = require('../js/devices.js');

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

test('48 unique themes with valid layouts', () => {
  assert.strictEqual(L.THEMES.length, 48);
  assert.strictEqual(new Set(L.THEMES.map(t => t.id)).size, 48);
  assert.strictEqual(new Set(L.THEMES.map(t => t.name)).size, 48);
  const layouts = new Set(['ring', 'bar', 'plain', 'flip', 'blocks', 'dial', 'device']);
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

test('12 timer-object styles with driven mechanisms', () => {
  const devices = L.THEMES.filter(t => t.layout === 'device');
  assert.strictEqual(devices.length, 12);
  for (const id of ['watch', 'hourglass', 'drip', 'pendulum'])
    assert.ok(devices.some(t => t.id === id), 'named style ' + id);
  assert.deepStrictEqual(DEV.IDS.slice().sort(), devices.map(t => t.id).sort());
  for (const t of devices) {
    const svg = DEV.build(t.id);
    assert.ok(svg.startsWith('<svg'), t.id + ' svg');
    assert.ok(svg.includes('data-device="' + t.id + '"'), t.id + ' tagged');
    // mechanism parts the updater drives
    assert.ok((svg.match(/data-role=/g) || []).length >= 2, t.id + ' has moving parts');
    // layered detail, not a bare icon: gradients + many shapes
    assert.ok(svg.includes('Gradient'), t.id + ' gradients');
    assert.ok(svg.length > 4000, t.id + ' detail density: ' + svg.length);
  }
});

test('handAngles map remaining time onto a clock face', () => {
  assert.deepStrictEqual(L.handAngles(0), { s: 0, m: 0, h: 0 });
  const a = L.handAngles(3723000); // 1:02:03
  assert.strictEqual(a.s, 18);
  assert.ok(Math.abs(a.m - 12.3) < 0.001);
  assert.ok(Math.abs(a.h - 31.025) < 0.001);
  assert.strictEqual(L.handAngles(300000).m, 30); // 5 minutes
});

test('default order: 12 timer objects first, then the 36 art styles', () => {
  const first12 = L.THEMES.slice(0, 12);
  assert.ok(first12.every(t => t.layout === 'device'));
  assert.deepStrictEqual(first12.map(t => t.id),
    ['watch', 'hourglass', 'drip', 'pendulum', 'sundial', 'candle',
     'incense', 'metronome', 'orrery', 'pocket', 'tower', 'wheel']);
  assert.ok(L.THEMES.slice(12).every(t => t.layout !== 'device'));
  assert.strictEqual(L.THEMES[12].id, 'swiss');
  // fresh session (no MRU) sees devices first
  assert.deepStrictEqual(L.orderThemes(L.THEMES, []).slice(0, 12).map(t => t.id),
    first12.map(t => t.id));
  // existing MRU merges over the new default: used first, rest in new
  // default order, nothing lost or duplicated
  const merged = L.orderThemes(L.THEMES, ['neon', 'ink']).map(t => t.id);
  assert.deepStrictEqual(merged.slice(0, 4), ['neon', 'ink', 'watch', 'hourglass']);
  assert.strictEqual(merged.length, 48);
  assert.strictEqual(new Set(merged).size, 48);
});

test('MRU order: used styles run to the front', () => {
  const ids = L.orderThemes(L.THEMES, []).map(t => t.id);
  assert.deepStrictEqual(ids, L.THEMES.map(t => t.id)); // default catalog order
  let mru = [];
  mru = L.touchMru(mru, 'watch');
  mru = L.touchMru(mru, 'neon');
  mru = L.touchMru(mru, 'watch'); // A -> B -> A
  assert.deepStrictEqual(mru, ['watch', 'neon']);
  const ordered = L.orderThemes(L.THEMES, mru).map(t => t.id);
  assert.strictEqual(ordered[0], 'watch');
  assert.strictEqual(ordered[1], 'neon');
  assert.strictEqual(ordered[2], 'hourglass'); // unused keep catalog order (devices first)
  assert.strictEqual(ordered.length, 48);
  assert.strictEqual(new Set(ordered).size, 48);
  // stale/unknown ids in storage are dropped, duplicates collapse
  const cleaned = L.orderThemes(L.THEMES, ['gone', 'ink', 'ink']).map(t => t.id);
  assert.strictEqual(cleaned[0], 'ink');
  assert.strictEqual(cleaned.length, 48);
  // sessionStorage round-trip shape
  const restored = JSON.parse(JSON.stringify(mru));
  assert.deepStrictEqual(L.orderThemes(L.THEMES, restored).map(t => t.id).slice(0, 2), ['watch', 'neon']);
});

test('categories: every style in exactly one, counts add up to 48', () => {
  assert.deepStrictEqual(L.CATEGORIES.map(c => c.id),
    ['all', 'recent', 'instruments', 'minimal', 'retro', 'nature', 'art']);
  assert.deepStrictEqual(L.CATEGORIES.map(c => c.name),
    ['All', 'Recent', 'Instruments', 'Minimal', 'Retro', 'Nature', 'Art']);
  const real = ['instruments', 'minimal', 'retro', 'nature', 'art'];
  for (const t of L.THEMES) assert.ok(real.includes(t.cat), t.id + ' cat ' + t.cat);
  const counts = L.categoryCounts(L.THEMES, []);
  assert.deepStrictEqual(counts,
    { all: 48, recent: 0, instruments: 12, minimal: 7, retro: 10, nature: 10, art: 9 });
  assert.strictEqual(real.reduce((n, c) => n + counts[c], 0), 48);
  // no style in two categories, none missing
  const seen = real.flatMap(c => L.themesInCategory(L.THEMES, [], c).map(t => t.id));
  assert.strictEqual(seen.length, 48);
  assert.strictEqual(new Set(seen).size, 48);
  assert.deepStrictEqual(seen.slice().sort(), L.THEMES.map(t => t.id).sort());
  // exact membership spot checks
  const names = c => L.themesInCategory(L.THEMES, [], c).map(t => t.name);
  assert.deepStrictEqual(names('instruments'),
    ['Watch', 'Hourglass', 'Drip', 'Pendulum', 'Sundial', 'Candle',
     'Incense', 'Metronome', 'Orrery', 'Pocket', 'Tower', 'Wheel']);
  assert.deepStrictEqual(names('minimal').sort(),
    ['Glass', 'Ice', 'Mint', 'Mono', 'Paper', 'Soft', 'Swiss']);
  assert.deepStrictEqual(names('retro').sort(),
    ['Blueprint', 'CRT', 'Deco', 'Flip', 'LCD', 'Memphis', 'News', 'Pixel', 'Terminal', 'Vapor']);
  assert.deepStrictEqual(names('nature').sort(),
    ['Aurora', 'Deep', 'Desert', 'Forest', 'Lava', 'Ocean', 'Sakura', 'Space', 'Sunset', 'Zen']);
  assert.deepStrictEqual(names('art').sort(),
    ['Amber', 'Bauhaus', 'Clay', 'Candy', 'Cyber', 'Ink', 'Neon', 'Rose', 'Royal'].sort());
});

test('category filtering keeps MRU first inside the category', () => {
  // All = existing order: MRU first, devices lead the rest
  const all = L.themesInCategory(L.THEMES, ['neon', 'ink'], 'all').map(t => t.id);
  assert.deepStrictEqual(all.slice(0, 4), ['neon', 'ink', 'watch', 'hourglass']);
  assert.strictEqual(all.length, 48);
  // inside Art, used ones lead, unused keep default order
  const art = L.themesInCategory(L.THEMES, ['rose', 'watch', 'neon'], 'art').map(t => t.id);
  assert.deepStrictEqual(art.slice(0, 3), ['rose', 'neon', 'bauhaus']);
  assert.ok(art.every(id => L.THEMES.find(t => t.id === id).cat === 'art'));
  // unknown category falls back to All
  assert.strictEqual(L.normalizeCategory('nope'), 'all');
  assert.strictEqual(L.normalizeCategory(undefined), 'all');
  assert.strictEqual(L.normalizeCategory('retro'), 'retro');
  assert.strictEqual(L.themesInCategory(L.THEMES, [], 'nope').length, 48);
});

test('Recent: session MRU only, empty when nothing used', () => {
  assert.deepStrictEqual(L.themesInCategory(L.THEMES, [], 'recent'), []);
  let mru = [];
  mru = L.touchMru(mru, 'ink');
  mru = L.touchMru(mru, 'watch');
  mru = L.touchMru(mru, 'ink'); // reuse moves back to front, no duplicate
  assert.deepStrictEqual(
    L.themesInCategory(L.THEMES, mru, 'recent').map(t => t.id), ['ink', 'watch']);
  assert.strictEqual(L.categoryCounts(L.THEMES, mru).recent, 2);
  // stale ids dropped from Recent and its count
  assert.deepStrictEqual(
    L.themesInCategory(L.THEMES, ['gone', 'ink', 'ink'], 'recent').map(t => t.id), ['ink']);
  // category memory round-trip shape (sessionStorage string)
  assert.strictEqual(L.normalizeCategory(JSON.parse(JSON.stringify('nature'))), 'nature');
});
