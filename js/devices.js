// Timer-object styles: hand-drawn layered SVG devices whose mechanism is
// driven by the remaining time. build(id) -> svg markup; update(root, state)
// where state = {p, remMs, totalMs, elapsedMs, running, reduced}.
// p: 1 full -> 0 empty. No external assets; all gradients/patterns inline.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CountdownDevices = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var L = (typeof module === 'object' && module.exports)
    ? require('./logic.js')
    : (typeof self !== 'undefined' ? self.CountdownLogic : null);

  function r1(n) { return Math.round(n * 10) / 10; }
  function pt(cx, cy, r, deg) {
    var a = (deg - 90) * Math.PI / 180;
    return [r1(cx + r * Math.cos(a)), r1(cy + r * Math.sin(a))];
  }
  // minute/hour tick ring
  function ticks(cx, cy, rOut, len, n, color, w, majorEvery, majorLen) {
    var s = '';
    for (var i = 0; i < n; i++) {
      var major = majorEvery && i % majorEvery === 0;
      var a = pt(cx, cy, rOut, i / n * 360), b = pt(cx, cy, rOut - (major ? majorLen : len), i / n * 360);
      s += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] +
        '" stroke="' + color + '" stroke-width="' + (major ? w * 1.9 : w) + '" stroke-linecap="round"/>';
    }
    return s;
  }
  var ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  function roman(cx, cy, r, size, fill) {
    var s = '';
    for (var i = 0; i < 12; i++) {
      var p = pt(cx, cy, r, i * 30);
      s += '<text x="' + p[0] + '" y="' + r1(p[1] + size * 0.36) + '" text-anchor="middle" ' +
        'font-family="Georgia,serif" font-size="' + size + '" font-weight="600" fill="' + fill + '">' + ROMAN[i] + '</text>';
    }
    return s;
  }
  // toothed gear with spokes, hub and ruby bearing; rotates via data-role
  function gear(cx, cy, r, teeth, fill, stroke, role, speed, dir) {
    var pts = [], step = 360 / teeth;
    for (var i = 0; i < teeth; i++) {
      var a = i * step;
      [[r, a], [r, a + step * 0.34], [r * 0.86, a + step * 0.5], [r * 0.86, a + step * 0.84]]
        .forEach(function (q) { var p = pt(cx, cy, q[0], q[1]); pts.push(p[0] + ',' + p[1]); });
    }
    var spokes = '';
    for (var j = 0; j < 5; j++) {
      var p1 = pt(cx, cy, r * 0.2, j * 72), p2 = pt(cx, cy, r * 0.78, j * 72);
      spokes += '<line x1="' + p1[0] + '" y1="' + p1[1] + '" x2="' + p2[0] + '" y2="' + p2[1] +
        '" stroke="' + stroke + '" stroke-width="' + r1(r * 0.16) + '" stroke-linecap="round"/>';
    }
    return '<g data-role="' + role + '" data-cx="' + cx + '" data-cy="' + cy + '" data-speed="' + speed +
      '" data-dir="' + (dir || 1) + '">' +
      '<polygon points="' + pts.join(' ') + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.4"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r1(r * 0.8) + '" fill="none" stroke="' + stroke + '" stroke-width="1.6" opacity=".65"/>' +
      spokes +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r1(r * 0.24) + '" fill="' + stroke + '"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r1(r * 0.11) + '" fill="#c21847"/>' +
      '<circle cx="' + r1(cx - r * 0.04) + '" cy="' + r1(cy - r * 0.05) + '" r="' + r1(r * 0.035) + '" fill="#ffd7e4"/></g>';
  }
  function screw(cx, cy, r, fill) {
    return '<g><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '" stroke="rgba(0,0,0,.45)" stroke-width="1"/>' +
      '<line x1="' + r1(cx - r * 0.7) + '" y1="' + cy + '" x2="' + r1(cx + r * 0.7) + '" y2="' + cy +
      '" stroke="rgba(0,0,0,.55)" stroke-width="' + r1(r * 0.32) + '" transform="rotate(38 ' + cx + ' ' + cy + ')"/>' +
      '<circle cx="' + r1(cx - r * 0.35) + '" cy="' + r1(cy - r * 0.4) + '" r="' + r1(r * 0.22) + '" fill="rgba(255,255,255,.65)"/></g>';
  }
  // deterministic speckle texture inside a rect
  function speckle(x, y, w, h, n, color, seed) {
    var s = '';
    for (var i = 0; i < n; i++) {
      var fx = Math.abs(Math.sin(seed + i * 12.9898) * 43758.5453) % 1;
      var fy = Math.abs(Math.sin(seed + i * 78.233) * 12543.123) % 1;
      s += '<circle cx="' + r1(x + fx * w) + '" cy="' + r1(y + fy * h) + '" r="' + r1(0.8 + fx * 1.7) +
        '" fill="' + color + '" opacity="' + r1(0.1 + fy * 0.22) + '"/>';
    }
    return s;
  }
  // wavy wood-grain lines, vertical
  function grainV(x, y, h, n, gap, color, op) {
    var s = '';
    for (var i = 0; i < n; i++) {
      var gx = x + i * gap;
      s += '<path d="M' + gx + ',' + y + ' C' + (gx + 5) + ',' + r1(y + h * 0.3) + ' ' +
        (gx - 5) + ',' + r1(y + h * 0.62) + ' ' + (gx + 2) + ',' + (y + h) +
        '" fill="none" stroke="' + color + '" stroke-width="1.6" opacity="' + op + '"/>';
    }
    return s;
  }
  function shadow(cx, cy, rx) {
    return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + r1(rx * 0.13) +
      '" fill="rgba(0,0,0,.38)"/>';
  }
  function svg(id, defs, body) {
    return '<svg class="devsvg" data-device="' + id + '" viewBox="0 0 400 400" aria-hidden="true">' +
      '<defs>' + defs + '</defs>' + body + '</svg>';
  }
  function lg(id, x1, y1, x2, y2, stops) {
    return '<linearGradient id="' + id + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '">' +
      stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"/>'; }).join('') + '</linearGradient>';
  }
  function rg(id, cx, cy, stops) {
    return '<radialGradient id="' + id + '" cx="' + cx + '" cy="' + cy + '" r="0.85">' +
      stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"/>'; }).join('') + '</radialGradient>';
  }

  /* ================= Watch — open-heart mechanical ================= */
  function watch() {
    var P = 'watch-';
    var defs =
      lg(P + 'steel', 0, 0, 1, 1, [[0, '#f4f7fa'], [.35, '#aeb9c6'], [.55, '#e8edf3'], [.78, '#7e8b9c'], [1, '#c9d3df']]) +
      rg(P + 'dial', .42, .36, [[0, '#2c4a73'], [.55, '#16283f'], [1, '#0a1626']]) +
      lg(P + 'gold', 0, 0, 1, 1, [[0, '#ffe9a8'], [.5, '#c9973f'], [1, '#8a5f1d']]) +
      lg(P + 'strap', 0, 0, 1, 0, [[0, '#2a1d16'], [.5, '#4a3222'], [1, '#241811']]);
    var guilloche = '', i, p;
    for (i = 0; i < 15; i++) guilloche += '<circle cx="200" cy="205" r="' + (16 + i * 7.4) + '" fill="none" stroke="rgba(190,220,255,.07)" stroke-width="2.6"/>';
    for (i = 0; i < 72; i++) { p = pt(200, 205, 118, i * 5); guilloche += '<line x1="200" y1="205" x2="' + p[0] + '" y2="' + p[1] + '" stroke="rgba(255,255,255,.028)" stroke-width="2"/>'; }
    var bezelNums = '';
    for (i = 0; i < 12; i++) {
      p = pt(200, 205, 136, i * 30);
      bezelNums += '<text x="' + p[0] + '" y="' + r1(p[1] + 5) + '" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="15" font-weight="700" fill="#e8eef6">' +
        (i === 0 ? '60' : (i * 5 < 10 ? '0' + i * 5 : i * 5)) + '</text>';
    }
    var indices = '';
    for (i = 0; i < 12; i++) {
      var big = i % 3 === 0;
      indices += '<g transform="rotate(' + i * 30 + ' 200 205)">' +
        '<rect x="' + (big ? 194 : 196.4) + '" y="' + (big ? 94 : 90) + '" width="' + (big ? 12 : 7.2) + '" height="' + (big ? 27 : 13) + '" rx="2.4" fill="url(#' + P + 'steel)" stroke="rgba(0,0,0,.55)"/>' +
        '<rect x="' + (big ? 196.6 : 198) + '" y="' + (big ? 97 : 92.4) + '" width="' + (big ? 6.8 : 4) + '" height="' + (big ? 21 : 8.4) + '" rx="1.6" fill="#eaf6ff"/></g>';
    }
    // applied ring around the balance aperture so it reads as a window, not a target
    indices += '<circle cx="266" cy="146" r="37" fill="none" stroke="url(#' + P + 'gold)" stroke-width="3"/>' +
      '<circle cx="138" cy="142" r="40" fill="none" stroke="rgba(200,220,245,.28)" stroke-width="2"/>';
    var strap = function (y, h, flip) {
      var w1 = 118, w2 = 96; // tapers away from the case
      var x1 = 200 - w1 / 2, x2 = 200 - w2 / 2;
      var pts = flip
        ? x1 + ',' + y + ' ' + (x1 + w1) + ',' + y + ' ' + (x2 + w2) + ',' + (y + h) + ' ' + x2 + ',' + (y + h)
        : x2 + ',' + y + ' ' + (x2 + w2) + ',' + y + ' ' + (x1 + w1) + ',' + (y + h) + ' ' + x1 + ',' + (y + h);
      return '<polygon points="' + pts + '" fill="url(#' + P + 'strap)"/>' +
        '<line x1="' + (x1 + 11) + '" y1="' + y + '" x2="' + (x2 + 11) + '" y2="' + (y + h) + '" stroke="#c8a878" stroke-width="2.6" stroke-dasharray="7 5" opacity=".85"/>' +
        '<line x1="' + (x1 + w1 - 11) + '" y1="' + y + '" x2="' + (x2 + w2 - 11) + '" y2="' + (y + h) + '" stroke="#c8a878" stroke-width="2.6" stroke-dasharray="7 5" opacity=".85"/>' +
        '<line x1="200" y1="' + y + '" x2="200" y2="' + (y + h) + '" stroke="rgba(0,0,0,.35)" stroke-width="3"/>';
    };
    var lugs = [138, 248].map(function (x) {
      return '<rect x="' + x + '" y="52" width="15" height="34" rx="6" fill="url(#' + P + 'steel)" stroke="rgba(0,0,0,.4)"/>' +
        '<rect x="' + x + '" y="324" width="15" height="34" rx="6" fill="url(#' + P + 'steel)" stroke="rgba(0,0,0,.4)"/>';
    }).join('');
    return svg('watch', defs,
      strap(-16, 92, false) + strap(334, 92, true) + lugs +
      [368, 390, 412].map(function (y) {
        return '<circle cx="200" cy="' + y + '" r="4.6" fill="#17100b" stroke="rgba(200,168,120,.55)" stroke-width="1.6"/>';
      }).join('') +
      '<rect x="146" y="346" width="108" height="15" rx="6" fill="none" stroke="#5d4030" stroke-width="5"/>' +
      shadow(200, 372, 128) +
      // crown + stem
      '<path d="M338,178 Q362,186 362,205 Q362,224 338,232 L338,220 Q350,214 350,205 Q350,196 338,190Z" fill="url(#' + P + 'steel)" stroke="rgba(0,0,0,.4)"/>' +
      '<rect x="348" y="198" width="14" height="14" fill="#8b98a8"/>' +
      '<rect x="360" y="183" width="24" height="44" rx="8" fill="url(#' + P + 'steel)" stroke="rgba(0,0,0,.45)"/>' +
      [366, 372, 378].map(function (x) { return '<line x1="' + x + '" y1="188" x2="' + x + '" y2="222" stroke="rgba(0,0,0,.4)" stroke-width="2.4"/>'; }).join('') +
      // case + bezel
      '<circle cx="200" cy="205" r="152" fill="url(#' + P + 'steel)"/>' +
      '<circle cx="200" cy="205" r="152" fill="none" stroke="rgba(0,0,0,.45)" stroke-width="2"/>' +
      '<circle cx="200" cy="205" r="146" fill="#101c2c"/>' +
      '<circle cx="200" cy="205" r="146" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.6"/>' +
      ticks(200, 205, 146, 6, 60, 'rgba(220,235,250,.55)', 1.6, 5, 10) + bezelNums +
      // dial
      '<circle cx="200" cy="205" r="121" fill="url(#' + P + 'dial)"/>' + guilloche +
      '<circle cx="200" cy="205" r="121" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="1.4"/>' +
      // mainspring barrel (upper left) with coiled spring
      gear(138, 142, 37, 36, 'url(#' + P + 'gold)', '#6e4c14', 'gear', 6, 1) +
      '<circle cx="138" cy="142" r="24" fill="none" stroke="#5e420f" stroke-width="3" stroke-dasharray="4 3" opacity=".8"/>' +
      '<circle cx="138" cy="142" r="15" fill="none" stroke="#5e420f" stroke-width="3" stroke-dasharray="3 3" opacity=".8"/>' +
      // balance wheel (upper right) + hairspring
      '<circle cx="266" cy="146" r="34" fill="rgba(6,12,22,.55)" stroke="rgba(200,220,245,.35)" stroke-width="1.6"/>' +
      '<g data-role="balance" data-cx="266" data-cy="146">' +
      '<circle cx="266" cy="146" r="27" fill="none" stroke="url(#' + P + 'gold)" stroke-width="6"/>' +
      '<line x1="239" y1="146" x2="293" y2="146" stroke="#c9973f" stroke-width="4"/>' +
      [239, 253, 279, 293].map(function (x) { return '<circle cx="' + x + '" cy="146" r="3.4" fill="#e8edf3" stroke="rgba(0,0,0,.4)"/>'; }).join('') +
      '<circle cx="266" cy="146" r="13" fill="none" stroke="#7fa8d8" stroke-width="1.8" stroke-dasharray="3 2.4"/>' +
      '<circle cx="266" cy="146" r="8" fill="none" stroke="#7fa8d8" stroke-width="1.8" stroke-dasharray="2.4 2"/>' +
      '<circle cx="266" cy="146" r="4.4" fill="#c21847"/><circle cx="264.6" cy="144.6" r="1.5" fill="#ffd7e4"/></g>' +
      // open-heart window (lower left): gear train + bridge + screws
      '<circle cx="146" cy="272" r="45" fill="#0a1220" stroke="url(#' + P + 'gold)" stroke-width="3.4"/>' +
      gear(146, 272, 33, 28, 'url(#' + P + 'gold)', '#6e4c14', 'gear', 18, -1) +
      gear(112, 240, 17, 20, '#cfd9e4', '#5c6a7a', 'gear', 34, 1) +
      '<path d="M104,300 Q146,262 190,296 L182,312 Q146,284 112,314 Z" fill="#9fb0c2" stroke="rgba(0,0,0,.45)"/>' +
      '<path d="M118,302 Q146,278 176,300 M128,308 Q146,292 168,306" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="3"/>' +
      '<path d="M112,296 Q146,268 184,292" fill="none" stroke="rgba(40,55,75,.35)" stroke-width="2.4"/>' +
      screw(120, 301, 6, '#d7e0ea') + screw(176, 300, 6, '#d7e0ea') +
      // small gear lower right + ruby
      gear(268, 268, 22, 24, '#cfd9e4', '#5c6a7a', 'gear', 26, 1) +
      indices +
      // hands: dauphine with lume inlay; red seconds with counterweight
      '<g data-role="hand-h" data-cx="200" data-cy="205"><polygon points="200,140 209,205 200,220 191,205" fill="url(#' + P + 'steel)" stroke="rgba(0,0,0,.5)"/>' +
      '<polygon points="200,152 204.5,202 195.5,202" fill="#eaf6ff"/></g>' +
      '<g data-role="hand-m" data-cx="200" data-cy="205"><polygon points="200,104 207,205 200,220 193,205" fill="url(#' + P + 'steel)" stroke="rgba(0,0,0,.5)"/>' +
      '<polygon points="200,118 203.6,202 196.4,202" fill="#eaf6ff"/></g>' +
      '<g data-role="hand-s" data-cx="200" data-cy="205"><line x1="200" y1="238" x2="200" y2="96" stroke="#e33b4e" stroke-width="3.4" stroke-linecap="round"/>' +
      '<circle cx="200" cy="232" r="8" fill="#e33b4e"/></g>' +
      '<circle cx="200" cy="205" r="9" fill="url(#' + P + 'steel)" stroke="rgba(0,0,0,.5)"/>' +
      '<circle cx="200" cy="205" r="3.6" fill="#c21847"/>' +
      // sapphire glare
      '<path d="M104,128 Q150,72 236,66 Q168,92 128,150 Q112,142 104,128Z" fill="rgba(255,255,255,.15)"/>' +
      '<path d="M292,300 Q268,338 218,348 Q262,330 282,292Z" fill="rgba(255,255,255,.08)"/>');
  }

  /* ================= Hourglass ================= */
  function hourglass() {
    var P = 'hourglass-';
    var defs =
      lg(P + 'wood', 0, 0, 0, 1, [[0, '#8a5a34'], [.45, '#6b4125'], [.8, '#4e2c17'], [1, '#3c2111']]) +
      lg(P + 'wood2', 0, 0, 1, 0, [[0, '#5d3a20'], [.5, '#96683e'], [1, '#4a2c16']]) +
      lg(P + 'sand', 0, 0, 0, 1, [[0, '#f2d492'], [.6, '#dfae5e'], [1, '#c68f3e']]) +
      lg(P + 'brass', 0, 0, 1, 0, [[0, '#8a5f1d'], [.5, '#f0d488'], [1, '#7c5518']]) +
      '<clipPath id="' + P + 'top"><path d="M140,100 C140,152 174,180 200,198 C226,180 260,152 260,100 Q200,88 140,100Z"/></clipPath>' +
      '<clipPath id="' + P + 'bot"><path d="M200,202 C174,220 140,248 140,300 Q200,314 260,300 C260,248 226,220 200,202Z"/></clipPath>';
    var pillar = function (x) {
      return '<rect x="' + (x - 7) + '" y="98" width="14" height="204" rx="7" fill="url(#' + P + 'wood2)"/>' +
        '<ellipse cx="' + x + '" cy="132" rx="12" ry="20" fill="url(#' + P + 'wood2)"/>' +
        '<ellipse cx="' + x + '" cy="200" rx="10" ry="15" fill="url(#' + P + 'wood2)"/>' +
        '<ellipse cx="' + x + '" cy="268" rx="12" ry="20" fill="url(#' + P + 'wood2)"/>' +
        '<rect x="' + (x - 10) + '" y="104" width="20" height="9" rx="4" fill="url(#' + P + 'brass)"/>' +
        '<rect x="' + (x - 10) + '" y="287" width="20" height="9" rx="4" fill="url(#' + P + 'brass)"/>' +
        '<line x1="' + (x - 3) + '" y1="106" x2="' + (x - 3) + '" y2="294" stroke="rgba(255,220,170,.35)" stroke-width="2.6"/>';
    };
    var cap = function (y, flip) {
      // turned-wood profile: bead, cove, bead — not a loaf
      var g = '<path d="M104,' + (y + 46) + ' L296,' + (y + 46) + ' L296,' + (y + 38) +
        ' Q310,' + (y + 34) + ' 308,' + (y + 26) + ' Q306,' + (y + 18) + ' 292,' + (y + 16) +
        ' L290,' + (y + 8) + ' Q200,' + (y - 4) + ' 110,' + (y + 8) + ' L108,' + (y + 16) +
        ' Q94,' + (y + 18) + ' 92,' + (y + 26) + ' Q90,' + (y + 34) + ' 104,' + (y + 38) + ' Z" fill="url(#' + P + 'wood)"/>' +
        '<path d="M108,' + (y + 16) + ' Q200,' + (y + 6) + ' 292,' + (y + 16) + '" fill="none" stroke="rgba(255,214,160,.45)" stroke-width="2.4"/>' +
        '<path d="M104,' + (y + 38) + ' L296,' + (y + 38) + '" stroke="rgba(30,16,6,.6)" stroke-width="2.4"/>' +
        grainV(132, y + 14, 26, 6, 27, 'rgba(46,26,12,.5)', .45) +
        [106, 294].map(function (x) {
          return '<circle cx="' + x + '" cy="' + (y + 26) + '" r="7" fill="url(#' + P + 'brass)"/>' +
            '<circle cx="' + (x - 2) + '" cy="' + (y + 23) + '" r="2.2" fill="rgba(255,255,255,.7)"/>';
        }).join('');
      return flip ? '<g transform="translate(0 ' + (2 * y + 46) + ') scale(1 -1)">' + g + '</g>' : g;
    };
    return svg('hourglass', defs,
      shadow(200, 368, 122) +
      pillar(106) + pillar(294) +
      // sand (clipped to bulbs)
      '<g clip-path="url(#' + P + 'top)"><g data-role="sand-top" data-dist="94">' +
      '<rect x="134" y="106" width="132" height="104" fill="url(#' + P + 'sand)"/>' +
      speckle(140, 108, 120, 96, 90, '#a8742c', 3.7) +
      '<path d="M134,106 Q168,114 200,128 Q232,114 266,106 L266,98 L134,98Z" fill="#e9c078"/>' +
      '<path d="M168,112 Q200,126 232,112" fill="none" stroke="rgba(150,104,40,.55)" stroke-width="3"/></g></g>' +
      '<g clip-path="url(#' + P + 'bot)"><g data-role="sand-bot" data-base="306">' +
      '<path d="M200,232 C224,270 244,292 264,306 L136,306 C156,292 176,270 200,232Z" fill="url(#' + P + 'sand)"/>' +
      speckle(150, 252, 100, 50, 70, '#a8742c', 9.1) +
      '<path d="M200,232 C210,252 220,272 232,292" fill="none" stroke="rgba(255,240,200,.55)" stroke-width="3"/>' +
      '<path d="M200,232 C190,252 180,272 168,292" fill="none" stroke="rgba(150,104,40,.45)" stroke-width="3"/></g></g>' +
      // falling stream
      '<line data-role="stream" x1="200" y1="196" x2="200" y2="296" stroke="#eec987" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="0.1 6" opacity="0"/>' +
      '<ellipse cx="200" cy="200" rx="17" ry="6" fill="url(#' + P + 'brass)" stroke="rgba(60,36,10,.55)"/>' +
      // glass
      '<path d="M140,100 C140,152 174,180 200,198 C226,180 260,152 260,100 Q200,88 140,100Z ' +
      'M200,202 C174,220 140,248 140,300 Q200,314 260,300 C260,248 226,220 200,202Z" ' +
      'fill="rgba(185,226,238,.15)" stroke="rgba(240,252,255,.8)" stroke-width="3"/>' +
      '<path d="M152,112 C152,150 176,174 192,190" fill="none" stroke="rgba(255,255,255,.65)" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M152,288 C152,252 174,228 190,212" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M246,118 C244,146 228,168 214,184" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="4" stroke-linecap="round"/>' +
      cap(52, false) + cap(302, true) +
      '<circle cx="200" cy="40" r="9" fill="url(#' + P + 'brass)"/><circle cx="197" cy="37" r="3" fill="rgba(255,255,255,.7)"/>');
  }

  /* ================= Drip — copper clepsydra ================= */
  function drip() {
    var P = 'drip-';
    var defs =
      rg(P + 'copper', .36, .3, [[0, '#f0b184'], [.45, '#c4743c'], [.8, '#8a4a24'], [1, '#65331a']]) +
      rg(P + 'copper2', .4, .26, [[0, '#e8a878'], [.5, '#b06a38'], [1, '#5e3018']]) +
      lg(P + 'water', 0, 0, 0, 1, [[0, '#5e97a8'], [.5, '#33687e'], [1, '#1d4256']]) +
      lg(P + 'wood', 0, 0, 1, 0, [[0, '#4a2e1a'], [.5, '#6e4a2c'], [1, '#3c2412']]) +
      '<clipPath id="' + P + 'vessel"><path d="M122,262 L278,262 L264,346 Q200,360 136,346Z"/></clipPath>';
    var patina = speckle(140, 70, 120, 90, 46, '#4f9a8a', 5.3) + speckle(130, 262, 140, 80, 52, '#4f9a8a', 8.9);
    var rivets = function (y, x1, x2, n) {
      var s = '';
      for (var i = 0; i < n; i++) {
        var x = x1 + (x2 - x1) * i / (n - 1);
        s += '<circle cx="' + r1(x) + '" cy="' + y + '" r="3.6" fill="#e9b98a" stroke="rgba(60,30,10,.6)"/>' +
          '<circle cx="' + r1(x - 1.2) + '" cy="' + (y - 1.2) + '" r="1.2" fill="rgba(255,255,255,.75)"/>';
      }
      return s;
    };
    return svg('drip', defs,
      shadow(200, 372, 126) +
      // stand
      '<rect x="88" y="58" width="15" height="300" rx="6" fill="url(#' + P + 'wood)"/>' +
      '<rect x="297" y="58" width="15" height="300" rx="6" fill="url(#' + P + 'wood)"/>' +
      '<rect x="80" y="46" width="240" height="17" rx="7" fill="url(#' + P + 'wood)"/>' +
      grainV(92, 66, 286, 1, 10, 'rgba(30,16,6,.6)', .55) + grainV(301, 66, 286, 1, 10, 'rgba(30,16,6,.6)', .55) +
      '<rect x="74" y="352" width="252" height="17" rx="6" fill="#5a5a60"/>' +
      '<rect x="74" y="352" width="252" height="5" rx="2" fill="rgba(255,255,255,.22)"/>' +
      speckle(80, 354, 240, 13, 40, '#2e2e34', 4.2) +
      // upper pot hanging from beam
      '<line x1="168" y1="63" x2="178" y2="92" stroke="#3a3a40" stroke-width="4"/>' +
      '<line x1="232" y1="63" x2="222" y2="92" stroke="#3a3a40" stroke-width="4"/>' +
      '<path d="M136,104 Q136,72 200,70 Q264,72 264,104 Q264,150 226,166 L174,166 Q136,150 136,104Z" fill="url(#' + P + 'copper)"/>' +
      patina.split('</circle>').slice(0, 24).join('</circle>') +
      '<path d="M152,78 Q200,48 248,78 Q200,90 152,78Z" fill="url(#' + P + 'copper2)" stroke="rgba(70,36,14,.5)"/>' +
      '<circle cx="200" cy="56" r="9" fill="url(#' + P + 'copper)" stroke="rgba(70,36,14,.55)"/>' +
      '<ellipse cx="200" cy="76" rx="52" ry="11" fill="#7c4526"/><ellipse cx="200" cy="74" rx="46" ry="9" fill="#2e5568"/>' +
      '<ellipse cx="186" cy="72" rx="18" ry="3.4" fill="rgba(200,240,255,.4)"/>' +
      '<path d="M158,72 Q200,62 242,72" fill="none" stroke="rgba(255,226,196,.5)" stroke-width="3"/>' +
      '<path d="M136,112 Q200,126 264,112" fill="none" stroke="rgba(70,36,14,.65)" stroke-width="4"/>' +
      '<path d="M142,128 Q200,142 258,128" fill="none" stroke="rgba(255,226,196,.35)" stroke-width="2.4" stroke-dasharray="7 6"/>' +
      '<path d="M150,146 Q200,158 250,146" fill="none" stroke="rgba(70,36,14,.4)" stroke-width="2.4"/>' +
      rivets(118, 150, 250, 7) +
      '<path d="M150,88 Q146,128 168,152" fill="none" stroke="rgba(255,226,196,.6)" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M138,108 Q120,114 123,130 Q126,144 142,142" fill="none" stroke="#8a4a24" stroke-width="6"/>' +
      '<path d="M262,108 Q280,114 277,130 Q274,144 258,142" fill="none" stroke="#8a4a24" stroke-width="6"/>' +
      // spout + nozzle
      '<path d="M186,164 L214,164 L207,190 L193,190Z" fill="url(#' + P + 'copper2)"/>' +
      '<rect x="191" y="188" width="18" height="9" rx="3" fill="#6e3c1e"/>' +
      // falling drop
      '<g data-role="drop" data-dist="58" opacity="0"><path d="M200,198 C207,210 209,216 200,222 C191,216 193,210 200,198Z" fill="#bfe9f7" stroke="#5fb2d4" stroke-width="1.6"/>' +
      '<circle cx="196.5" cy="213" r="2.4" fill="rgba(255,255,255,.9)"/></g>' +
      // lower vessel
      '<path d="M122,262 L278,262 L264,346 Q200,360 136,346Z" fill="url(#' + P + 'copper2)"/>' +
      '<g clip-path="url(#' + P + 'vessel)"><rect data-role="water-body" x="118" y="300" width="164" height="62" fill="url(#' + P + 'water)" opacity=".92"/></g>' +
      patina.split('</circle>').slice(24).join('</circle>') +
      '<ellipse cx="200" cy="262" rx="80" ry="13" fill="#6e3c1e"/>' +
      '<g clip-path="url(#' + P + 'vessel)">' +
      '<ellipse data-role="water-top" cx="200" cy="262" rx="72" ry="10.5" fill="url(#' + P + 'water)"/>' +
      '<ellipse data-role="ripple" cx="200" cy="264" rx="20" ry="4" fill="none" stroke="rgba(235,252,255,.85)" stroke-width="2"/>' +
      '<ellipse data-role="ripple2" cx="200" cy="264" rx="38" ry="7" fill="none" stroke="rgba(235,252,255,.5)" stroke-width="2"/></g>' +
      '<path d="M128,292 Q200,304 272,292" fill="none" stroke="rgba(70,36,14,.6)" stroke-width="4"/>' +
      '<path d="M124,276 Q106,282 110,300 Q114,316 130,312" fill="none" stroke="#8a4a24" stroke-width="6"/>' +
      '<path d="M276,276 Q294,282 290,300 Q286,316 270,312" fill="none" stroke="#8a4a24" stroke-width="6"/>' +
      rivets(298, 146, 254, 7) +
      '<path d="M140,272 Q138,316 156,340" fill="none" stroke="rgba(255,226,196,.5)" stroke-width="7" stroke-linecap="round"/>' +
      [150, 200, 250].map(function (x) { return '<path d="M' + (x - 13) + ',350 Q' + x + ',366 ' + (x + 13) + ',350Z" fill="#5e3018"/>'; }).join('') +
      // graduated float arrow + scale board
      '<line x1="278" y1="190" x2="297" y2="190" stroke="#6e4a2c" stroke-width="5"/><line x1="278" y1="288" x2="297" y2="288" stroke="#6e4a2c" stroke-width="5"/>' +
      '<rect x="284" y="168" width="17" height="140" rx="4" fill="#e8dcc0" stroke="#8a6a42" stroke-width="2"/>' +
      [0, 1, 2, 3, 4, 5, 6].map(function (i) {
        return '<line x1="284" y1="' + (184 + i * 18) + '" x2="' + (i % 2 ? 294 : 300) + '" y2="' + (184 + i * 18) + '" stroke="#6e4a2c" stroke-width="2.4"/>';
      }).join('') +
      '<g data-role="float" data-dist="52">' +
      '<line x1="246" y1="212" x2="246" y2="316" stroke="#7a4a26" stroke-width="6" stroke-linecap="round"/>' +
      '<polygon points="246,190 232,218 260,218" fill="#d98a4e" stroke="#6e3c1e" stroke-width="2.4"/>' +
      [0, 1, 2, 3].map(function (i) { return '<line x1="244" y1="' + (232 + i * 18) + '" x2="260" y2="' + (232 + i * 18) + '" stroke="#3c2412" stroke-width="2.6"/>'; }).join('') +
      '<path d="M222,318 L270,318 L260,332 L232,332Z" fill="#8a5a34" stroke="#5e3a1e" stroke-width="2"/>' +
      '<path d="M232,318 Q252,312 272,318" fill="none" stroke="rgba(255,226,196,.55)" stroke-width="2.6"/>' +
      '<polygon points="260,204 282,210 260,216" fill="#d98a4e" stroke="#6e3c1e" stroke-width="1.8"/></g>');
  }

  /* ================= Pendulum clock ================= */
  function pendulum() {
    var P = 'pendulum-';
    var defs =
      lg(P + 'wood', 0, 0, 1, 0, [[0, '#3c2111'], [.28, '#6e4426'], [.55, '#8a5a34'], [.8, '#54331b'], [1, '#2e190c']]) +
      rg(P + 'dial', .42, .36, [[0, '#fdf6e0'], [.7, '#f0e2bc'], [1, '#d9c48e']]) +
      rg(P + 'brass', .36, .3, [[0, '#ffeeb4'], [.5, '#d9a94e'], [1, '#8a5f1d']]);
    return svg('pendulum', defs,
      shadow(200, 380, 112) +
      // case with arched top
      '<path d="M110,372 L110,124 Q110,42 200,38 Q290,42 290,124 L290,372Z" fill="url(#' + P + 'wood)"/>' +
      '<path d="M110,372 L110,124 Q110,42 200,38 Q290,42 290,124 L290,372" fill="none" stroke="rgba(255,214,160,.35)" stroke-width="2.6"/>' +
      grainV(126, 90, 272, 3, 9, 'rgba(30,16,6,.5)', .45) + grainV(258, 90, 272, 3, 9, 'rgba(30,16,6,.5)', .45) +
      '<path d="M120,366 L120,126 Q120,50 200,46 Q280,50 280,126 L280,366Z" fill="none" stroke="rgba(255,214,160,.28)" stroke-width="3"/>' +
      '<path d="M128,360 L128,128 Q128,58 200,54 Q272,58 272,128 L272,360Z" fill="#20130a"/>' +
      '<path d="M128,360 L128,128 Q128,58 200,54 Q272,58 272,128 L272,360" fill="none" stroke="rgba(217,169,78,.4)" stroke-width="2"/>' +
      // finials + pilasters
      [110, 290].map(function (x) {
        return '<rect x="' + (x - 9) + '" y="118" width="18" height="238" fill="url(#' + P + 'wood)"/>' +
          '<line x1="' + (x - 3) + '" y1="124" x2="' + (x - 3) + '" y2="350" stroke="rgba(30,16,6,.55)" stroke-width="2.4"/>' +
          '<line x1="' + (x + 3) + '" y1="124" x2="' + (x + 3) + '" y2="350" stroke="rgba(255,214,160,.28)" stroke-width="2"/>' +
          '<circle cx="' + x + '" cy="102" r="13" fill="url(#' + P + 'brass)"/><circle cx="' + (x - 4) + '" cy="97" r="4" fill="rgba(255,255,255,.65)"/>';
      }).join('') +
      '<circle cx="200" cy="30" r="12" fill="url(#' + P + 'brass)"/><circle cx="196" cy="25" r="3.6" fill="rgba(255,255,255,.7)"/>' +
      // dial
      '<circle cx="200" cy="152" r="78" fill="url(#' + P + 'brass)"/>' +
      '<circle cx="200" cy="152" r="71" fill="url(#' + P + 'dial)"/>' +
      '<circle cx="200" cy="152" r="63" fill="none" stroke="rgba(110,74,44,.5)" stroke-width="1.6"/>' +
      ticks(200, 152, 69, 5, 60, '#5e4630', 1.5, 5, 10) +
      roman(200, 152, 51, 16.5, '#33241a') +
      '<circle cx="200" cy="152" r="30" fill="none" stroke="rgba(110,74,44,.35)" stroke-width="1.4"/>' +
      '<circle cx="200" cy="152" r="22" fill="none" stroke="rgba(110,74,44,.22)" stroke-width="5" stroke-dasharray="2.4 3"/>' +
      '<circle cx="200" cy="152" r="38" fill="none" stroke="rgba(110,74,44,.2)" stroke-width="1.4"/>' +
      '<g data-role="hand-h" data-cx="200" data-cy="152"><path d="M200,112 Q212,132 204,152 L196,152 Q188,132 200,112Z" fill="#241812"/></g>' +
      '<g data-role="hand-m" data-cx="200" data-cy="152"><path d="M200,94 Q208,124 203,152 L197,152 Q192,124 200,94Z" fill="#241812"/></g>' +
      '<g data-role="hand-s" data-cx="200" data-cy="152"><line x1="200" y1="172" x2="200" y2="92" stroke="#a83226" stroke-width="2.6"/><circle cx="200" cy="166" r="5.4" fill="#a83226"/></g>' +
      '<circle cx="200" cy="152" r="7" fill="url(#' + P + 'brass)" stroke="rgba(60,36,10,.6)"/>' +
      // weights on chains
      [150, 250].map(function (x, i) {
        return '<g data-role="' + (i ? 'weight-r' : 'weight-l') + '">' +
          '<line x1="' + x + '" y1="238" x2="' + x + '" y2="292" stroke="#c9a86a" stroke-width="3" stroke-dasharray="4 4"/>' +
          '<ellipse cx="' + x + '" cy="294" rx="12" ry="5" fill="#f0d488"/>' +
          '<rect x="' + (x - 12) + '" y="294" width="24" height="50" fill="url(#' + P + 'brass)"/>' +
          '<ellipse cx="' + x + '" cy="344" rx="12" ry="5" fill="#8a5f1d"/>' +
          '<line x1="' + (x - 6) + '" y1="298" x2="' + (x - 6) + '" y2="340" stroke="rgba(255,246,210,.7)" stroke-width="3.6"/>' +
          '<line x1="' + (x - 12) + '" y1="306" x2="' + (x + 12) + '" y2="306" stroke="rgba(60,36,10,.5)" stroke-width="2.2"/></g>';
      }).join('') +
      // pendulum
      '<g data-role="swing" data-cx="200" data-cy="234" data-amp="17" data-period="2">' +
      '<line x1="200" y1="234" x2="200" y2="326" stroke="#d9a94e" stroke-width="5"/>' +
      '<circle cx="200" cy="332" r="28" fill="url(#' + P + 'brass)" stroke="rgba(60,36,10,.6)" stroke-width="2"/>' +
      '<circle cx="200" cy="332" r="19" fill="none" stroke="rgba(110,74,20,.55)" stroke-width="2.4"/>' +
      '<ellipse cx="189" cy="320" rx="9" ry="6" fill="rgba(255,255,255,.55)" transform="rotate(-28 189 320)"/>' +
      '<circle cx="200" cy="332" r="12" fill="none" stroke="rgba(110,74,20,.5)" stroke-width="2" stroke-dasharray="3 3"/>' +
      '<rect x="192" y="358" width="16" height="9" rx="3" fill="#8a5f1d"/></g>' +
      // glass door + glare
      '<rect x="138" y="236" width="124" height="122" rx="12" fill="rgba(195,228,240,.09)" stroke="rgba(217,169,78,.45)" stroke-width="2.4"/>' +
      '<path d="M154,350 L204,244 L216,244 L166,350Z" fill="rgba(255,255,255,.07)"/>' +
      '<circle cx="268" cy="300" r="5.4" fill="url(#' + P + 'brass)"/>' +
      // base molding
      '<rect x="100" y="360" width="200" height="18" rx="6" fill="url(#' + P + 'wood)"/>' +
      '<rect x="100" y="360" width="200" height="5" rx="2" fill="rgba(255,214,160,.35)"/>' +
      [122, 278].map(function (x) { return '<path d="M' + (x - 13) + ',378 Q' + x + ',388 ' + (x + 13) + ',378Z" fill="#2e190c"/>'; }).join(''));
  }

  /* ================= Sundial ================= */
  function sundial() {
    var P = 'sundial-';
    var defs =
      rg(P + 'bronze', .42, .34, [[0, '#e8c884'], [.55, '#b98d4a'], [1, '#7c5a28']]) +
      lg(P + 'stone', 0, 0, 1, 0, [[0, '#8d8d94'], [.5, '#b9b9c0'], [1, '#74747c']]) +
      lg(P + 'gnomon', 0, 0, 1, 1, [[0, '#d9a94e'], [1, '#6e4c14']]);
    var labels = ['V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'I', 'II', 'III', 'IV', 'V'];
    var lines = '', nums = '';
    for (var i = 0; i < 13; i++) {
      var a = (-78 + i * 13) * Math.PI / 180;
      var x2 = 200 + 148 * Math.sin(a), y2 = 198 + 86 * Math.cos(a);
      lines += '<line x1="200" y1="198" x2="' + r1(x2) + '" y2="' + r1(y2) + '" stroke="rgba(70,48,16,.65)" stroke-width="' + (i % 3 === 0 ? 3 : 1.8) + '"/>';
      var nx = 200 + 124 * Math.sin(a), ny = 198 + 70 * Math.cos(a);
      nums += '<text x="' + r1(nx) + '" y="' + r1(ny + 6) + '" text-anchor="middle" font-family="Georgia,serif" font-size="17" font-weight="700" fill="#4a3410">' + labels[i] + '</text>';
    }
    var rays = '';
    for (var j = 0; j < 12; j++) {
      var p1 = pt(62, 56, 31, j * 30), p2 = pt(62, 56, j % 2 ? 40 : 47, j * 30);
      rays += '<line x1="' + p1[0] + '" y1="' + p1[1] + '" x2="' + p2[0] + '" y2="' + p2[1] + '" stroke="#ffcf5e" stroke-width="3" stroke-linecap="round" opacity=".55"/>';
    }
    return svg('sundial', defs,
      shadow(200, 378, 118) +
      '<g data-role="sun"><circle cx="62" cy="56" r="52" fill="rgba(255,205,90,.18)"/><circle cx="62" cy="56" r="38" fill="rgba(255,205,90,.22)"/>' + rays + '<circle cx="62" cy="56" r="26" fill="#ffd76a"/><circle cx="54" cy="48" r="9" fill="rgba(255,255,255,.55)"/></g>' +
      // pedestal
      '<path d="M158,268 L242,268 L232,352 L168,352Z" fill="url(#' + P + 'stone)"/>' +
      '<path d="M158,268 L242,268 L240,282 L160,282Z" fill="rgba(255,255,255,.28)"/>' +
      speckle(172, 274, 56, 72, 60, '#55555e', 2.9) +
      '<path d="M186,272 L182,348 M214,272 L218,348" stroke="rgba(70,70,78,.5)" stroke-width="3"/>' +
      '<ellipse cx="182" cy="338" rx="12" ry="6" fill="rgba(96,140,84,.5)"/>' +
      '<ellipse cx="222" cy="322" rx="10" ry="5" fill="rgba(96,140,84,.42)"/>' +
      '<rect x="138" y="348" width="124" height="20" rx="5" fill="url(#' + P + 'stone)"/>' +
      '<rect x="124" y="246" width="152" height="24" rx="6" fill="url(#' + P + 'stone)"/>' +
      '<rect x="124" y="246" width="152" height="6" rx="3" fill="rgba(255,255,255,.35)"/>' +
      speckle(130, 250, 140, 16, 36, '#55555e', 6.1) +
      // bronze plate
      '<ellipse cx="200" cy="204" rx="160" ry="97" fill="#5e4416"/>' +
      '<ellipse cx="200" cy="198" rx="160" ry="97" fill="url(#' + P + 'bronze)"/>' +
      '<ellipse cx="200" cy="198" rx="146" ry="86" fill="none" stroke="rgba(70,48,16,.7)" stroke-width="2.6"/>' +
      '<path d="M52,182 Q90,122 200,104" fill="none" stroke="rgba(255,244,200,.55)" stroke-width="4" stroke-linecap="round"/>' +
      '<ellipse cx="200" cy="198" rx="104" ry="60" fill="none" stroke="rgba(70,48,16,.45)" stroke-width="1.8"/>' +
      speckle(70, 130, 260, 130, 80, '#6e4c14', 7.7) +
      lines + nums +
      // moving shadow (rotates across the plate with progress)
      '<g data-role="shadow" data-cx="200" data-cy="198">' +
      '<polygon points="200,198 184,292 220,292" fill="rgba(38,26,6,.42)"/>' +
      '<polygon points="200,198 192,292 210,292" fill="rgba(38,26,6,.38)"/></g>' +
      // compass rose
      '<polygon points="200,176 206,192 222,198 206,204 200,220 194,204 178,198 194,192" fill="#6e4c14" opacity=".8"/>' +
      // gnomon: triangular blade with scroll cutout
      '<path d="M196,200 L196,104 Q232,150 252,200Z" fill="url(#' + P + 'gnomon)" stroke="rgba(60,40,8,.7)" stroke-width="2.4"/>' +
      '<circle cx="214" cy="168" r="13" fill="rgba(60,40,8,.55)"/>' +
      '<circle cx="214" cy="168" r="9" fill="#a87f3c"/>' +
      '<path d="M196,104 Q232,150 252,200" fill="none" stroke="rgba(255,240,190,.8)" stroke-width="3.4"/>' +
      '<rect x="188" y="196" width="72" height="10" rx="4" fill="#7c5a28"/>' +
      [198, 224, 248].map(function (x) { return screw(x, 201, 4, '#d9b96a'); }).join('') +
      [70, 330].map(function (x) { return screw(x, 198, 4.4, '#a87f3c'); }).join('') +
      '<path d="M118,366 Q114,348 106,340 M126,366 Q126,346 120,336 M134,366 Q138,348 146,340" fill="none" stroke="#5d8a4c" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M272,366 Q276,348 284,340 M282,366 Q282,346 288,336" fill="none" stroke="#5d8a4c" stroke-width="3.4" stroke-linecap="round"/>');
  }

  /* ================= Candle ================= */
  function candle() {
    var P = 'candle-';
    var defs =
      lg(P + 'wax', 0, 0, 1, 0, [[0, '#c9b18c'], [.28, '#f4e6c8'], [.55, '#fff8e6'], [.82, '#e6d2ac'], [1, '#b39468']]) +
      rg(P + 'brass', .38, .3, [[0, '#ffeeb4'], [.55, '#c9973f'], [1, '#7c5518']]) +
      // r=0.5 so alpha reaches zero exactly at the circle edge (no hard disc)
      '<radialGradient id="' + P + 'glow" cx=".5" cy=".5" r=".5">' +
      [[0, 'rgba(255,196,100,.44)'], [.34, 'rgba(255,158,56,.18)'], [.58, 'rgba(255,142,44,.07)'], [.8, 'rgba(255,138,40,.018)'], [1, 'rgba(255,138,40,0)']]
        .map(function (q) { return '<stop offset="' + q[0] + '" stop-color="' + q[1] + '"/>'; }).join('') + '</radialGradient>' +
      lg(P + 'flame', 0, 1, 0, 0, [[0, '#ff7a1a'], [.55, '#ffb340'], [1, '#ffe9a8']]);
    return svg('candle', defs,
      shadow(200, 368, 116) +
      
      // holder: dish, stem, cup, ring handle
      '<ellipse cx="200" cy="350" rx="102" ry="19" fill="url(#' + P + 'brass)"/>' +
      '<ellipse cx="200" cy="344" rx="88" ry="14" fill="#8a5f1d"/>' +
      '<ellipse cx="176" cy="342" rx="30" ry="5" fill="rgba(255,240,200,.5)"/>' +
      '<path d="M282,338 Q326,330 322,306 Q319,286 292,290" fill="none" stroke="url(#' + P + 'brass)" stroke-width="9"/>' +
      '<path d="M182,346 L218,346 L210,322 L190,322Z" fill="url(#' + P + 'brass)"/>' +
      // wax pool on dish
      '<ellipse cx="170" cy="345" rx="20" ry="4.4" fill="#e6d3a4" opacity=".85"/><ellipse cx="236" cy="347" rx="15" ry="3.8" fill="#dcc294" opacity=".8"/>' +
      // candle body (burns down: scaleY from the base)
      '<g data-role="candle-body" data-base="338">' +
      '<rect x="161" y="140" width="78" height="198" rx="12" fill="url(#' + P + 'wax)"/>' +
      '<path d="M163,166 Q156,194 161,218 Q165,230 170,220 Q173,194 169,164Z" fill="#f7ecd2" opacity=".92"/>' +
      '<path d="M237,158 Q245,192 240,226 Q236,240 231,228 Q228,192 232,156Z" fill="#efe0bc" opacity=".92"/>' +
      '<path d="M196,150 Q190,186 196,214 Q202,226 206,210 Q208,180 204,150Z" fill="#fffaf0" opacity=".85"/>' +
      '<path d="M178,146 Q172,196 178,238 Q182,254 188,240 Q192,196 188,148Z" fill="#fbf1da" opacity=".95"/>' +
      '<path d="M220,148 Q226,188 221,222 Q217,234 212,222 Q209,188 212,150Z" fill="#f3e4c2" opacity=".95"/>' +
      '<ellipse cx="200" cy="141" rx="39" ry="11" fill="#fff6de"/>' +
      '<ellipse cx="200" cy="141" rx="25" ry="7" fill="#ffe9b8"/>' +
      speckle(166, 160, 68, 168, 26, '#b39468', 3.3) +
      '</g>' +
      '<path d="M158,338 L242,338 L234,312 L166,312Z" fill="url(#' + P + 'brass)" stroke="rgba(60,36,10,.5)"/>' +
      '<path d="M166,318 Q200,326 234,318" fill="none" stroke="rgba(255,240,200,.55)" stroke-width="3"/>' +
      // flame group rides the candle top
      '<g data-role="flame-g" data-dist="198">' +
      '<circle cx="200" cy="104" r="146" fill="url(#' + P + 'glow)"/>' +
      '<line x1="200" y1="144" x2="200" y2="128" stroke="#2a1a0c" stroke-width="4" stroke-linecap="round"/>' +
      '<g class="flame"><path d="M200,52 C224,88 228,116 200,134 C172,116 176,88 200,52Z" fill="url(#' + P + 'flame)"/>' +
      '<path d="M200,80 C214,102 216,120 200,132 C184,120 186,102 200,80Z" fill="#ffd76a"/>' +
      '<path d="M200,104 C208,116 208,126 200,132 C192,126 192,116 200,104Z" fill="#fff6d8"/>' +
      '<ellipse cx="200" cy="132" rx="9" ry="5" fill="rgba(90,140,255,.65)"/></g></g>');
  }

  /* ================= Incense ================= */
  function incense() {
    var P = 'incense-';
    var defs =
      lg(P + 'ceramic', 0, 0, 0, 1, [[0, '#9db8a4'], [.55, '#6e8f78'], [1, '#47614f']]) +
      rg(P + 'ember', .5, .5, [[0, 'rgba(255,220,150,.95)'], [.4, 'rgba(255,120,40,.75)'], [1, 'rgba(255,90,20,0)']]);
    return svg('incense', defs,
      shadow(200, 372, 118) +
      
      // burner bowl with crackle glaze
      '<path d="M116,296 Q122,348 168,360 L232,360 Q278,348 284,296 Q200,318 116,296Z" fill="url(#' + P + 'ceramic)"/>' +
      '<path d="M132,322 Q170,340 210,338 M150,306 Q190,326 240,318 M196,344 Q230,340 256,324" fill="none" stroke="rgba(30,50,38,.45)" stroke-width="1.8"/>' +
      '<path d="M126,308 Q140,336 172,350" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="6" stroke-linecap="round"/>' +
      '<ellipse cx="200" cy="298" rx="90" ry="17" fill="#3d5444"/>' +
      '<ellipse cx="200" cy="296" rx="82" ry="14.5" fill="#d8c49a"/>' +
      speckle(128, 286, 144, 20, 70, '#a68d5e', 8.4) +
      '<ellipse cx="168" cy="300" rx="17" ry="4" fill="#cfc8bd"/><ellipse cx="228" cy="303" rx="13" ry="3.4" fill="#c4bcb0"/>' +
      '<path d="M150,302 Q168,290 186,302Z" fill="#d8d2c6"/><path d="M206,304 Q222,294 238,304Z" fill="#cfc8bd"/>' +
      [146, 254].map(function (x) { return '<path d="M' + (x - 14) + ',348 Q' + x + ',364 ' + (x + 14) + ',348Z" fill="#3d5444"/>'; }).join('') +
      '<path d="M118,302 Q200,326 282,302" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="3"/>' +
      '<path d="M138,334 Q200,352 262,334" fill="none" stroke="rgba(24,40,30,.5)" stroke-width="3"/>' +
      '<path d="M126,318 Q200,342 274,318" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="2.6" stroke-dasharray="8 7"/>' +
      // stick: ash segment (tip->ember) + unburnt (ember->base), ember travels
      '<line data-role="ash-line" x1="304" y1="102" x2="252" y2="178" stroke="#b9b0a2" stroke-width="6.4" stroke-linecap="round"/>' +
      '<line x1="292" y1="119" x2="286" y2="127" stroke="rgba(90,82,70,.55)" stroke-width="2"/>' +
      '<line x1="278" y1="140" x2="272" y2="148" stroke="rgba(90,82,70,.55)" stroke-width="2"/>' +
      '<line x1="264" y1="160" x2="258" y2="168" stroke="rgba(90,82,70,.55)" stroke-width="2"/>' +
      '<line data-role="stick-line" x1="252" y1="178" x2="166" y2="302" stroke="#6b3f2a" stroke-width="7.4" stroke-linecap="round"/>' +
      '<line data-role="stick-hi" x1="252" y1="176" x2="168" y2="298" stroke="rgba(255,220,180,.4)" stroke-width="2" stroke-linecap="round"/>' +
      // smoke curls from the ember
      '<g data-role="smoke"><path class="smoke" d="M0,0 C-16,-34 14,-52 2,-86 C-8,-114 12,-128 4,-158" fill="none" stroke="rgba(240,244,248,.3)" stroke-width="4" stroke-linecap="round"/>' +
      '<path class="smoke s2" d="M6,-6 C22,-36 -6,-58 8,-92 C18,-116 2,-134 12,-162" fill="none" stroke="rgba(240,244,248,.17)" stroke-width="3" stroke-linecap="round"/></g>' +
      '<circle data-role="ember-glow" cx="252" cy="178" r="9" fill="url(#' + P + 'ember)"/>' +
      '<circle data-role="ember" cx="252" cy="178" r="3.8" fill="#ff8a2a" stroke="#c24e08" stroke-width="1.6"/>' +
      '<circle data-role="ember-core" cx="250.8" cy="176.8" r="1.9" fill="#ffe9b8"/>');
  }

  /* ================= Metronome ================= */
  function metronome() {
    var P = 'metronome-';
    var defs =
      lg(P + 'wood', 0, 0, 1, 0, [[0, '#4a2c16'], [.4, '#7c4f2a'], [.75, '#96683e'], [1, '#54331b']]) +
      lg(P + 'side', 0, 0, 1, 0, [[0, '#3c2111'], [1, '#241408']]) +
      lg(P + 'brass', 0, 0, 1, 0, [[0, '#8a5f1d'], [.5, '#f0d488'], [1, '#7c5518']]);
    var scale = '';
    var nums = ['40', '60', '80', '100', '120', '160'];
    for (var i = 0; i < 6; i++) {
      var y = 118 + i * 36;
      scale += '<line x1="188" y1="' + y + '" x2="212" y2="' + y + '" stroke="#5e420f" stroke-width="2.6"/>' +
        '<text x="200" y="' + (y - 6) + '" text-anchor="middle" font-family="Georgia,serif" font-size="13" font-weight="700" fill="#4a3410">' + nums[i] + '</text>';
      scale += '<line x1="193" y1="' + (y + 18) + '" x2="207" y2="' + (y + 18) + '" stroke="#5e420f" stroke-width="1.8"/>';
    }
    return svg('metronome', defs,
      shadow(206, 372, 116) +
      // side face (3D thickness)
      '<path d="M234,54 L266,74 L326,356 L298,356Z" fill="url(#' + P + 'side)"/>' +
      '<path d="M166,54 L234,54 L266,74 L198,74Z" fill="#8a5a34"/>' +
      // pyramid case
      '<path d="M166,54 L234,54 L298,356 L102,356Z" fill="url(#' + P + 'wood)"/>' +
      grainV(140, 90, 250, 3, 16, 'rgba(36,20,8,.5)', .4) + grainV(238, 90, 250, 3, 16, 'rgba(36,20,8,.45)', .38) +
      '<path d="M166,54 L234,54 L298,356 L102,356Z" fill="none" stroke="rgba(255,214,160,.3)" stroke-width="2.4"/>' +
      // inset front panel + brass scale plate
      '<path d="M172,80 L228,80 L272,334 L128,334Z" fill="none" stroke="rgba(255,214,160,.32)" stroke-width="3"/>' +
      '<path d="M176,84 L224,84 L268,330 L132,330Z" fill="rgba(30,17,8,.42)"/>' +
      '<rect x="182" y="336" width="36" height="11" rx="3" fill="url(#' + P + 'brass)" stroke="rgba(60,36,10,.55)"/>' +
      '<path d="M176,84 L224,84 L268,330 L132,330Z" fill="none" stroke="rgba(255,214,160,.28)" stroke-width="2"/>' +
      '<rect x="184" y="96" width="32" height="224" rx="5" fill="url(#' + P + 'brass)" stroke="rgba(60,36,10,.6)"/>' + scale +
      // swinging rod + sliding weight (weight climbs as time runs out)
      '<g data-role="swing" data-cx="200" data-cy="324" data-amp="19" data-period="1.2">' +
      '<polygon points="196.6,336 203.4,336 201.6,86 198.4,86" fill="#e8c884"/>' +
      '<circle cx="200" cy="84" r="4.6" fill="#c9973f"/>' +
      '<rect data-role="rod-weight" x="180" y="150" width="40" height="25" rx="5" fill="url(#' + P + 'brass)" stroke="rgba(60,36,10,.65)" stroke-width="2"/>' +
      '<rect x="194" y="155" width="12" height="15" rx="2.4" fill="rgba(60,36,10,.55)"/>' +
      '<line x1="184" y1="156" x2="216" y2="156" stroke="rgba(255,246,210,.7)" stroke-width="3"/></g>' +
      '<circle cx="200" cy="324" r="11" fill="url(#' + P + 'brass)" stroke="rgba(60,36,10,.65)" stroke-width="2"/>' +
      '<circle cx="200" cy="324" r="4" fill="#5e420f"/>' +
      // winding key + latch + feet
      '<rect x="282" y="292" width="40" height="9" rx="4" fill="#8a5f1d"/>' +
      '<ellipse cx="336" cy="296" rx="13" ry="19" fill="none" stroke="url(#' + P + 'brass)" stroke-width="7"/>' +
      '<rect x="190" y="66" width="20" height="12" rx="3" fill="url(#' + P + 'brass)"/>' +
      screw(200, 104, 4, '#f0d488') + screw(200, 312, 4, '#f0d488') +
      '<rect x="162" y="46" width="76" height="11" rx="4" fill="url(#' + P + 'wood)" stroke="rgba(255,214,160,.3)"/>' +
      '<rect x="96" y="350" width="214" height="17" rx="6" fill="url(#' + P + 'wood)"/>' +
      '<rect x="96" y="350" width="214" height="5" rx="2" fill="rgba(255,214,160,.35)"/>' +
      [122, 284].map(function (x) { return '<circle cx="' + x + '" cy="370" r="8" fill="#2e190c"/>'; }).join(''));
  }

  /* ================= Orrery ================= */
  function orrery() {
    var P = 'orrery-';
    var defs =
      rg(P + 'sun', .36, .3, [[0, '#fff3c4'], [.5, '#ffc94e'], [1, '#e07f1a']]) +
      rg(P + 'earth', .34, .3, [[0, '#bfe4ff'], [.5, '#4a90d9'], [1, '#1d4e7a']]) +
      rg(P + 'mars', .34, .3, [[0, '#ffb08a'], [.55, '#d95f38'], [1, '#8a3418']]) +
      rg(P + 'saturn', .34, .3, [[0, '#f7e3b0'], [.6, '#d9b96a'], [1, '#9a7a34']]) +
      lg(P + 'brass', 0, 0, 1, 0, [[0, '#8a5f1d'], [.5, '#f0d488'], [1, '#7c5518']]) +
      lg(P + 'wood', 0, 0, 0, 1, [[0, '#6e4426'], [1, '#3c2111']]);
    var arm = function (len, turns, dir, planet) {
      return '<g data-role="arm" data-cx="200" data-cy="190" data-turns="' + turns + '" data-dir="' + dir + '">' +
        '<line x1="' + (200 - len * 0.24) + '" y1="190" x2="' + (200 + len) + '" y2="190" stroke="#c9a86a" stroke-width="3.4"/>' +
        '<circle cx="' + (200 - len * 0.24) + '" cy="190" r="6" fill="#b98d4a" stroke="rgba(60,36,10,.55)"/>' +
        '<circle cx="' + (200 + len) + '" cy="190" r="4.6" fill="#e8c884"/>' + planet(200 + len, 190) + '</g>';
    };
    return svg('orrery', defs,
      shadow(200, 372, 126) +
      speckle(30, 30, 340, 300, 60, '#ffffff', 11.3) +
      // orbit rings + zodiac ticks
      [70, 106, 142].map(function (r) {
        return '<circle cx="200" cy="190" r="' + r + '" fill="none" stroke="rgba(217,185,106,.5)" stroke-width="2.2"/>';
      }).join('') +
      ticks(200, 190, 152, 7, 72, 'rgba(217,185,106,.65)', 1.6, 6, 13) +
      '<circle cx="200" cy="190" r="152" fill="none" stroke="rgba(217,185,106,.35)" stroke-width="1.6"/>' +
      // arms with planets (rotate with elapsed fraction)
      arm(142, 1, 1, function (x, y) {
        return '<ellipse cx="' + x + '" cy="' + y + '" rx="27" ry="8" fill="none" stroke="#d9b96a" stroke-width="4" transform="rotate(-16 ' + x + ' ' + y + ')"/>' +
          '<circle cx="' + x + '" cy="' + y + '" r="18" fill="url(#' + P + 'saturn)"/>' +
          '<path d="M' + (x - 15) + ',' + (y - 4) + ' Q' + x + ',' + (y + 2) + ' ' + (x + 15) + ',' + (y - 4) + '" fill="none" stroke="rgba(122,90,40,.6)" stroke-width="3"/>';
      }) +
      arm(106, 2, -1, function (x, y) {
        return '<circle cx="' + x + '" cy="' + y + '" r="17" fill="url(#' + P + 'earth)"/>' +
          '<path d="M' + (x - 9) + ',' + (y - 7) + ' Q' + (x - 2) + ',' + (y - 12) + ' ' + (x + 3) + ',' + (y - 5) +
          ' Q' + (x - 3) + ',' + (y + 1) + ' ' + (x - 9) + ',' + (y - 1) + 'Z" fill="#5da85e"/>' +
          '<path d="M' + (x + 4) + ',' + (y + 5) + ' Q' + (x + 11) + ',' + (y + 3) + ' ' + (x + 9) + ',' + (y + 10) +
          ' Q' + (x + 3) + ',' + (y + 11) + ' ' + (x + 4) + ',' + (y + 5) + 'Z" fill="#5da85e"/>' +
          '<circle cx="' + (x + 24) + '" cy="' + (y - 18) + '" r="5.4" fill="#e8e4da"/>' +
          '<circle cx="' + (x + 22.4) + '" cy="' + (y - 19.6) + '" r="1.4" fill="#b8b2a4"/>';
      }) +
      arm(70, 3.5, 1, function (x, y) {
        return '<circle cx="' + x + '" cy="' + y + '" r="13" fill="url(#' + P + 'mars)"/>' +
          '<circle cx="' + (x - 3) + '" cy="' + (y + 2) + '" r="3" fill="rgba(122,50,24,.55)"/>';
      }) +
      // sun + column
      '<circle cx="200" cy="190" r="58" fill="rgba(255,180,70,.13)"/>' +
      '<circle cx="200" cy="190" r="44" fill="rgba(255,190,80,.18)"/>' +
      '<circle cx="200" cy="190" r="34" fill="url(#' + P + 'sun)"/>' +
      '<path d="M172,178 Q200,192 228,176 M174,202 Q200,214 226,200" fill="none" stroke="rgba(190,100,20,.5)" stroke-width="3"/>' +
      '<ellipse cx="188" cy="176" rx="11" ry="7" fill="rgba(255,255,255,.6)" transform="rotate(-24 188 176)"/>' +
      '<rect x="195" y="224" width="10" height="96" fill="url(#' + P + 'brass)"/>' +
      // gear stack + crank
      gear(164, 308, 25, 22, '#d9b96a', '#7c5a28', 'gear', 22, 1) +
      gear(214, 318, 18, 18, '#c9a86a', '#7c5a28', 'gear', 34, -1) +
      gear(192, 330, 13, 16, '#e8c884', '#7c5a28', 'gear', 46, 1) +
      '<g data-role="crank" data-cx="316" data-cy="332"><line x1="316" y1="332" x2="316" y2="304" stroke="#c9a86a" stroke-width="6" stroke-linecap="round"/>' +
      '<rect x="306" y="288" width="20" height="20" rx="7" fill="#6e4426"/></g>' +
      '<circle cx="316" cy="332" r="8" fill="url(#' + P + 'brass)"/>' +
      // wooden base
      '<path d="M96,340 L304,340 L314,352 Q318,360 306,364 L94,364 Q82,360 86,352Z" fill="url(#' + P + 'wood)"/>' +
      '<path d="M92,356 Q200,368 308,356" fill="none" stroke="rgba(255,214,160,.35)" stroke-width="2.6"/>' +
      '<ellipse cx="200" cy="344" rx="108" ry="13" fill="#7c4f2a"/>' +
      '<ellipse cx="200" cy="342" rx="108" ry="13" fill="none" stroke="rgba(255,214,160,.35)" stroke-width="2"/>' +
      '<ellipse cx="200" cy="360" rx="34" ry="8" fill="url(#' + P + 'brass)"/>' +
      '<rect x="176" y="352" width="48" height="13" rx="4" fill="url(#' + P + 'brass)" stroke="rgba(60,36,10,.55)"/>' +
      '<line x1="184" y1="358.5" x2="216" y2="358.5" stroke="rgba(60,36,10,.6)" stroke-width="2.2"/>');
  }

  /* ================= Pocket watch ================= */
  function pocket() {
    var P = 'pocket-';
    var defs =
      lg(P + 'gold', 0, 0, 1, 1, [[0, '#ffe9a8'], [.38, '#d9a94e'], [.62, '#f4d98a'], [1, '#8a5f1d']]) +
      rg(P + 'dial', .42, .36, [[0, '#fffaf0'], [.72, '#f4e8cc'], [1, '#e0cda0']]);
    var guilloche = '';
    for (var i = 0; i < 12; i++) guilloche += '<circle cx="200" cy="228" r="' + (20 + i * 8.6) + '" fill="none" stroke="rgba(150,118,64,.12)" stroke-width="3"/>';
    var chain = '<path d="M196,40 Q120,6 66,52 Q30,84 44,138" fill="none" stroke="#c9973f" stroke-width="6.4" stroke-linecap="round" stroke-dasharray="0.1 10.5"/>' +
      '<path d="M204,40 Q280,6 334,52 Q370,84 356,138" fill="none" stroke="#c9973f" stroke-width="6.4" stroke-linecap="round" stroke-dasharray="0.1 10.5"/>' +
      '<circle cx="46" cy="140" r="5" fill="#c9973f"/>' +
      '<circle cx="354" cy="140" r="5" fill="#c9973f"/>';
    return svg('pocket', defs,
      shadow(200, 382, 118) + chain +
      // bow + crown
      '<circle cx="200" cy="52" r="25" fill="none" stroke="url(#' + P + 'gold)" stroke-width="9"/>' +
      '<rect x="180" y="72" width="40" height="26" rx="8" fill="url(#' + P + 'gold)" stroke="rgba(90,60,14,.6)"/>' +
      [188, 196, 204, 212].map(function (x) { return '<line x1="' + x + '" y1="75" x2="' + x + '" y2="95" stroke="rgba(90,60,14,.55)" stroke-width="2.6"/>'; }).join('') +
      '<rect x="190" y="96" width="20" height="16" fill="#b98d4a"/>' +
      // case
      '<circle cx="200" cy="228" r="144" fill="url(#' + P + 'gold)"/>' +
      '<circle cx="200" cy="228" r="144" fill="none" stroke="rgba(90,60,14,.65)" stroke-width="2.4"/>' +
      ticks(200, 228, 144, 7, 72, 'rgba(90,60,14,.5)', 2.2, 6, 7) +
      '<circle cx="200" cy="228" r="130" fill="none" stroke="rgba(255,248,220,.65)" stroke-width="2.4"/>' +
      '<circle cx="200" cy="228" r="124" fill="url(#' + P + 'dial)"/>' + guilloche +
      ticks(200, 228, 122, 6, 60, '#6e5636', 1.7, 5, 12) +
      roman(200, 228, 100, 27, '#2e2114') +
      '<circle cx="200" cy="228" r="80" fill="none" stroke="rgba(150,118,64,.4)" stroke-width="1.8"/>' +
      // ornate hands
      '<g data-role="hand-h" data-cx="200" data-cy="228"><path d="M200,166 Q214,194 205,228 L195,228 Q186,194 200,166Z" fill="#2e2114"/>' +
      '<circle cx="200" cy="194" r="6" fill="#f4e8cc"/><circle cx="200" cy="194" r="6" fill="none" stroke="#2e2114" stroke-width="2"/></g>' +
      '<g data-role="hand-m" data-cx="200" data-cy="228"><path d="M200,130 Q211,180 204.6,228 L195.4,228 Q189,180 200,130Z" fill="#2e2114"/>' +
      '<circle cx="200" cy="170" r="5" fill="#f4e8cc"/><circle cx="200" cy="170" r="5" fill="none" stroke="#2e2114" stroke-width="2"/></g>' +
      // subsidiary seconds
      '<circle cx="200" cy="308" r="32" fill="#fbf3dc" stroke="#b98d4a" stroke-width="2.6"/>' +
      ticks(200, 308, 29, 4, 12, '#6e5636', 1.6, 3, 7) +
      '<g data-role="hand-s" data-cx="200" data-cy="308"><line x1="200" y1="321" x2="200" y2="285" stroke="#a83226" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="200" cy="317" r="4.6" fill="#a83226"/></g>' +
      '<circle cx="200" cy="308" r="4.4" fill="#8a5f1d"/>' +
      '<circle cx="200" cy="228" r="8.6" fill="url(#' + P + 'gold)" stroke="rgba(90,60,14,.65)"/>' +
      // glass glare + hinge
      '<path d="M112,150 Q156,98 238,92 Q172,118 132,168 Q118,162 112,150Z" fill="rgba(255,255,255,.20)"/>' +
      '<rect x="182" y="366" width="36" height="12" rx="5" fill="url(#' + P + 'gold)" stroke="rgba(90,60,14,.6)"/>');
  }

  /* ================= Tower clock ================= */
  function tower() {
    var P = 'tower-';
    var defs =
      lg(P + 'stone', 0, 0, 1, 0, [[0, '#6a6a72'], [.45, '#9a9aa2'], [1, '#585860']]) +
      lg(P + 'roof', 0, 0, 1, 0, [[0, '#2e3d55'], [.5, '#4a6284'], [1, '#22304a']]) +
      rg(P + 'dial', .42, .36, [[0, '#fdf6e0'], [.75, '#ecd9a8'], [1, '#cdb27c']]) +
      rg(P + 'brass', .36, .3, [[0, '#ffeeb4'], [.55, '#c9973f'], [1, '#7c5518']]);
    var blocks = '';
    for (var r = 0; r < 7; r++) {
      var y = 150 + r * 32;
      blocks += '<line x1="134" y1="' + y + '" x2="266" y2="' + y + '" stroke="rgba(40,40,48,.45)" stroke-width="2.4"/>';
      for (var c = 0; c < 3; c++) {
        var x = 168 + c * 34 + (r % 2 ? 17 : 0);
        if (x < 262) blocks += '<line x1="' + x + '" y1="' + y + '" x2="' + x + '" y2="' + (y + 32) + '" stroke="rgba(40,40,48,.38)" stroke-width="2.2"/>';
      }
    }
    var ivy = '';
    [[130, 338], [124, 318], [133, 298], [126, 278], [134, 258], [128, 240], [266, 350], [272, 330], [264, 312]].forEach(function (q, i) {
      var lr = 9 + (i % 3) * 2.2, rot = (i * 47) % 70 - 35;
      ivy += '<g transform="rotate(' + rot + ' ' + q[0] + ' ' + q[1] + ')">' +
        '<path d="M' + q[0] + ',' + (q[1] - lr) + ' Q' + (q[0] + lr) + ',' + (q[1] - lr * 0.2) + ' ' + q[0] + ',' + (q[1] + lr) +
        ' Q' + (q[0] - lr) + ',' + (q[1] - lr * 0.2) + ' ' + q[0] + ',' + (q[1] - lr) + 'Z" fill="rgba(46,90,50,.94)"/>' +
        '<line x1="' + q[0] + '" y1="' + (q[1] - lr + 2) + '" x2="' + q[0] + '" y2="' + (q[1] + lr - 2) + '" stroke="rgba(140,190,120,.7)" stroke-width="1.8"/></g>';
    });
    return svg('tower', defs,
      shadow(200, 384, 122) +
      speckle(24, 24, 352, 220, 70, '#ffffff', 13.7) +
      '<path d="M330,44 a30,30 0 1,0 22,52 a24,24 0 1,1 -22,-52Z" fill="#f4ecd2"/>' +
      // spire
      '<line x1="200" y1="14" x2="200" y2="44" stroke="#d9b96a" stroke-width="4"/>' +
      '<circle cx="200" cy="20" r="7" fill="url(#' + P + 'brass)"/>' +
      '<path d="M200,36 L286,128 L114,128Z" fill="url(#' + P + 'roof)"/>' +
      '<path d="M200,36 L286,128 L200,128Z" fill="rgba(0,0,0,.22)"/>' +
      [58, 76, 94, 112].map(function (y) {
        var w = (y - 36) * 0.94, arcs = '';
        for (var ax = 200 - w + 10; ax < 200 + w - 4; ax += 19)
          arcs += '<path d="M' + r1(ax - 9) + ',' + y + ' Q' + r1(ax) + ',' + (y + 8) + ' ' + r1(ax + 9) + ',' + y + '" fill="none" stroke="rgba(16,24,40,.5)" stroke-width="2.6"/>';
        return arcs;
      }).join('') +
      '<rect x="106" y="124" width="188" height="15" rx="4" fill="#4a4a52"/>' +
      // tower body
      '<rect x="132" y="139" width="136" height="233" fill="url(#' + P + 'stone)"/>' + blocks +
      speckle(138, 146, 124, 220, 90, '#3c3c44', 5.9) +
      [0, 1, 2, 3, 4, 5].map(function (i) {
        return '<rect x="126" y="' + (146 + i * 38) + '" width="17" height="22" fill="rgba(255,255,255,.16)"/>' +
          '<rect x="257" y="' + (164 + i * 38) + '" width="17" height="22" fill="rgba(255,255,255,.13)"/>';
      }).join('') +
      // clock
      '<circle cx="200" cy="196" r="64" fill="url(#' + P + 'brass)"/>' +
      '<circle cx="200" cy="196" r="57" fill="url(#' + P + 'dial)"/>' +
      ticks(200, 196, 55, 4.4, 60, '#6e5636', 1.4, 5, 9) +
      roman(200, 196, 41, 16.5, '#33241a') +
      '<g data-role="hand-h" data-cx="200" data-cy="196"><path d="M200,164 Q210,182 204,196 L196,196 Q190,182 200,164Z" fill="#241812"/></g>' +
      '<g data-role="hand-m" data-cx="200" data-cy="196"><path d="M200,150 Q207,176 203,196 L197,196 Q193,176 200,150Z" fill="#241812"/></g>' +
      '<g data-role="hand-s" data-cx="200" data-cy="196"><line x1="200" y1="212" x2="200" y2="148" stroke="#a83226" stroke-width="2.6"/><circle cx="200" cy="207" r="4.6" fill="#a83226"/></g>' +
      '<circle cx="200" cy="196" r="6.4" fill="url(#' + P + 'brass)"/>' +
      [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) {
        var q = pt(200, 196, 60.5, i * 45 + 22.5);
        return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="2.8" fill="#8a5f1d"/>';
      }).join('') +
      // belfry window + swinging bell
      '<rect x="146" y="282" width="11" height="26" rx="5.5" fill="#ffca7a" opacity=".9"/>' +
      '<rect x="243" y="282" width="11" height="26" rx="5.5" fill="#ffca7a" opacity=".75"/>' +
      '<path d="M172,344 L172,292 Q172,268 200,268 Q228,268 228,292 L228,344Z" fill="#171a24" stroke="rgba(255,255,255,.22)" stroke-width="2.6"/>' +
      '<path d="M172,344 L172,292 Q172,268 200,268 Q228,268 228,292 L228,344" fill="none" stroke="rgba(217,185,106,.4)" stroke-width="3"/>' +
      '<g data-role="swing" data-cx="200" data-cy="280" data-amp="13" data-period="2.4">' +
      '<line x1="200" y1="280" x2="200" y2="292" stroke="#8a6a42" stroke-width="6"/>' +
      '<path d="M200,290 Q222,296 224,322 L230,334 L170,334 L176,322 Q178,296 200,290Z" fill="url(#' + P + 'brass)" stroke="rgba(60,36,10,.6)"/>' +
      '<path d="M184,300 Q182,318 178,330" fill="none" stroke="rgba(255,246,210,.6)" stroke-width="4"/>' +
      '<circle cx="200" cy="340" r="6.4" fill="#7c5518"/></g>' +
      ivy +
      '<rect x="116" y="364" width="168" height="14" rx="4" fill="#55555e"/>' +
      '<rect x="104" y="376" width="192" height="12" rx="4" fill="#484850"/>');
  }

  /* ================= Water wheel ================= */
  function wheel() {
    var P = 'wheel-';
    var defs =
      lg(P + 'wood', 0, 0, 1, 1, [[0, '#8a5a34'], [.55, '#6b4125'], [1, '#452812']]) +
      lg(P + 'water', 0, 0, 0, 1, [[0, '#a8dcf0'], [1, '#2e7ea6']]) +
      lg(P + 'bamboo', 0, 0, 0, 1, [[0, '#9db87e'], [.5, '#718f56'], [1, '#4c6638']]);
    var spokes = '', paddles = '';
    for (var i = 0; i < 12; i++) {
      var a = i * 30, p1 = pt(200, 210, 18, a), p2 = pt(200, 210, 116, a);
      spokes += '<line x1="' + p1[0] + '" y1="' + p1[1] + '" x2="' + p2[0] + '" y2="' + p2[1] + '" stroke="#5d3a20" stroke-width="8" stroke-linecap="round"/>';
      var q = pt(200, 210, 122, a + 15);
      paddles += '<g transform="rotate(' + (a + 15) + ' 200 210)">' +
        '<rect x="176" y="74" width="48" height="22" rx="4" fill="url(#' + P + 'wood)" stroke="rgba(40,22,8,.65)" stroke-width="2"/>' +
        '<rect x="176" y="74" width="7" height="22" fill="rgba(40,22,8,.45)"/><rect x="217" y="74" width="7" height="22" fill="rgba(40,22,8,.45)"/>' +
        '<line x1="180" y1="85" x2="220" y2="85" stroke="rgba(40,22,8,.5)" stroke-width="2.2"/>' +
        '<line x1="182" y1="79" x2="218" y2="79" stroke="rgba(255,220,170,.45)" stroke-width="2.4"/>' +
        (i % 3 === 0 ? '<rect x="185" y="77" width="30" height="6.4" rx="3" fill="rgba(140,212,240,.8)"/>' : '') + '</g>';
      void q;
    }
    return svg('wheel', defs,
      shadow(200, 380, 132) +
      // bamboo chute pouring onto the wheel
      '<g transform="rotate(24 96 66)"><rect x="8" y="52" width="168" height="27" rx="13" fill="url(#' + P + 'bamboo)"/>' +
      [44, 92, 140].map(function (x) { return '<rect x="' + x + '" y="50" width="9" height="31" rx="4" fill="#557a3e"/>'; }).join('') +
      '<rect x="14" y="57" width="156" height="7" rx="3" fill="rgba(255,255,255,.35)"/></g>' +
      '<path data-role="stream" d="M158,104 C168,128 176,146 188,160" fill="none" stroke="#a8dcf0" stroke-width="9" stroke-linecap="round" stroke-dasharray="0.1 13" opacity="0"/>' +
      '<path d="M150,112 C162,134 172,150 186,164" fill="none" stroke="rgba(200,240,255,.55)" stroke-width="4" stroke-linecap="round" stroke-dasharray="0.1 10"/>' +
      // support frame
      '<line x1="200" y1="210" x2="112" y2="364" stroke="#4a2e1a" stroke-width="15" stroke-linecap="round"/>' +
      '<line x1="200" y1="210" x2="288" y2="364" stroke="#54331b" stroke-width="15" stroke-linecap="round"/>' +
      '<line x1="140" y1="312" x2="260" y2="312" stroke="#4a2e1a" stroke-width="10" stroke-linecap="round"/>' +
      // rotating wheel
      '<g data-role="wheel" data-cx="200" data-cy="210">' +
      '<circle cx="200" cy="210" r="124" fill="none" stroke="url(#' + P + 'wood)" stroke-width="13"/>' +
      '<circle cx="200" cy="210" r="98" fill="none" stroke="#6b4125" stroke-width="8"/>' +
      spokes + paddles +
      '<circle cx="200" cy="210" r="124" fill="none" stroke="rgba(255,220,170,.28)" stroke-width="3"/>' +
      '</g>' +
      '<circle cx="200" cy="210" r="23" fill="url(#' + P + 'wood)" stroke="rgba(40,22,8,.65)" stroke-width="2.6"/>' +
      '<circle cx="200" cy="210" r="9" fill="#c9a86a" stroke="rgba(60,36,10,.6)"/>' +
      // pond + ripples + rocks
      '<ellipse cx="200" cy="364" rx="156" ry="23" fill="url(#' + P + 'water)"/>' +
      '<ellipse cx="150" cy="358" rx="52" ry="7" fill="rgba(255,255,255,.4)"/>' +
      speckle(128, 352, 144, 18, 26, '#ffffff', 6.6) +
      '<ellipse data-role="ripple" cx="200" cy="364" rx="34" ry="6" fill="none" stroke="rgba(240,252,255,.8)" stroke-width="2.4"/>' +
      '<ellipse data-role="ripple2" cx="200" cy="364" rx="62" ry="10" fill="none" stroke="rgba(240,252,255,.45)" stroke-width="2.4"/>' +
      '<ellipse cx="64" cy="362" rx="30" ry="14" fill="#7a7a82"/><ellipse cx="56" cy="356" rx="16" ry="7" fill="#9a9aa2"/>' +
      '<ellipse cx="338" cy="364" rx="26" ry="12" fill="#6e6e76"/><ellipse cx="332" cy="358" rx="13" ry="6" fill="#8d8d94"/>' +
      // bamboo leaves
      '<path d="M348,52 Q316,66 300,96 Q330,88 348,52Z" fill="#557a42"/>' +
      '<path d="M372,84 Q338,88 316,112 Q348,110 372,84Z" fill="#628a4c"/>' +
      '<path d="M330,30 Q306,52 300,84 Q324,62 330,30Z" fill="#557a42"/>' +
      '<path d="M344,56 Q322,72 306,92 M366,88 Q340,96 322,108" fill="none" stroke="rgba(220,240,200,.5)" stroke-width="2"/>' +
      '<path d="M96,362 a17,6 0 1,0 34,0 a17,6 0 1,0 -34,0 M113,362 L128,358" fill="#5d8a4c" opacity=".9"/>' +
      '<path d="M262,368 a14,5 0 1,0 28,0 a14,5 0 1,0 -28,0" fill="#557a42" opacity=".9"/>' +
      '<circle cx="176" cy="170" r="3.4" fill="#bfe9f7"/><circle cx="162" cy="182" r="2.6" fill="#bfe9f7"/>' +
      '<circle cx="192" cy="182" r="2.8" fill="#d8f4ff"/><circle cx="170" cy="196" r="2.2" fill="#bfe9f7"/>');
  }

  var BUILDERS = {
    watch: watch, hourglass: hourglass, drip: drip, pendulum: pendulum,
    sundial: sundial, candle: candle, incense: incense, metronome: metronome,
    orrery: orrery, pocket: pocket, tower: tower, wheel: wheel
  };

  function build(id) { return BUILDERS[id] ? BUILDERS[id]() : ''; }
  function isDevice(id) { return !!BUILDERS[id]; }

  /* Drive every [data-role] element from the countdown state. */
  function update(rootEl, st) {
    if (!rootEl) return;
    var p = Math.max(0, Math.min(1, st.p));
    var elapsed = Math.max(0, st.elapsedMs || 0) / 1000;
    // Oscillators (pendulum, balance, gears) tick on wall time so the object
    // stays alive at idle; progress-driven parts stay tied to remaining time.
    var wall = (st.nowMs != null ? st.nowMs : (st.elapsedMs || 0)) / 1000;
    var ang = L ? L.handAngles(st.remMs) : { h: 0, m: 0, s: 0 };
    var swingAmp = st.reduced ? 0.12 : 1;
    var els = rootEl.querySelectorAll('[data-role]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], role = el.getAttribute('data-role');
      var cx = el.getAttribute('data-cx'), cy = el.getAttribute('data-cy');
      function rot(deg) { el.setAttribute('transform', 'rotate(' + r1(deg) + ' ' + cx + ' ' + cy + ')'); }
      if (role === 'hand-h') rot(ang.h);
      else if (role === 'hand-m') rot(ang.m);
      else if (role === 'hand-s') rot(ang.s);
      else if (role === 'gear') rot(wall * (+el.getAttribute('data-speed') || 20) * (+el.getAttribute('data-dir') || 1));
      else if (role === 'balance') rot(Math.sin(wall * Math.PI * 5) * 38 * swingAmp);
      else if (role === 'swing') {
        var amp = (+el.getAttribute('data-amp') || 16) * swingAmp;
        var period = +el.getAttribute('data-period') || 2;
        rot(Math.sin(wall * Math.PI * 2 / period) * amp);
      }
      else if (role === 'arm') rot((1 - p) * 360 * (+el.getAttribute('data-turns') || 1) * (+el.getAttribute('data-dir') || 1));
      else if (role === 'wheel') rot((1 - p) * 540);
      else if (role === 'crank') rot(wall * 90);
      else if (role === 'shadow') rot(-68 + (1 - p) * 136);
      else if (role === 'sun') el.setAttribute('transform', 'translate(' + r1((1 - p) * 262) + ' ' + r1(Math.sin((1 - p) * Math.PI) * -20 + (1 - p) * 26) + ')');
      else if (role === 'stream') {
        el.setAttribute('opacity', st.running && p > 0 ? '0.95' : '0');
        el.setAttribute('stroke-dashoffset', String(r1(-elapsed * 46 % 13)));
        if (rootEl.getAttribute('data-device') === 'hourglass')
          el.setAttribute('y2', r1(306 - 74 * (0.1 + 0.9 * (1 - p)) + 4));
      }
      else if (role === 'sand-top') el.setAttribute('transform', 'translate(0 ' + r1((1 - p) * (+el.getAttribute('data-dist') || 94)) + ')');
      else if (role === 'sand-bot') {
        var base = +el.getAttribute('data-base') || 306;
        var s = 0.1 + 0.9 * (1 - p);
        el.setAttribute('transform', 'translate(0 ' + base + ') scale(1 ' + r1(s) + ') translate(0 ' + (-base) + ')');
      }
      else if (role === 'drop') {
        if (!st.running || p <= 0) { el.setAttribute('opacity', '0'); }
        else {
          var ph = (elapsed % 0.9) / 0.9;
          el.setAttribute('opacity', ph > 0.9 ? '0' : '1');
          el.setAttribute('transform', 'translate(0 ' + r1(Math.pow(ph, 1.7) * (96 - (1 - p) * 52)) + ')');
        }
      }
      else if (role === 'ripple' || role === 'ripple2') {
        var rp = ((elapsed % 0.9) / 0.9 + (role === 'ripple2' ? 0.5 : 0)) % 1;
        var rcx = +el.getAttribute('cx'), rcy = +el.getAttribute('cy');
        if (rootEl.getAttribute('data-device') === 'drip') { rcy = 320 - (1 - p) * 52; el.setAttribute('cy', r1(rcy)); }
        el.setAttribute('transform', 'translate(' + rcx + ' ' + rcy + ') scale(' + r1(0.55 + rp * 0.8) + ') translate(' + (-rcx) + ' ' + (-rcy) + ')');
        el.setAttribute('opacity', st.running ? String(r1(0.9 - rp * 0.75)) : '0.35');
      }
      else if (role === 'water-body') {
        var top = 318 - (1 - p) * 52;
        el.setAttribute('y', r1(top));
        el.setAttribute('height', r1(362 - top));
      }
      else if (role === 'water-top') el.setAttribute('cy', r1(318 - (1 - p) * 52));
      else if (role === 'float') el.setAttribute('transform', 'translate(0 ' + r1(-(1 - p) * (+el.getAttribute('data-dist') || 52)) + ')');
      else if (role === 'weight-l') el.setAttribute('transform', 'translate(0 ' + r1((1 - p) * 26) + ')');
      else if (role === 'weight-r') el.setAttribute('transform', 'translate(0 ' + r1(-(1 - p) * 26) + ')');
      else if (role === 'candle-body') {
        var cb = +el.getAttribute('data-base') || 338;
        var cs = 0.3 + 0.7 * p;
        el.setAttribute('transform', 'translate(0 ' + cb + ') scale(1 ' + r1(cs) + ') translate(0 ' + (-cb) + ')');
      }
      else if (role === 'flame-g') el.setAttribute('transform', 'translate(0 ' + r1((1 - p) * 0.7 * (+el.getAttribute('data-dist') || 198)) + ')');
      else if (role === 'rod-weight') el.setAttribute('y', r1(238 - (1 - p) * 128));
    }
    // incense: ember travels from tip (304,102) to base (166,302)
    if (rootEl.getAttribute('data-device') === 'incense') {
      var t = 1 - p;
      var ex = 304 + (166 - 304) * t, ey = 102 + (302 - 102) * t;
      var set = function (role, attrs) {
        var n = rootEl.querySelector('[data-role="' + role + '"]');
        if (n) for (var k in attrs) n.setAttribute(k, r1(attrs[k]));
      };
      set('ash-line', { x2: ex, y2: ey });
      set('stick-line', { x1: ex, y1: ey });
      set('stick-hi', { x1: ex, y1: ey - 2 });
      set('ember', { cx: ex, cy: ey });
      set('ember-glow', { cx: ex, cy: ey });
      set('ember-core', { cx: ex - 2, cy: ey - 2 });
      var smoke = rootEl.querySelector('[data-role="smoke"]');
      if (smoke) smoke.setAttribute('transform', 'translate(' + r1(ex) + ' ' + r1(ey) + ')');
    }
  }

  return { build: build, update: update, isDevice: isDevice, IDS: Object.keys(BUILDERS) };
});
