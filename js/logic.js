// Pure countdown logic + catalogs. No DOM. Works in browser and Node.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CountdownLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PRESETS_MIN = [1, 3, 5, 10, 15, 30, 45, 60];
  var MAX_MS = 99 * 3600 * 1000 + 59 * 60 * 1000 + 59 * 1000;

  // 48 styles. layout: ring | bar | plain | flip | blocks | dial | device
  // 48 styles. layout: ring | bar | plain | flip | blocks | dial | device
  // Default order: the 12 timer objects first, then the 36 art styles.
  var THEMES = [
    // Timer objects — mechanism driven by remaining time (js/devices.js)
    { id: 'watch',    name: 'Watch',     layout: 'device' },
    { id: 'hourglass',name: 'Hourglass', layout: 'device' },
    { id: 'drip',     name: 'Drip',      layout: 'device' },
    { id: 'pendulum', name: 'Pendulum',  layout: 'device' },
    { id: 'sundial',  name: 'Sundial',   layout: 'device' },
    { id: 'candle',   name: 'Candle',    layout: 'device' },
    { id: 'incense',  name: 'Incense',   layout: 'device' },
    { id: 'metronome',name: 'Metronome', layout: 'device' },
    { id: 'orrery',   name: 'Orrery',    layout: 'device' },
    { id: 'pocket',   name: 'Pocket',    layout: 'device' },
    { id: 'tower',    name: 'Tower',     layout: 'device' },
    { id: 'wheel',    name: 'Wheel',     layout: 'device' },
    { id: 'swiss',    name: 'Swiss',    layout: 'bar'   },
    { id: 'bauhaus',  name: 'Bauhaus',  layout: 'bar'   },
    { id: 'deco',     name: 'Deco',     layout: 'dial'  },
    { id: 'mono',     name: 'Mono',     layout: 'plain' },
    { id: 'paper',    name: 'Paper',    layout: 'plain' },
    { id: 'news',     name: 'News',     layout: 'bar'   },
    { id: 'blueprint',name: 'Blueprint',layout: 'ring'  },
    { id: 'lcd',      name: 'LCD',      layout: 'plain' },
    { id: 'crt',      name: 'CRT',      layout: 'plain' },
    { id: 'terminal', name: 'Terminal', layout: 'plain' },
    { id: 'neon',     name: 'Neon',     layout: 'ring'  },
    { id: 'cyber',    name: 'Cyber',    layout: 'bar'   },
    { id: 'vapor',    name: 'Vapor',    layout: 'plain' },
    { id: 'pixel',    name: 'Pixel',    layout: 'blocks'},
    { id: 'flip',     name: 'Flip',     layout: 'flip'  },
    { id: 'glass',    name: 'Glass',    layout: 'ring'  },
    { id: 'soft',     name: 'Soft',     layout: 'ring'  },
    { id: 'clay',     name: 'Clay',     layout: 'bar'   },
    { id: 'ink',      name: 'Ink',      layout: 'plain' },
    { id: 'sakura',   name: 'Sakura',   layout: 'ring'  },
    { id: 'zen',      name: 'Zen',      layout: 'dial'  },
    { id: 'ocean',    name: 'Ocean',    layout: 'ring'  },
    { id: 'deep',     name: 'Deep',     layout: 'ring'  },
    { id: 'lava',     name: 'Lava',     layout: 'bar'   },
    { id: 'forest',   name: 'Forest',   layout: 'ring'  },
    { id: 'desert',   name: 'Desert',   layout: 'plain' },
    { id: 'aurora',   name: 'Aurora',   layout: 'ring'  },
    { id: 'space',    name: 'Space',    layout: 'dial'  },
    { id: 'sunset',   name: 'Sunset',   layout: 'plain' },
    { id: 'candy',    name: 'Candy',    layout: 'bar'   },
    { id: 'memphis',  name: 'Memphis',  layout: 'bar'   },
    { id: 'royal',    name: 'Royal',    layout: 'ring'  },
    { id: 'mint',     name: 'Mint',     layout: 'ring'  },
    { id: 'amber',    name: 'Amber',    layout: 'plain' },
    { id: 'ice',      name: 'Ice',      layout: 'ring'  },
    { id: 'rose',     name: 'Rose',      layout: 'ring'  },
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

  return {
    PRESETS_MIN: PRESETS_MIN,
    handAngles: handAngles,
    orderThemes: orderThemes,
    touchMru: touchMru,
    MAX_MS: MAX_MS,
    THEMES: THEMES,
    SOUNDS: SOUNDS,
    formatMs: formatMs,
    parseHMS: parseHMS,
    clampMs: clampMs,
    createTimer: createTimer
  };
});
