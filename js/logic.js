// Pure countdown logic + catalogs. No DOM. Works in browser and Node.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CountdownLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PRESETS_MIN = [1, 3, 5, 10, 15, 30, 45, 60];
  var MAX_MS = 99 * 3600 * 1000 + 59 * 60 * 1000 + 59 * 1000;

  // 48 styles. layout: ring | bar | plain | flip | blocks | dial | device
  // cat: instruments | minimal | retro | nature | art (exactly one each)
  // Default order: the 12 timer objects first, then the 36 art styles.
  var THEMES = [
    // Timer objects — mechanism driven by remaining time (js/devices.js)
    { id: 'watch',    name: 'Watch',     layout: 'device', cat: 'instruments' },
    { id: 'hourglass',name: 'Hourglass', layout: 'device', cat: 'instruments' },
    { id: 'drip',     name: 'Drip',      layout: 'device', cat: 'instruments' },
    { id: 'pendulum', name: 'Pendulum',  layout: 'device', cat: 'instruments' },
    { id: 'sundial',  name: 'Sundial',   layout: 'device', cat: 'instruments' },
    { id: 'candle',   name: 'Candle',    layout: 'device', cat: 'instruments' },
    { id: 'incense',  name: 'Incense',   layout: 'device', cat: 'instruments' },
    { id: 'metronome',name: 'Metronome', layout: 'device', cat: 'instruments' },
    { id: 'orrery',   name: 'Orrery',    layout: 'device', cat: 'instruments' },
    { id: 'pocket',   name: 'Pocket',    layout: 'device', cat: 'instruments' },
    { id: 'tower',    name: 'Tower',     layout: 'device', cat: 'instruments' },
    { id: 'wheel',    name: 'Wheel',     layout: 'device', cat: 'instruments' },
    { id: 'swiss',    name: 'Swiss',    layout: 'bar', cat: 'minimal' },
    { id: 'bauhaus',  name: 'Bauhaus',  layout: 'bar', cat: 'art' },
    { id: 'deco',     name: 'Deco',     layout: 'dial', cat: 'retro' },
    { id: 'mono',     name: 'Mono',     layout: 'plain', cat: 'minimal' },
    { id: 'paper',    name: 'Paper',    layout: 'plain', cat: 'minimal' },
    { id: 'news',     name: 'News',     layout: 'bar', cat: 'retro' },
    { id: 'blueprint',name: 'Blueprint',layout: 'ring', cat: 'retro' },
    { id: 'lcd',      name: 'LCD',      layout: 'plain', cat: 'retro' },
    { id: 'crt',      name: 'CRT',      layout: 'plain', cat: 'retro' },
    { id: 'terminal', name: 'Terminal', layout: 'plain', cat: 'retro' },
    { id: 'neon',     name: 'Neon',     layout: 'ring', cat: 'art' },
    { id: 'cyber',    name: 'Cyber',    layout: 'bar', cat: 'art' },
    { id: 'vapor',    name: 'Vapor',    layout: 'plain', cat: 'retro' },
    { id: 'pixel',    name: 'Pixel',    layout: 'blocks', cat: 'retro' },
    { id: 'flip',     name: 'Flip',     layout: 'flip', cat: 'retro' },
    { id: 'glass',    name: 'Glass',    layout: 'ring', cat: 'minimal' },
    { id: 'soft',     name: 'Soft',     layout: 'ring', cat: 'minimal' },
    { id: 'clay',     name: 'Clay',     layout: 'bar', cat: 'art' },
    { id: 'ink',      name: 'Ink',      layout: 'plain', cat: 'art' },
    { id: 'sakura',   name: 'Sakura',   layout: 'ring', cat: 'nature' },
    { id: 'zen',      name: 'Zen',      layout: 'dial', cat: 'nature' },
    { id: 'ocean',    name: 'Ocean',    layout: 'ring', cat: 'nature' },
    { id: 'deep',     name: 'Deep',     layout: 'ring', cat: 'nature' },
    { id: 'lava',     name: 'Lava',     layout: 'bar', cat: 'nature' },
    { id: 'forest',   name: 'Forest',   layout: 'ring', cat: 'nature' },
    { id: 'desert',   name: 'Desert',   layout: 'plain', cat: 'nature' },
    { id: 'aurora',   name: 'Aurora',   layout: 'ring', cat: 'nature' },
    { id: 'space',    name: 'Space',    layout: 'dial', cat: 'nature' },
    { id: 'sunset',   name: 'Sunset',   layout: 'plain', cat: 'nature' },
    { id: 'candy',    name: 'Candy',    layout: 'bar', cat: 'art' },
    { id: 'memphis',  name: 'Memphis',  layout: 'bar', cat: 'retro' },
    { id: 'royal',    name: 'Royal',    layout: 'ring', cat: 'art' },
    { id: 'mint',     name: 'Mint',     layout: 'ring', cat: 'minimal' },
    { id: 'amber',    name: 'Amber',    layout: 'plain', cat: 'art' },
    { id: 'ice',      name: 'Ice',      layout: 'ring', cat: 'minimal' },
    { id: 'rose',     name: 'Rose',      layout: 'ring', cat: 'art' },
  ];

  // 36 alarm sounds, self-hosted in sounds/. Credits in CREDITS.md.
  var SOUNDS = [
    { id: 'bell',    name: 'Bell'    },
    { id: 'gong',    name: 'Gong'    },
    { id: 'chime',   name: 'Chime'   },
    { id: 'wind',    name: 'Wind'    },
    { id: 'beep',    name: 'Beep'    },
    { id: 'buzzer',  name: 'Buzzer'  },
    { id: 'door',    name: 'Door'    },
    { id: 'phone',   name: 'Phone'   },
    { id: 'rooster', name: 'Rooster' },
    { id: 'xylo',    name: 'Xylo'    },
    { id: 'ship',    name: 'Ship'    },
    { id: 'train',   name: 'Train'   },
    { id: 'bowl',    name: 'Bowl'    },
    { id: 'thunder', name: 'Thunder' },
    { id: 'synth',   name: 'Synth'   },
    { id: 'car',     name: 'Car'     },
    { id: 'whistle', name: 'Whistle' },
    { id: 'bugle',   name: 'Bugle'   },
    { id: 'drum',    name: 'Drum'    },
    { id: 'piano',   name: 'Piano'   },
    { id: 'laugh',   name: 'Laugh'   },
    { id: 'evil',    name: 'Evil'    },
    { id: 'timesup', name: "Time's Up" },
    { id: 'cheer',   name: 'Cheer'   },
    { id: 'scream',  name: 'Scream'  },
    { id: 'wow',     name: 'Wow'     },
    { id: 'yawn',    name: 'Yawn'    },
    { id: 'cough',   name: 'Cough'   },
    { id: 'sneeze',  name: 'Sneeze'  },
    { id: 'clap',    name: 'Clap'    },
    { id: 'boom',    name: 'Boom'    },
    { id: 'knife',   name: 'Knife'   },
    { id: 'siren',   name: 'Siren'   },
    { id: 'alarm',   name: 'Alarm'   },
    { id: 'cat',     name: 'Cat'     },
    { id: 'dog',     name: 'Dog'     }
  ].map(function (s) { s.file = 'sounds/' + s.id + '.mp3'; return s; });

  function clampMs(ms) {
    if (!isFinite(ms) || ms < 0) return 0;
    return Math.min(Math.round(ms), MAX_MS);
  }

  // "05:00" / "1:05:00". Rounds up so 4:59.2 still reads 05:00 until it passes.
  function formatMs(ms) {
    var totalSec = Math.ceil(clampMs(ms) / 1000);
    var h = Math.floor(totalSec / 3600);
    var m = Math.floor((totalSec % 3600) / 60);
    var s = totalSec % 60;
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    return h > 0 ? h + ':' + pad(m) + ':' + pad(s) : pad(m) + ':' + pad(s);
  }

  function parseHMS(h, m, s) {
    h = Math.max(0, Math.min(99, Math.floor(+h) || 0));
    m = Math.max(0, Math.min(59, Math.floor(+m) || 0));
    s = Math.max(0, Math.min(59, Math.floor(+s) || 0));
    return clampMs((h * 3600 + m * 60 + s) * 1000);
  }

  // State machine. All times are injected (ms epoch) for testability.
  // status: idle | running | paused | done
  function createTimer(durationMs) {
    var total = clampMs(durationMs);
    var remaining = total;
    var status = 'idle';
    var endsAt = null;

    function sync(now) {
      if (status === 'running') {
        remaining = Math.max(0, endsAt - now);
        if (remaining <= 0) { status = 'done'; endsAt = null; }
      }
      return remaining;
    }
    return {
      get status() { return status; },
      get totalMs() { return total; },
      remainingMs: function (now) { return sync(now); },
      progress: function (now) { // 1 = full, 0 = empty
        sync(now);
        return total > 0 ? remaining / total : 0;
      },
      setDuration: function (ms) {
        total = clampMs(ms); remaining = total; status = 'idle'; endsAt = null;
      },
      start: function (now) {
        if (status === 'running') return false;
        if (status === 'done' || remaining <= 0) remaining = total;
        if (remaining <= 0) return false;
        endsAt = now + remaining; status = 'running'; return true;
      },
      pause: function (now) {
        if (status !== 'running') return false;
        sync(now);
        if (status === 'running') { status = 'paused'; endsAt = null; }
        return true;
      },
      toggle: function (now) {
        return status === 'running' ? (this.pause(now), 'paused')
             : (this.start(now) ? 'running' : status);
      },
      reset: function () {
        remaining = total; status = 'idle'; endsAt = null;
      },
      addMs: function (ms, now) {
        sync(now);
        total = clampMs(total + ms);
        remaining = clampMs(remaining + ms);
        if (status === 'running') endsAt = now + remaining;
        if (status === 'done' && remaining > 0) status = 'paused';
        return remaining;
      },
      tick: function (now) { // returns true exactly on the running -> done edge
        var before = status;
        sync(now);
        return before === 'running' && status === 'done';
      }
    };
  }

  // Clock-hand angles (deg, 0 = 12 o'clock, clockwise) for a remaining
  // duration, so device hands sweep backwards as time runs out.
  function handAngles(remMs) {
    var sec = Math.max(0, remMs) / 1000;
    return {
      s: (sec % 60) / 60 * 360,
      m: ((sec / 60) % 60) / 60 * 360,
      h: ((sec / 3600) % 12) / 12 * 360
    };
  }

  // MRU style order: recently used first (most recent at the front),
  // never-used keep their catalog order behind. Unknown ids are dropped.
  function orderThemes(themes, mruIds) {
    var byId = {};
    themes.forEach(function (t) { byId[t.id] = t; });
    var seen = {}, out = [];
    (mruIds || []).forEach(function (id) {
      if (byId[id] && !seen[id]) { seen[id] = true; out.push(byId[id]); }
    });
    themes.forEach(function (t) { if (!seen[t.id]) out.push(t); });
    return out;
  }

  // New MRU list with `id` moved to the front.
  function touchMru(mruIds, id) {
    var out = [id];
    (mruIds || []).forEach(function (x) { if (x !== id) out.push(x); });
    return out;
  }

  // Style categories for the picker. Every theme belongs to exactly one
  // real category (its `cat`); 'all' and 'recent' are views over the same
  // 48. Order here is the order of the category bar.
  var CATEGORIES = [
    { id: 'all',         name: 'All' },
    { id: 'recent',      name: 'Recent' },
    { id: 'instruments', name: 'Instruments' },
    { id: 'minimal',     name: 'Minimal' },
    { id: 'retro',       name: 'Retro' },
    { id: 'nature',      name: 'Nature' },
    { id: 'art',         name: 'Art' }
  ];

  function normalizeCategory(catId) {
    for (var i = 0; i < CATEGORIES.length; i++)
      if (CATEGORIES[i].id === catId) return catId;
    return 'all';
  }

  // Themes visible in a category, MRU-first then default order.
  // 'recent' is only what this session has used, most recent first.
  function themesInCategory(themes, mruIds, catId) {
    catId = normalizeCategory(catId);
    if (catId === 'recent') {
      var byId = {}, seen = {}, out = [];
      themes.forEach(function (t) { byId[t.id] = t; });
      (mruIds || []).forEach(function (id) {
        if (byId[id] && !seen[id]) { seen[id] = true; out.push(byId[id]); }
      });
      return out;
    }
    var ordered = orderThemes(themes, mruIds);
    if (catId === 'all') return ordered;
    return ordered.filter(function (t) { return t.cat === catId; });
  }

  // { all: 48, recent: n, instruments: 12, ... } for the category bar.
  function categoryCounts(themes, mruIds) {
    var counts = {};
    CATEGORIES.forEach(function (c) {
      counts[c.id] = themesInCategory(themes, mruIds, c.id).length;
    });
    return counts;
  }

  return {
    PRESETS_MIN: PRESETS_MIN,
    handAngles: handAngles,
    orderThemes: orderThemes,
    touchMru: touchMru,
    CATEGORIES: CATEGORIES,
    normalizeCategory: normalizeCategory,
    themesInCategory: themesInCategory,
    categoryCounts: categoryCounts,
    MAX_MS: MAX_MS,
    THEMES: THEMES,
    SOUNDS: SOUNDS,
    formatMs: formatMs,
    parseHMS: parseHMS,
    clampMs: clampMs,
    createTimer: createTimer
  };
});
