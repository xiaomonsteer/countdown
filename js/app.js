(function () {
  'use strict';
  var L = window.CountdownLogic;
  var DEV = window.CountdownDevices;
  var $ = function (id) { return document.getElementById(id); };
  var stage = $('stage'), digitsEl = $('digits'), mainBtn = $('mainbtn'),
      resetBtn = $('resetbtn'), plusBtn = $('plusbtn'), fullBtn = $('fullbtn'),
      presetsEl = $('presets'), doneBox = $('donebox'), stopBtn = $('stopbtn'),
      drawer = $('drawer'), backdrop = $('backdrop'), drawerBody = $('drawerbody'),
      drawerTitle = $('drawertitle'), volWrap = $('volwrap'), volEl = $('vol'),
      fsBar = $('fsbar'), fsPause = $('fspause'), fsExit = $('fsexit'),
      deviceWrap = stage.querySelector('.devicewrap');

  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('cd.' + k); return v == null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('cd.' + k, v); } catch (e) {} }
  };

  var session = {
    get: function (k) { try { return sessionStorage.getItem('cd.' + k); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem('cd.' + k, v); } catch (e) {} }
  };
  var mru = [];
  try { mru = JSON.parse(session.get('mru') || '[]'); if (!Array.isArray(mru)) mru = []; } catch (e) { mru = []; }
  var styleCat = L.normalizeCategory(session.get('cat'));
  var reducedMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // First visit (nothing stored): open on Watch, the lead timer object.
  // A stored choice always wins and is never overridden.
  var theme = L.THEMES.filter(function (t) { return t.id === store.get('theme', 'watch'); })[0] || L.THEMES[0];
  var sound = L.SOUNDS.filter(function (s) { return s.id === store.get('sound', 'bell'); })[0] || L.SOUNDS[0];
  var volume = Math.min(1, Math.max(0, parseFloat(store.get('volume', '0.8')) || 0.8));
  var durationMs = L.clampMs(parseInt(store.get('duration', '300000'), 10) || 300000);
  if (durationMs <= 0) durationMs = 300000;

  var timer = L.createTimer(durationMs);
  var audio = new Audio();
  audio.preload = 'auto';
  var previewAudio = new Audio();
  var raf = 0, wakeLock = null, vibrateTimer = 0;

  /* ---------- digits ---------- */
  var charSpans = [];
  function renderDigits(text) {
    if (charSpans.length !== text.length) {
      digitsEl.innerHTML = '';
      charSpans = text.split('').map(function (c) {
        var s = document.createElement('span');
        s.className = 'ch' + (c === ':' ? ' colon' : '');
        s.textContent = c;
        digitsEl.appendChild(s);
        return s;
      });
      digitsEl.classList.toggle('long', text.length > 5);
      return;
    }
    for (var i = 0; i < text.length; i++) {
      if (charSpans[i].textContent !== text[i]) {
        charSpans[i].textContent = text[i];
        if (theme.layout === 'flip' && text[i] !== ':') {
          var el = charSpans[i];
          el.classList.remove('flipping');
          void el.offsetWidth;
          el.classList.add('flipping');
        }
      }
    }
  }

  /* ---------- progress visuals ---------- */
  var ringProg = stage.querySelector('.ring-prog');
  var CIRC = 578.05;
  var ticksG = stage.querySelector('.ticks');
  var tickEls = [];
  (function buildTicks() {
    var NS = 'http://www.w3.org/2000/svg';
    for (var i = 0; i < 60; i++) {
      var a = (i / 60) * Math.PI * 2;
      var major = i % 5 === 0;
      var r1 = major ? 78 : 84, r2 = 92;
      var line = document.createElementNS(NS, 'line');
      line.setAttribute('x1', 100 + r1 * Math.cos(a));
      line.setAttribute('y1', 100 + r1 * Math.sin(a));
      line.setAttribute('x2', 100 + r2 * Math.cos(a));
      line.setAttribute('y2', 100 + r2 * Math.sin(a));
      if (major) line.setAttribute('stroke-width', '3');
      ticksG.appendChild(line);
      tickEls.push(line);
    }
  })();
  var blocksEl = stage.querySelector('.blocks');
  var blockEls = [];
  for (var bi = 0; bi < 24; bi++) {
    var b = document.createElement('i');
    blocksEl.appendChild(b);
    blockEls.push(b);
  }
  var barEl = stage.querySelector('.bar');
  var lastTickLit = -1, lastBlockLit = -1;

  function renderProgress(p) { // p: 1 full -> 0 empty
    ringProg.style.strokeDashoffset = String(CIRC * (1 - p));
    barEl.style.transform = 'scaleX(' + p + ')';
    var lit = Math.round(p * 60);
    if (lit !== lastTickLit) {
      lastTickLit = lit;
      for (var i = 0; i < 60; i++) tickEls[i].classList.toggle('on', i < lit);
    }
    var bl = Math.round(p * 24);
    if (bl !== lastBlockLit) {
      lastBlockLit = bl;
      for (var j = 0; j < 24; j++) blockEls[j].classList.toggle('on', j < bl);
    }
  }

  /* ---------- state / UI sync ---------- */
  var lastTitleSec = -1;
  function syncUI(now) {
    var st = timer.status;
    document.body.classList.toggle('running', st === 'running');
    document.body.classList.toggle('paused', st === 'paused');
    document.body.classList.toggle('done', st === 'done');
    mainBtn.textContent = st === 'running' ? 'Pause' : (st === 'paused' ? 'Resume' : 'Start');
    fsPause.textContent = st === 'running' ? 'Pause' : 'Start';
    resetBtn.querySelector('span').textContent = st === 'running' ? 'Hold' : 'Reset';
    doneBox.hidden = st !== 'done';
    var rem = timer.remainingMs(now);
    document.body.classList.toggle('ending', st === 'running' && rem <= 10000 && rem > 0);
    renderDigits(L.formatMs(rem));
    renderProgress(timer.progress(now));
    if (theme.layout === 'device' && deviceWrap.firstChild) {
      DEV.update(deviceWrap.firstChild, {
        p: timer.progress(now), remMs: rem, totalMs: timer.totalMs,
        elapsedMs: timer.totalMs - rem, nowMs: now, running: st === 'running', reduced: reducedMotion
      });
    }
    var sec = Math.ceil(rem / 1000);
    if (sec !== lastTitleSec || st === 'done') {
      lastTitleSec = sec;
      document.title = st === 'done' ? 'TIME UP'
        : (st === 'running' || st === 'paused') ? L.formatMs(rem) + ' · Timer' : 'Timer';
    }
  }

  function loop() {
    var now = performance.now();
    if (timer.tick(now)) onDone();
    syncUI(now);
    // Always ticking: pendulum/balance/flame stay alive at idle too.
    raf = requestAnimationFrame(loop);
  }
  function startLoop() { cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }

  /* ---------- wake lock ---------- */
  function requestWake() {
    if (!('wakeLock' in navigator)) return;
    navigator.wakeLock.request('screen').then(function (wl) {
      wakeLock = wl;
      wl.addEventListener('release', function () { if (wakeLock === wl) wakeLock = null; });
    }).catch(function () {});
  }
  function releaseWake() {
    if (wakeLock) { wakeLock.release().catch(function () {}); wakeLock = null; }
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && (timer.status === 'running' || document.body.classList.contains('fs'))) requestWake();
  });

  /* ---------- alarm ---------- */
  function playAlarm() {
    audio.src = sound.file;
    audio.loop = true;
    audio.volume = volume;
    var p = audio.play();
    if (p && p.catch) p.catch(function () {});
    if (navigator.vibrate) {
      navigator.vibrate([300, 150, 300, 150, 600]);
      vibrateTimer = setInterval(function () { navigator.vibrate([300, 150, 300]); }, 2500);
    }
  }
  function stopAlarm() {
    audio.pause();
    audio.currentTime = 0;
    clearInterval(vibrateTimer);
    if (navigator.vibrate) navigator.vibrate(0);
  }
  function onDone() {
    playAlarm();
    showFsUI();
    syncUI(performance.now());
  }
  stopBtn.addEventListener('click', function () {
    stopAlarm();
    timer.reset();
    releaseWake();
    syncUI(performance.now());
  });

  /* ---------- controls ---------- */
  function toggle() {
    var now = performance.now();
    if (timer.status === 'done') { stopAlarm(); timer.reset(); }
    var st = timer.toggle(now);
    if (st === 'running') { requestWake(); startLoop(); }
    else if (timer.status !== 'running') releaseWake();
    syncUI(now);
  }
  mainBtn.addEventListener('click', toggle);
  fsPause.addEventListener('click', toggle);
  plusBtn.addEventListener('click', function () {
    var now = performance.now();
    timer.addMs(60000, now);
    store.set('duration', String(timer.totalMs));
    markPreset();
    syncUI(now);
  });

  // Reset: tap when idle/paused; hold 650ms while running (mis-tap guard).
  resetBtn.innerHTML = '<i class="holdfill"></i><span>Reset</span>';
  var holdFill = resetBtn.querySelector('.holdfill');
  var holdStart = 0, holdRaf = 0;
  function doReset() {
    stopAlarm();
    timer.reset();
    releaseWake();
    syncUI(performance.now());
  }
  resetBtn.addEventListener('pointerdown', function (e) {
    if (timer.status !== 'running') return;
    e.preventDefault();
    holdStart = performance.now();
    (function step() {
      var p = Math.min(1, (performance.now() - holdStart) / 650);
      holdFill.style.transform = 'scaleX(' + p + ')';
      if (p >= 1) { holdFill.style.transform = 'scaleX(0)'; doReset(); return; }
      holdRaf = requestAnimationFrame(step);
    })();
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
    resetBtn.addEventListener(ev, function () {
      cancelAnimationFrame(holdRaf);
      holdFill.style.transform = 'scaleX(0)';
    });
  });
  resetBtn.addEventListener('click', function () {
    if (timer.status !== 'running') doReset();
  });

  /* ---------- presets + custom ---------- */
  var presetBtns = [];
  L.PRESETS_MIN.forEach(function (min) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.innerHTML = min + '<small>m</small>';
    btn.addEventListener('click', function () { setDuration(min * 60000); });
    presetsEl.appendChild(btn);
    presetBtns.push({ min: min, btn: btn });
  });
  function markPreset() {
    presetBtns.forEach(function (p) {
      p.btn.classList.toggle('sel', timer.totalMs === p.min * 60000);
    });
    var totalSec = Math.round(timer.totalMs / 1000);
    $('in-h').value = Math.floor(totalSec / 3600);
    $('in-m').value = Math.floor((totalSec % 3600) / 60);
    $('in-s').value = totalSec % 60;
  }
  function setDuration(ms) {
    if (ms <= 0) return;
    stopAlarm();
    timer.setDuration(ms);
    store.set('duration', String(ms));
    markPreset();
    syncUI(performance.now());
  }
  $('setbtn').addEventListener('click', function () {
    var ms = L.parseHMS($('in-h').value, $('in-m').value, $('in-s').value);
    if (ms > 0) setDuration(ms);
  });
  ['in-h', 'in-m', 'in-s'].forEach(function (id) {
    $(id).addEventListener('keydown', function (e) {
      if (e.key === 'Enter') $('setbtn').click();
    });
  });

  /* ---------- theme / sound ---------- */
  function applyTheme(t) {
    theme = t;
    stage.dataset.theme = t.id;
    stage.dataset.layout = t.layout;
    deviceWrap.innerHTML = t.layout === 'device' ? DEV.build(t.id) : '';
    store.set('theme', t.id);
    lastTickLit = -1; lastBlockLit = -1;
    syncUI(performance.now());
  }
  function applySound(s, preview) {
    sound = s;
    store.set('sound', s.id);
    audio.src = s.file; // preload for the alarm moment
    if (preview) {
      previewAudio.src = s.file;
      previewAudio.volume = volume;
      previewAudio.currentTime = 0;
      var p = previewAudio.play();
      if (p && p.catch) p.catch(function () {});
    }
  }
  volEl.value = Math.round(volume * 100);
  volEl.addEventListener('input', function () {
    volume = volEl.value / 100;
    store.set('volume', String(volume));
    audio.volume = volume;
    previewAudio.volume = volume;
  });

  /* ---------- drawer ---------- */
  var drawerMode = null;
  function openDrawer(mode) {
    drawerMode = mode;
    drawerTitle.textContent = mode === 'style' ? 'Style' : 'Sound';
    volWrap.hidden = mode !== 'sound';
    drawerBody.innerHTML = '';
    if (mode === 'style') {
      // Category bar (sticky) + filtered grid. MRU order applies inside
      // every category; the chosen category is kept in sessionStorage.
      var catBar = document.createElement('div');
      catBar.className = 'catbar';
      catBar.setAttribute('role', 'group');
      catBar.setAttribute('aria-label', 'Style');
      var grid = document.createElement('div');
      grid.className = 'stylegrid';
      var empty = document.createElement('div');
      empty.className = 'catempty';
      empty.textContent = 'None';
      empty.hidden = true;
      var chipBtns = {};

      function updateChips() {
        var counts = L.categoryCounts(L.THEMES, mru);
        L.CATEGORIES.forEach(function (c) {
          var btn = chipBtns[c.id];
          btn.querySelector('.cnt').textContent = counts[c.id];
          btn.classList.toggle('sel', c.id === styleCat);
          btn.setAttribute('aria-pressed', c.id === styleCat ? 'true' : 'false');
        });
      }

      function buildTile(t) {
        var tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'tile' + (t.id === theme.id ? ' sel' : '');
        tile.dataset.theme = t.id;
        tile.dataset.layout = t.layout;
        tile.innerHTML = '<span class="pv"><span class="fx"></span><span class="pvring"></span>' +
          '<span class="pvbar"><i></i></span><span class="pvdev"></span><span class="num">5:00</span></span>' +
          '<span class="nm">' + t.name + '</span>';
        if (t.layout === 'device') {
          var pv = tile.querySelector('.pvdev');
          pv.innerHTML = DEV.build(t.id);
          DEV.update(pv.firstChild, { p: 0.62, remMs: 187000, totalMs: 300000, elapsedMs: 113000, running: true, reduced: reducedMotion });
        }
        tile.addEventListener('click', function () {
          applyTheme(t);
          grid.querySelectorAll('.tile').forEach(function (el) { el.classList.remove('sel'); });
          tile.classList.add('sel');
          // MRU: used style runs to the front of the current view
          // (sessionStorage), FLIP-animated, scroll position preserved.
          mru = L.touchMru(mru, t.id);
          session.set('mru', JSON.stringify(mru));
          updateChips(); // Recent count may have grown
          if (grid.firstChild !== tile) {
            var tiles = Array.prototype.slice.call(grid.children);
            var before = tiles.map(function (el) { return el.getBoundingClientRect(); });
            grid.insertBefore(tile, grid.firstChild);
            tiles.forEach(function (el, i) {
              var after = el.getBoundingClientRect();
              var dx = before[i].left - after.left, dy = before[i].top - after.top;
              if (!dx && !dy) return;
              el.style.transition = 'none';
              el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
              requestAnimationFrame(function () {
                el.style.transition = 'transform .38s cubic-bezier(.2,.9,.25,1)';
                el.style.transform = '';
                setTimeout(function () { el.style.transition = ''; }, 400);
              });
            });
          }
        });
        return tile;
      }

      function renderGrid() {
        var list = L.themesInCategory(L.THEMES, mru, styleCat);
        grid.innerHTML = '';
        list.forEach(function (t) { grid.appendChild(buildTile(t)); });
        empty.hidden = list.length > 0;
        grid.hidden = list.length === 0;
        if (!reducedMotion) {
          grid.classList.remove('catin');
          void grid.offsetWidth;
          grid.classList.add('catin');
        }
      }

      function selectCat(catId, focusChip) {
        styleCat = L.normalizeCategory(catId);
        session.set('cat', styleCat);
        updateChips();
        renderGrid();
        drawerBody.scrollTop = 0;
        var chip = chipBtns[styleCat];
        if (focusChip) chip.focus();
        chip.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }

      L.CATEGORIES.forEach(function (c) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'catbtn';
        btn.dataset.cat = c.id;
        btn.innerHTML = c.name + '<span class="cnt"></span>';
        btn.addEventListener('click', function () { selectCat(c.id, false); });
        chipBtns[c.id] = btn;
        catBar.appendChild(btn);
      });
      catBar.addEventListener('keydown', function (e) {
        var ids = L.CATEGORIES.map(function (c) { return c.id; });
        var i = ids.indexOf(styleCat);
        var j = null;
        if (e.key === 'ArrowRight') j = Math.min(ids.length - 1, i + 1);
        else if (e.key === 'ArrowLeft') j = Math.max(0, i - 1);
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = ids.length - 1;
        if (j === null) return;
        e.preventDefault();
        selectCat(ids[j], true);
      });

      drawerBody.appendChild(catBar);
      drawerBody.appendChild(grid);
      drawerBody.appendChild(empty);
      updateChips();
      renderGrid();
      // Bring the remembered category chip into view once visible.
      requestAnimationFrame(function () {
        if (chipBtns[styleCat])
          chipBtns[styleCat].scrollIntoView({ block: 'nearest', inline: 'nearest' });
      });
    } else {
      var list = document.createElement('div');
      list.className = 'soundlist';
      L.SOUNDS.forEach(function (s) {
        var row = document.createElement('button');
        row.type = 'button';
        row.className = 'srow' + (s.id === sound.id ? ' sel' : '');
        row.innerHTML = '<span class="nm">' + s.name + '</span><span class="play">▶</span>';
        row.addEventListener('click', function () {
          applySound(s, true);
          list.querySelectorAll('.srow').forEach(function (el) { el.classList.remove('sel'); });
          row.classList.add('sel');
        });
        list.appendChild(row);
      });
      drawerBody.appendChild(list);
    }
    drawer.hidden = false;
    backdrop.hidden = false;
    if (mode === 'style') drawerBody.scrollTop = 0;
    else {
      var sel = drawerBody.querySelector('.sel');
      if (sel) sel.scrollIntoView({ block: 'center' });
    }
  }
  function closeDrawer() {
    drawer.hidden = true;
    backdrop.hidden = true;
    drawerMode = null;
    previewAudio.pause();
  }
  $('stylebtn').addEventListener('click', function () { openDrawer('style'); });
  $('soundbtn').addEventListener('click', function () { openDrawer('sound'); });
  $('drawerclose').addEventListener('click', closeDrawer);
  backdrop.addEventListener('click', closeDrawer);

  /* ---------- fullscreen ---------- */
  var fsHideTimer = 0;
  function isFs() { return document.body.classList.contains('fs'); }
  function showFsUI() {
    if (!isFs()) return;
    document.body.classList.remove('hideui');
    clearTimeout(fsHideTimer);
    fsHideTimer = setTimeout(function () {
      if (timer.status !== 'done') document.body.classList.add('hideui');
    }, 2600);
  }
  function enterFs() {
    document.body.classList.add('fs');
    fsBar.hidden = false;
    var el = document.documentElement;
    var req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req) {
      var p;
      try { p = req.call(el); } catch (e) { p = null; }
      if (p && p.catch) p.catch(function () { document.body.classList.add('pseudofs'); });
    } else {
      document.body.classList.add('pseudofs'); // iPhone Safari etc.
    }
    requestWake();
    showFsUI();
    syncUI(performance.now());
  }
  function exitFs() {
    document.body.classList.remove('fs', 'pseudofs', 'hideui');
    fsBar.hidden = true;
    clearTimeout(fsHideTimer);
    if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
    else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
    if (timer.status !== 'running') releaseWake();
    syncUI(performance.now());
  }
  fullBtn.addEventListener('click', enterFs);
  fsExit.addEventListener('click', exitFs);
  document.addEventListener('fullscreenchange', function () {
    if (!document.fullscreenElement && isFs() && !document.body.classList.contains('pseudofs')) exitFs();
  });
  stage.addEventListener('pointerdown', function () { if (isFs()) showFsUI(); });
  document.addEventListener('mousemove', function () { if (isFs()) showFsUI(); });
  fsBar.addEventListener('pointerdown', function () { showFsUI(); });

  /* ---------- keyboard ---------- */
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (!drawerMode) toggle();
    } else if (e.key === 'f' || e.key === 'F') {
      isFs() ? exitFs() : enterFs();
    } else if (e.key === 'Escape') {
      if (drawerMode) closeDrawer();
      else if (isFs()) exitFs();
    }
  });

  /* ---------- 3D tilt parallax ---------- */
  // Pointer (mouse/pen) drives --px/--py on the stage; CSS layers drift at
  // different rates. Gyro joins in only where it fires without a permission
  // prompt (never ask). Reduced motion: no tilt at all.
  (function tilt() {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var tx = 0, ty = 0, cx = 0, cy = 0, rafT = 0;
    function step() {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      if (Math.abs(tx - cx) < 0.001 && Math.abs(ty - cy) < 0.001) { cx = tx; cy = ty; }
      stage.style.setProperty('--px', cx.toFixed(4));
      stage.style.setProperty('--py', cy.toFixed(4));
      rafT = (cx !== tx || cy !== ty) ? requestAnimationFrame(step) : 0;
    }
    function kick() { if (!rafT) rafT = requestAnimationFrame(step); }
    stage.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var r = stage.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      kick();
    });
    stage.addEventListener('pointerleave', function () { tx = 0; ty = 0; kick(); });
    window.addEventListener('deviceorientation', function (e) {
      if (e.gamma == null || e.beta == null) return;
      tx = Math.max(-1, Math.min(1, e.gamma / 28));
      ty = Math.max(-1, Math.min(1, (e.beta - 42) / 28));
      kick();
    });
  })();

  /* ---------- init ---------- */
  applyTheme(theme);
  applySound(sound, false);
  markPreset();
  syncUI(performance.now());
  startLoop();
})();
