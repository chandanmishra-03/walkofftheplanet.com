/* Magic mode: a chalkboard that draws itself to the song. Loaded only when the finger-heart is tapped. */
(function () {
  if (window.__magic) { window.__magic.open(); return; }
  var NS = 'http://www.w3.org/2000/svg';
  var W = 1600, H = 1000, BEAT = 60 / 103;
  var C = { w: '#ece9df', b: '#8fb3e0', o: '#ec9461', y: '#efd97c', p: '#ee9aa8', g: '#a8d8a0' };
  var BOARD = '#18222e';

  var css = '' +
    '.mg{position:fixed;inset:0;z-index:1000;background:radial-gradient(ellipse at 50% 42%,#24323f 0%,#18222e 55%,#10171f 100%);opacity:0;transition:opacity .6s;overflow:hidden;cursor:default}' +
    '.mg.on{opacity:1}' +
    '.mg:before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.5;background:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27240%27 height=%27240%27%3E%3Cfilter id=%27n%27%3E%3CfeTurbulence type=%27fractalNoise%27 baseFrequency=%27.9%27 numOctaves=%272%27/%3E%3CfeColorMatrix values=%270 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .07 0%27/%3E%3C/filter%3E%3Crect width=%27240%27 height=%27240%27 filter=%27url(%23n)%27/%3E%3C/svg%3E")}' +
    '.mg svg.board{position:absolute;inset:0;width:100%;height:100%}' +
    '.mg .ui{position:absolute;top:16px;right:16px;display:flex;gap:6px;z-index:2}' +
    '.mg .ui button{width:40px;height:40px;border:0;border-radius:50%;background:none;color:rgba(236,233,223,.6);cursor:pointer;display:grid;place-items:center;transition:color .2s,background .2s}' +
    '.mg .ui button:hover,.mg .ui button:focus-visible{color:#ece9df;background:rgba(236,233,223,.08);outline:none}' +
    '.mg .ui svg{width:20px;height:20px}' +
    '.mg .ui .play,.mg.paused .ui .pause{display:none}.mg.paused .ui .play{display:block}' +
    '.mg .hint{position:absolute;left:0;right:0;bottom:22px;text-align:center;font:400 15px/1 "Covered By Your Grace",cursive;letter-spacing:.14em;text-transform:uppercase;color:rgba(236,233,223,.42);pointer-events:none;transition:opacity 1s}' +
    '.mg .d{stroke-dasharray:1 1.02;stroke-dashoffset:1;opacity:0;animation:mgdraw var(--du,1.6s) cubic-bezier(.55,.1,.3,1) var(--de,0s) forwards}' +
    '@keyframes mgdraw{0%{opacity:1;stroke-dashoffset:1}100%{opacity:1;stroke-dashoffset:0}}' +
    '.mg .f{opacity:0;animation:mgfade var(--du,1s) ease var(--de,0s) forwards}' +
    '@keyframes mgfade{to{opacity:var(--to,1)}}' +
    '.mg .tx{font-family:"Covered By Your Grace","Comic Sans MS",cursive;letter-spacing:.12em;text-transform:uppercase;clip-path:inset(0 100% 0 0);animation:mgwrite var(--du,2s) steps(24) var(--de,0s) forwards}' +
    '@keyframes mgwrite{to{clip-path:inset(0 0 0 0)}}' +
    '.mg .tw{transform-box:fill-box;transform-origin:center;animation:mgtw var(--tw,3s) ease-in-out var(--twd,0s) infinite}' +
    '@keyframes mgtw{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.35;transform:scale(.7)}}' +
    '.mg .pop{transform-box:fill-box;transform-origin:center;opacity:0;animation:mgpop 1.8s cubic-bezier(.2,.8,.3,1) var(--de,0s) forwards}' +
    '@keyframes mgpop{0%{opacity:0;transform:scale(.1) rotate(-30deg)}25%{opacity:1;transform:scale(1.15) rotate(0)}100%{opacity:0;transform:scale(.6) rotate(20deg)}}' +
    '.mg .flick{transform-box:fill-box;transform-origin:50% 0;animation:mgflick .18s ease-in-out infinite alternate}' +
    '@keyframes mgflick{from{transform:scaleY(.82) scaleX(1.05)}to{transform:scaleY(1.12) scaleX(.94)}}' +
    '.mg .wave{transform-box:fill-box;transform-origin:100% 20%;animation:mgwave .5s ease-in-out infinite alternate}' +
    '@keyframes mgwave{from{transform:rotate(-6deg) scaleX(.94)}to{transform:rotate(5deg) scaleX(1.04)}}' +
    '.mg .beat{transform-box:fill-box;transform-origin:center;animation:mgbeat ' + BEAT.toFixed(4) + 's ease-out infinite}' +
    '@keyframes mgbeat{0%{transform:scale(1.07)}60%{transform:scale(1)}}' +
    '.mg .orb{transform-box:view-box;transform-origin:800px 470px;animation:mgorb 9s linear infinite}' +
    '@keyframes mgorb{to{transform:rotate(360deg)}}' +
    '.mg .legl{transform-box:fill-box;transform-origin:50% 0;animation:mgleg .5s ease-in-out infinite alternate}' +
    '.mg .legr{transform-box:fill-box;transform-origin:50% 0;animation:mgleg .5s ease-in-out infinite alternate-reverse}' +
    '@keyframes mgleg{from{transform:rotate(-22deg)}to{transform:rotate(22deg)}}' +
    '.mg .scene{transition:opacity .9s}.mg .scene.out{opacity:0}' +
    '.mg.paused *{animation-play-state:paused!important}';

  // --- tiny helpers -------------------------------------------------------
  function E(tag, a, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in a) e.setAttribute(k, a[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function reseed(s) { seed = s; }
  var OFF = 0; // seconds already elapsed in the scene when it is mounted (for late joins)
  function vars(e, de, du) {
    e.style.setProperty('--de', (de - OFF).toFixed(2) + 's');
    if (du != null) e.style.setProperty('--du', du + 's');
    return e;
  }
  // a chalk line that draws itself
  function L(g, d, col, w, de, du, extra) {
    var a = { d: d, fill: 'none', stroke: col, 'stroke-width': w || 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'class': 'd' };
    for (var k in extra) a[k] = extra[k];
    return vars(E('path', a, g), de || 0, du == null ? 1.6 : du);
  }
  function circ(cx, cy, r) { return 'M' + (cx - r) + ' ' + cy + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0'; }
  function spark(x, y, r) { return 'M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z'; }
  function heart(cx, cy, s) { // s = half width
    return 'M' + cx + ' ' + (cy - s * .45) + 'C' + (cx - s * .25) + ' ' + (cy - s * 1.15) + ' ' + (cx - s * 1.1) + ' ' + (cy - s * .95) + ' ' + (cx - s) + ' ' + (cy - s * .25) +
      'C' + (cx - s * .9) + ' ' + (cy + s * .35) + ' ' + (cx - s * .3) + ' ' + (cy + s * .7) + ' ' + cx + ' ' + (cy + s * 1.05) +
      'C' + (cx + s * .3) + ' ' + (cy + s * .7) + ' ' + (cx + s * .9) + ' ' + (cy + s * .35) + ' ' + (cx + s) + ' ' + (cy - s * .25) +
      'C' + (cx + s * 1.1) + ' ' + (cy - s * .95) + ' ' + (cx + s * .25) + ' ' + (cy - s * 1.15) + ' ' + cx + ' ' + (cy - s * .45) + 'Z';
  }
  function G(parent, cls, tf) { var g = E('g', {}, parent); if (cls) g.setAttribute('class', cls); if (tf) g.setAttribute('transform', tf); return g; }
  function T(g, x, y, str, size, col, de, du) {
    var t = E('text', { x: x, y: y, 'text-anchor': 'middle', 'font-size': size, fill: col, 'class': 'tx' }, g);
    t.textContent = str; return vars(t, de, du);
  }
  function burst(g, x, y, n, r1, r2, de, cols) {
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2 + rnd() * .2, rr = r2 * (.75 + rnd() * .35);
      L(g, 'M' + (x + Math.cos(a) * r1).toFixed(1) + ' ' + (y + Math.sin(a) * r1).toFixed(1) + 'L' + (x + Math.cos(a) * rr).toFixed(1) + ' ' + (y + Math.sin(a) * rr).toFixed(1),
        cols[i % cols.length], 4, de + rnd() * .15, .45);
    }
    for (i = 0; i < 6; i++) {
      var a2 = rnd() * Math.PI * 2, d2 = r2 * (1.05 + rnd() * .4);
      var s = E('path', { d: spark(+(x + Math.cos(a2) * d2).toFixed(1), +(y + Math.sin(a2) * d2).toFixed(1), 10 + rnd() * 10), fill: cols[i % cols.length], 'class': 'pop' }, g);
      vars(s, de + .2 + rnd() * .3);
    }
  }
  function beatStars(g, s, e, every, zone) {
    var n = Math.floor((e - s) / (BEAT * every));
    for (var i = 0; i < n; i++) {
      var x = zone[0] + rnd() * (zone[2] - zone[0]), y = zone[1] + rnd() * (zone[3] - zone[1]);
      var st = E('path', { d: spark(+x.toFixed(1), +y.toFixed(1), 14 + rnd() * 16), fill: rnd() < .6 ? C.y : C.w, 'class': 'pop' }, g);
      vars(st, i * BEAT * every);
    }
  }

  // --- motion along a path, driven by the song clock ------------------------
  var movers = [];
  function mover(scene, g, d, s, e, opt) {
    opt = opt || {};
    var p = E('path', { d: d, fill: 'none' }, defs);
    var m = { scene: scene, g: g, p: p, len: p.getTotalLength(), s: s, e: e, ease: opt.ease || 'io', rot: opt.rot, rot0: opt.rot0 || 0, sc: opt.sc || 1 };
    movers.push(m); place(m, now()); return m;
  }
  function ease(k, t) { return k === 'in' ? t * t * t : k === 'lin' ? t : k === 'out' ? 1 - Math.pow(1 - t, 3) : t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function place(m, t) {
    var k = Math.max(0, Math.min(1, (t - m.s) / (m.e - m.s))), l = ease(m.ease, k) * m.len;
    var a = m.p.getPointAtLength(l), ang = m.rot0;
    if (m.rot) { var b = m.p.getPointAtLength(Math.min(m.len, l + 2)), c = m.p.getPointAtLength(Math.max(0, l - 2)); ang += Math.atan2(b.y - c.y, b.x - c.x) * 180 / Math.PI; }
    m.g.setAttribute('transform', 'translate(' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ') scale(' + m.sc + ')');
  }

  // --- drawings ---------------------------------------------------------
  function planet(g, cx, cy, r, de) {
    L(g, circ(cx, cy, r), C.w, 5, de, 3.2);
    L(g, 'M' + (cx - r * 2) + ' ' + cy + 'a' + r * 2 + ' ' + r * .48 + ' 0 1 0 ' + r * 4 + ' 0a' + r * 2 + ' ' + r * .48 + ' 0 1 0 ' + -r * 4 + ' 0', C.b, 4, de + 2.6, 2.6, { transform: 'rotate(-14 ' + cx + ' ' + cy + ')' });
    for (var i = 0; i < 4; i++) L(g, 'M' + (cx - r * .55 + i * r * .22) + ' ' + (cy - r * .5 + i * r * .08) + 'q' + r * .3 + ' ' + r * .18 + ' ' + r * .52 + ' ' + r * .05, C.w, 2.5, de + 4.6 + i * .25, .5, { opacity: .7 });
  }
  function rocket(g, de) {
    L(g, 'M0 -150C40 -110 52 -40 48 60L-48 60C-52 -40 -40 -110 0 -150Z', C.b, 6, de, 2.4);
    L(g, circ(0, -40, 20), C.w, 4, de + 1.6, .8);
    L(g, 'M-48 18L-92 92L-46 72', C.b, 5, de + 2, .7);
    L(g, 'M48 18L92 92L46 72', C.b, 5, de + 2.2, .7);
    L(g, 'M-28 60L-34 82L34 82L28 60', C.w, 4, de + 2.5, .5);
    L(g, 'M-34 -100q34 -12 68 0', C.w, 3, de + 2.7, .5, { opacity: .7 });
    var fl = G(g, 'flick');
    L(fl, 'M-26 86C-32 130 -10 155 0 210C10 155 32 130 26 86', C.o, 6, de + 3, .7);
    L(fl, 'M-12 88C-14 115 -4 132 0 165C4 132 14 115 12 88', C.y, 5, de + 3.3, .6);
  }
  function kid(g, de) { // an original little caped flyer, facing right
    var cape = G(g, 'wave');
    L(cape, 'M20 -14C0 -44 -40 -30 -78 -46C-62 -24 -60 -10 -74 6C-50 0 -36 4 -26 0', C.o, 5, de, 1);
    L(g, circ(42, -14, 13), C.w, 4.5, de + .3, .6);
    L(g, 'M29 -8L-28 2', C.w, 5, de + .6, .4);
    L(g, 'M24 -9L66 -32', C.w, 4.5, de + .8, .35);
    L(g, 'M-28 2L-64 -2M-28 2L-62 14', C.w, 4.5, de + 1, .4);
    L(g, 'M36 -20q6 -8 14 -6', C.b, 3, de + 1.2, .3);
  }
  function walker(g, de) {
    L(g, circ(0, -60, 10), C.w, 4, de, .5);
    L(g, 'M0 -50L0 -18', C.w, 4.5, de + .3, .3);
    L(g, 'M0 -42L-14 -26M0 -42L15 -28', C.w, 4, de + .5, .3);
    var l1 = G(g, 'legl'), l2 = G(g, 'legr');
    L(l1, 'M0 -18L0 4', C.w, 4.5, de + .7, .25);
    L(l2, 'M0 -18L0 4', C.w, 4.5, de + .7, .25);
  }

  // --- scenes, timed to the song (seconds) --------------------------------
  var scenes = [
    { s: 0, e: 1e9, back: true, build: function (g) { // a sky that fills in and stays
      reseed(31);
      for (var i = 0; i < 34; i++) {
        var x = 40 + rnd() * 1520, y = 30 + rnd() * 900;
        if (x > 520 && x < 1080 && y > 260 && y < 780) continue;
        var big = rnd() < .45, wrap = G(g, 'tw');
        wrap.style.setProperty('--tw', (2.4 + rnd() * 3).toFixed(1) + 's');
        wrap.style.setProperty('--twd', (-rnd() * 3).toFixed(1) + 's');
        if (big) vars(E('path', { d: spark(+x.toFixed(0), +y.toFixed(0), 7 + rnd() * 8), fill: rnd() < .5 ? C.y : C.w, 'class': 'f' }, wrap), 1 + rnd() * 24, .8);
        else vars(E('circle', { cx: x.toFixed(0), cy: y.toFixed(0), r: (1.6 + rnd() * 2).toFixed(1), fill: C.w, 'class': 'f', style: '--to:.8' }, wrap), 1 + rnd() * 24, .8);
      }
    } },
    { s: 0, e: 27.6, build: function (g) { // intro: our planet appears
      planet(g, 800, 470, 110, 1.5);
      var orb = G(g, 'orb'); vars(E('circle', { cx: 800, cy: 310, r: 13, fill: C.y, 'class': 'f' }, orb), 8, 1);
      T(g, 800, 820, 'turn it up a little', 38, C.w, 11, 2.4);
      var sh = G(g); L(sh, 'M1320 120L1010 300', C.w, 3, 19, .7, { opacity: .8 });
      vars(E('path', { d: spark(1010, 300, 12), fill: C.y, 'class': 'pop' }, sh), 19.6);
    } },
    { s: 27.6, e: 69.2, build: function (g) { // verse: old books, myths and legends
      L(g, 'M800 712C720 682 612 680 530 708L530 598C612 570 720 572 800 600Z', C.w, 5, .3, 2.6);
      L(g, 'M800 712C880 682 988 680 1070 708L1070 598C988 570 880 572 800 600Z', C.w, 5, 1, 2.6);
      L(g, 'M800 600L800 712', C.w, 4, 2.6, .5);
      for (var i = 0; i < 4; i++) {
        L(g, 'M' + 570 + ' ' + (622 + i * 18) + 'q90 -22 190 -4', C.b, 2.5, 3 + i * .3, .6, { opacity: .7 });
        L(g, 'M' + 840 + ' ' + (618 + i * 18) + 'q100 -18 190 4', C.b, 2.5, 3.4 + i * .3, .6, { opacity: .7 });
      }
      var col = G(g, '', 'translate(470 360)'), sh = G(g, '', 'translate(680 270)'),
        lau = G(g, '', 'translate(920 270)'), cap = G(g, '', 'translate(1130 360)');
      // magic dust from the book to each legend
      [[470, 470, 5], [680, 365, 12], [920, 365, 19.5], [1130, 470, 27]].forEach(function (q) {
        L(g, 'M800 590C' + (800 + (q[0] - 800) * .2) + ' 520 ' + q[0] + ' ' + (q[1] + 90) + ' ' + q[0] + ' ' + q[1], C.y, 3, q[2] - 1.4, 1.4, { 'stroke-dasharray': '.02 .03', opacity: .8 });
      });
      // a column
      L(col, 'M-48 -92L48 -92M-36 -80L36 -80', C.w, 5, 5, 1);
      L(col, 'M-38 -80C-54 -80 -54 -100 -40 -98M38 -80C54 -80 54 -100 40 -98', C.w, 4, 5.6, .8);
      L(col, 'M-28 -78L-28 74M28 -78L28 74M-9 -76L-9 72M9 -76L9 72', C.w, 4, 6.2, 1.6);
      L(col, 'M-40 76L40 76M-48 90L48 90', C.w, 5, 7.4, .8);
      L(col, 'M28 -14l-9 11l7 9', C.b, 3, 8.2, .4);
      // a shield
      L(sh, 'M0 -78C28 -58 52 -62 60 -70C62 0 40 50 0 80C-40 50 -62 0 -60 -70C-52 -62 -28 -58 0 -78Z', C.b, 5, 12, 2);
      L(sh, 'M0 -56L0 58M-44 -8L44 -8', C.w, 4, 13.6, .9);
      L(sh, circ(0, -8, 14), C.y, 4, 14.4, .6);
      // a laurel wreath
      ['M0 74C-58 46 -66 -24 -26 -74', 'M0 74C58 46 66 -24 26 -74'].forEach(function (d, side) {
        L(lau, d, C.g, 4, 19.5 + side * .4, 1.4);
        var sgn = side ? 1 : -1;
        for (var j = 0; j < 6; j++) {
          var t = .14 + j * .14, u = 1 - t, x = sgn * (3 * u * u * t * 58 + 3 * u * t * t * 66 + t * t * t * 26), y = u * u * u * 74 + 3 * u * u * t * 46 - 3 * u * t * t * 24 - t * t * t * 74;
          L(lau, 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'q' + (sgn * 24) + ' -4 ' + (sgn * 28) + ' -24q' + (-sgn * 22) + ' 0 ' + (-sgn * 28) + ' 24', C.g, 3, 20.4 + j * .25 + side * .1, .4);
        }
      });
      // a cape, for every hero in every story
      var cp = G(cap, 'wave');
      L(cp, 'M-40 -70C-10 -60 10 -60 40 -70C50 0 70 50 82 92C40 72 20 96 0 80C-20 96 -40 72 -82 92C-70 50 -50 0 -40 -70Z', C.o, 5, 27, 2.4);
      L(cap, 'M-40 -70C-30 -88 30 -88 40 -70', C.w, 4, 29.2, .6);
      T(g, 800, 860, 'old stories, big heroes', 30, C.w, 33, 2.4);
    } },
    { s: 69.2, e: 83.2, build: function (g, sc) { // the rise: a paper plane loops up
      var path = 'M-80 760C260 740 380 470 640 540S920 790 1100 560S1460 250 1720 220';
      L(g, path, C.w, 2.5, 0, 12.5, { opacity: .45, 'stroke-dasharray': '.006 .01' });
      var pl = G(g);
      L(pl, 'M52 0L-42 -32L-20 0ZM52 0L-20 0L-30 26Z', C.w, 4, 0, .6);
      L(pl, 'M-20 0L-12 10', C.b, 3, .4, .3);
      mover(sc, pl, path, 69.2, 82.4, { rot: true, ease: 'io', sc: 1.1 });
    } },
    { s: 83.2, e: 141, build: function (g, sc) { // chorus: a rocket, a flyer, stars on the beat
      reseed(5);
      beatStars(g, 0, 57, 2, [80, 60, 1520, 940]);
      var rk = G(g); rocket(rk, .3);
      var st = G(rk, '', 'translate(0 0)');
      for (var i = 0; i < 9; i++) {
        var x = -64 + i * 16;
        L(st, 'M' + x + ' ' + (230 + (i % 3) * 30) + 'L' + x + ' ' + (330 + (i % 4) * 46), i % 2 ? C.b : C.o, 5, 34 + i * .12, .5);
      }
      mover(sc, rk, 'M800 650L800 645L800 -420', 117, 135, { ease: 'in', sc: .95 });
      var kd = G(g); kid(kd, 13);
      mover(sc, kd, 'M-160 330C300 200 600 420 900 260S1400 120 1780 180', 96, 118, { rot: true, ease: 'lin', sc: 1.3 });
      reseed(9); burst(g, 400, 330, 16, 30, 170, 126.3 - 83.2, [C.y, C.o, C.w]); burst(g, 1200, 330, 16, 30, 170, 126.9 - 83.2, [C.b, C.y, C.w]);
      T(g, 800, 930, 'up we go', 30, C.w, 42, 1.4);
    } },
    { s: 141, e: 159.2, build: function (g, sc) { // breakdown: the moon, an eclipse, a breath
      var rays = G(g);
      for (var i = 0; i < 24; i++) { var a = i / 24 * Math.PI * 2, r1 = 165, r2 = 205 + (i % 3) * 22; L(rays, 'M' + (800 + Math.cos(a) * r1).toFixed(1) + ' ' + (440 + Math.sin(a) * r1).toFixed(1) + 'L' + (800 + Math.cos(a) * r2).toFixed(1) + ' ' + (440 + Math.sin(a) * r2).toFixed(1), C.y, 3, 14 + i * .05, .6, { opacity: .85 }); }
      L(g, circ(800, 440, 150), C.w, 5, .5, 5);
      [[750, 400, 22], [850, 480, 30], [830, 380, 12], [760, 500, 14]].forEach(function (c, i) { L(g, circ(c[0], c[1], c[2]), C.w, 3, 4 + i * .5, .8, { opacity: .6 }); });
      var ec = G(g);
      E('circle', { cx: 0, cy: 0, r: 143, fill: BOARD }, ec);
      L(ec, circ(0, 0, 143), C.b, 3, 6, 1.2);
      mover(sc, ec, 'M520 440L800 440', 147, 155, { ease: 'out' });
    } },
    { s: 159.2, e: 190.6, build: function (g, sc) { // second verse: someone walks off the planet
      L(g, circ(800, 840, 270), C.w, 5, .3, 3.4);
      L(g, 'M300 842a500 120 0 1 0 1000 0', C.b, 4, 2.4, 2, { transform: 'rotate(-8 800 840)' });
      for (var i = 0; i < 5; i++) L(g, 'M' + (640 + i * 70) + ' ' + (650 + (i % 2) * 30) + 'q30 10 50 0', C.w, 2.5, 3.6 + i * .2, .4, { opacity: .6 });
      L(g, 'M760 570L760 512L800 524L760 536', C.y, 4, 4.6, 1);
      var wk = G(g); walker(wk, 6);
      mover(sc, wk, 'M600 657A270 270 0 0 1 1000 657C1080 560 1180 440 1300 330', 166, 189, { rot: true, ease: 'lin', sc: 1.4 });
      T(g, 800, 330, 'one small step', 34, C.w, 13, 2);
    } },
    { s: 190.6, e: 234, build: function (g, sc) { // last chorus: a heart, and the sky lights up
      reseed(13);
      beatStars(g, 0, 43, 2, [80, 60, 1520, 940]);
      var hb = G(g, 'beat');
      L(hb, heart(800, 470, 170), C.p, 7, .2, 3);
      L(hb, heart(800, 470, 135), C.p, 3, 2.4, 2, { opacity: .55 });
      reseed(21);
      burst(g, 400, 300, 14, 30, 140, 197 - 190.6, [C.y, C.o, C.w]);
      burst(g, 1200, 300, 14, 30, 140, 211 - 190.6, [C.b, C.y, C.w]);
      burst(g, 800, 470, 22, 200, 330, 225.2 - 190.6, [C.y, C.o, C.p, C.w]);
      var kd = G(g); kid(kd, 12);
      mover(sc, kd, 'M1780 760C1400 900 1000 640 800 760S300 900 -180 700', 203, 222, { rot: true, ease: 'lin', rot0: 180, sc: 1.2 });
    } },
    { s: 234, e: 1e9, build: function (g) { // end card
      var h = G(g, '', 'translate(656 230) scale(12)');
      var a = {};
      L(h, 'M8.6 22.4v-2.5c-1.6-.7-2.6-2-2.6-3.7 0-.9.4-1.6 1-2l2.8-3.2c.5-.6 1.4-.5 1.8.2l.2.4', C.w, .42, .2, 1.6, a);
      L(h, 'M10.2 13.6l3.4-3.1c.6-.5 1.5-.3 1.7.4.2.5 0 1-.4 1.3l-1.3 1.1h1.6c.9 0 1.6.7 1.6 1.6v2.8c0 1.2-.7 2.2-1.7 2.7v2', C.w, .42, 1.2, 1.6, a);
      L(h, 'M11.6 14.9v2.3M13.9 15.1v2.1', C.w, .36, 2.6, .4, a);
      var hp = 'M12.4 4.6c-.7-1.3-2.9-1.1-2.9.6 0 1.2 1.4 2.1 2.9 3.2 1.5-1.1 2.9-2 2.9-3.2 0-1.7-2.2-1.9-2.9-.6z';
      L(h, hp, C.p, .36, 3, .8, a);
      vars(E('path', { d: hp, fill: C.p, 'class': 'f', style: '--to:.9' }, h), 3.7, .6);
      T(g, 800, 790, 'walk off the planet', 58, C.w, 4.6, 2.2);
      T(g, 800, 850, 'thanks for listening', 26, C.b, 6.8, 1.6);
    } }
  ];

  // --- the overlay --------------------------------------------------------
  var root, svg, defs, layer, audio, hint, opened = false, mounted = {}, raf = 0, last = -1, clock0 = 0, silent = false, opener = null;
  function now() {
    if (silent) return (performance.now() - clock0) / 1000;
    return audio ? audio.currentTime : 0;
  }
  function icon(d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  function build() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    root = document.createElement('div'); root.className = 'mg'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Something just like this, drawn in chalk');
    root.innerHTML = '<div class="ui"><button class="pp" type="button" aria-label="Pause"><span class="pause">' + icon('M9 6v12M15 6v12') + '</span><span class="play">' + icon('M8 5.5l10 6.5-10 6.5z') + '</span></button><button class="x" type="button" aria-label="Close">' + icon('M6.5 6.5l11 11M17.5 6.5l-11 11') + '</button></div><div class="hint"></div>';
    svg = E('svg', { 'class': 'board', viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true' });
    defs = E('defs', {}, svg);
    defs.innerHTML = '<filter id="mgchalk" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="4" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="4" result="d"/><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="9" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 1.75" result="m"/><feComposite in="d" in2="m" operator="in"/></filter>';
    layer = E('g', { filter: 'url(#mgchalk)' }, svg);
    root.insertBefore(svg, root.firstChild);
    function fit() { svg.setAttribute('viewBox', innerWidth < innerHeight * .9 ? '330 0 940 1000' : '0 0 ' + W + ' ' + H); }
    fit(); addEventListener('resize', fit);
    hint = root.querySelector('.hint');
    root.querySelector('.x').onclick = close;
    root.querySelector('.pp').onclick = toggle;
    audio = new Audio(); audio.preload = 'auto'; audio.src = '/magic/song.mp3';
    audio.addEventListener('playing', function () { root.classList.remove('paused'); say(''); });
    audio.addEventListener('pause', function () { root.classList.add('paused'); });
    audio.addEventListener('waiting', function () { root.classList.add('paused'); });
    audio.addEventListener('ended', function () { root.classList.add('paused'); root.querySelector('.pp').setAttribute('aria-label', 'Play again'); });
    audio.addEventListener('error', function () { goSilent('The song could not load here, so here are the doodles on their own'); });
  }
  function say(s) { hint.textContent = s; hint.style.opacity = s ? 1 : 0; }
  function goSilent(msg) { if (silent) return; silent = true; clock0 = performance.now() - (audio ? audio.currentTime : 0) * 1000; root.classList.remove('paused'); say(msg); setTimeout(function () { say(''); }, 6000); }
  function toggle() {
    if (silent) { root.classList.toggle('paused'); if (root.classList.contains('paused')) { clock0p = performance.now(); } else { clock0 += performance.now() - clock0p; } return; }
    if (audio.ended) { reset(); audio.currentTime = 0; }
    if (audio.paused) playIt(); else audio.pause();
    root.querySelector('.pp').setAttribute('aria-label', audio.paused ? 'Play' : 'Pause');
  }
  var clock0p = 0;
  function playIt() {
    var p = audio.play();
    if (p && p.catch) p.catch(function () { root.classList.add('paused'); say('Tap play to start the song'); });
  }
  function reset() {
    for (var k in mounted) { mounted[k].remove(); }
    mounted = {}; movers = []; while (defs.childNodes.length > 1) defs.removeChild(defs.lastChild); last = -1;
  }
  function mount(i, t) {
    var sc = scenes[i], g = E('g', { 'class': 'scene' });
    if (sc.back) layer.insertBefore(g, layer.firstChild); else layer.appendChild(g);
    OFF = Math.max(0, t - sc.s); sc.build(g, i); OFF = 0;
    mounted[i] = g;
  }
  function unmount(i) {
    var g = mounted[i]; delete mounted[i];
    movers = movers.filter(function (m) { if (m.scene === i) { m.p.remove(); return false; } return true; });
    g.classList.add('out'); setTimeout(function () { g.remove(); }, 1000);
  }
  function tick() {
    raf = requestAnimationFrame(tick);
    if (root.classList.contains('paused') && silent) return;
    var t = now();
    if (last >= 0 && (t < last - .5 || t > last + 2)) reset(); // a seek: rebuild what should be on the board
    last = t;
    for (var i = 0; i < scenes.length; i++) {
      var on = t >= scenes[i].s && t < scenes[i].e;
      if (on && !mounted[i]) mount(i, t); else if (!on && mounted[i]) unmount(i);
    }
    for (var j = 0; j < movers.length; j++) place(movers[j], t);
  }
  function key(e) { if (e.key === 'Escape') close(); else if (e.key === ' ' && e.target === document.body) { e.preventDefault(); toggle(); } }
  function open() {
    if (opened) return; opened = true; opener = document.activeElement;
    if (!root) build();
    document.body.appendChild(root); reset(); silent = false;
    root.classList.add('paused');
    audio.currentTime = 0; playIt();
    requestAnimationFrame(function () { root.classList.add('on'); });
    document.addEventListener('keydown', key);
    document.documentElement.style.overflow = 'hidden';
    root.querySelector('.x').focus({ preventScroll: true });
    tick();
  }
  function close() {
    if (!opened) return; opened = false;
    audio.pause(); cancelAnimationFrame(raf);
    root.classList.remove('on');
    document.removeEventListener('keydown', key);
    document.documentElement.style.overflow = '';
    setTimeout(function () { if (!opened) { reset(); root.remove(); } }, 600);
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  }
  window.__magic = { open: open, close: close, state: function () { return { t: now(), silent: silent, paused: audio.paused, rs: audio.readyState, err: audio.error && audio.error.code }; }, seek: function (s) { if (silent) clock0 = performance.now() - s * 1000; else audio.currentTime = s; } };
  open();
})();
