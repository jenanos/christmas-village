/*
 * main.js – starter kalenderen.
 *  - Leser ?date=, ?quality= og ?debug=
 *  - Skalerer 16:9-scenen til skjermen
 *  - Tegner statiske lag én gang og levende lag i en løkke med begrenset bildefrekvens
 *  - Sjekker dato jevnlig og bygger scenen på nytt over midnatt (Europe/Oslo)
 */
(function (XV) {
  'use strict';
  var U = XV.util;
  var params = XV.date.readParams(window.location.search);
  var auto = params.quality === 'auto';
  var qualityName = auto ? 'medium' : params.quality;
  var Q = XV.QUALITY[qualityName];
  var fpsCap = Q.fps;

  var stage = document.getElementById('stage');
  var canvases = {
    bg: document.getElementById('layer-bg'),
    mid: document.getElementById('layer-mid'),
    fg: document.getElementById('layer-fg'),
    top: document.getElementById('layer-top')
  };
  var ctx = {};
  for (var k in canvases) ctx[k] = canvases[k].getContext('2d', { alpha: k !== 'bg' });

  var state = null, engine = null;
  var staticScale = 1, dynScale = 1;
  var t = 0, lastFrame = 0;

  // ---------- Tilstand for en dato ----------
  function buildState(dt) {
    var st = XV.date.calendarState(dt);
    // Landsbyen følger lukeplanen (DAYS[].open), ikke bare datoen: noen dager
    // åpnes to luker, og etter siste åpningsdag står alt fullt pyntet.
    var prog = XV.date.villageProgress(dt, XV.DAYS);
    var eff = prog.effectiveDay;
    st.day = prog.stage;           // høyeste åpne luke – styrer all utvikling
    st.openCount = prog.stage;
    st.newLuker = prog.newToday;   // lukene som åpnes i dag
    st.finale = prog.stage >= 24;  // julenissen har flydd: julaftenstemning
    var active = {}, intro = {};
    XV.BASE_FEATURES.forEach(function (id) { active[id] = true; intro[id] = 0; });
    XV.DAYS.forEach(function (d) {
      var open = d.open || d.day;
      d.features.forEach(function (f) {
        var id = typeof f === 'string' ? f : f.id;
        var keep = typeof f === 'string' ? true : f.keep !== false;
        var until = (typeof f === 'object' && f.until) ? f.until : 99;
        intro[id] = open;
        if (eff === open || (keep && eff > open && st.day <= until)) active[id] = true;
      });
    });
    st.active = active;
    st.has = function (id) { return !!active[id]; };
    st.isSpot = function (id) { return eff > 0 && intro[id] === eff; };
    return st;
  }

  function today() { return params.date || XV.date.osloToday(new Date()); }

  // ---------- Størrelse og oppløsning ----------
  function layout() {
    var vw = window.innerWidth || document.documentElement.clientWidth;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var w = Math.min(vw, vh * 16 / 9), h = w * 9 / 16;
    stage.style.width = w + 'px'; stage.style.height = h + 'px';
    stage.style.left = ((vw - w) / 2) + 'px'; stage.style.top = ((vh - h) / 2) + 'px';
    var dpr = window.devicePixelRatio || 1;
    var fit = w * dpr / XV.W;
    staticScale = Math.min(fit, Q.staticMax);
    dynScale = Math.min(fit, Q.dynMax);
    size(canvases.bg, staticScale); size(canvases.fg, staticScale);
    size(canvases.mid, dynScale); size(canvases.top, dynScale);
  }
  function size(c, s) {
    var w = Math.round(XV.W * s), h = Math.round(XV.H * s);
    if (c.width !== w) c.width = w;
    if (c.height !== h) c.height = h;
  }

  function drawStatic() {
    ['bg', 'fg'].forEach(function (k) {
      var c = ctx[k];
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, canvases[k].width, canvases[k].height);
      c.setTransform(staticScale, 0, 0, staticScale, 0, 0);
    });
    XV.scene.drawBackground(ctx.bg, state);
    XV.scene.drawForeground(ctx.fg, state);
  }

  function build() {
    state = buildState(today());
    XV.scene.computeGeometry();
    layout();
    drawStatic();
    // Bildene i lukene lastes i bakgrunnen; da tegnes det statiske laget én gang til.
    XV.scene.loadPhotos(state, drawStatic);
    engine = new XV.Engine(state, Q);
    t = 0;
    var nums = state.newLuker.length ? state.newLuker : (state.day > 0 ? [state.day] : []);
    var titles = nums.map(function (n) { return 'luke ' + n + ': ' + XV.DAYS[n - 1].title; });
    stage.setAttribute('aria-label', 'Julekalender – ' + (titles.length ? titles.join(', ') : 'snart desember'));
    document.title = nums.length ? 'Julekalender – luke ' + nums.join(' og ') : 'Julekalender';
  }

  // ---------- Hovedløkke ----------
  var perf = { frames: 0, since: 0, warm: 0, slow: 0 };
  function frame(now) {
    window.requestAnimationFrame(frame);
    if (!lastFrame) { lastFrame = now; return; }
    var minDelta = 1000 / fpsCap - 2;
    if (now - lastFrame < minDelta) return;
    var dt = Math.min((now - lastFrame) / 1000, 0.1);
    lastFrame = now;
    t += dt;

    engine.update(t, dt);
    ['mid', 'top'].forEach(function (k) {
      var c = ctx[k];
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, canvases[k].width, canvases[k].height);
      c.setTransform(dynScale, 0, 0, dynScale, 0, 0);
      engine.draw(k, c);
    });

    monitor(now, dt);
  }

  // Automatisk kvalitet: går ned ett hakk dersom TV-en ikke klarer målfrekvensen.
  function monitor(now, dt) {
    perf.frames++;
    if (!perf.since) perf.since = now;
    var span = now - perf.since;
    if (span < 5000) return;
    var fps = perf.frames * 1000 / span;
    perf.frames = 0; perf.since = now; perf.warm++;
    if (debugEl) debugEl.textContent = state.key + ' · luke ' + state.day + (state.newLuker.length ? ' (ny: ' + state.newLuker.join('+') + ')' : '') + ' · advent ' + state.advent + ' · ' + qualityName + ' · ' + fps.toFixed(1) + ' fps (mål ' + fpsCap + ')';
    if (!auto || perf.warm < 2) return;
    if (fps < fpsCap * 0.78) perf.slow++; else perf.slow = 0;
    if (perf.slow >= 2) {
      perf.slow = 0;
      if (qualityName !== 'low') {
        qualityName = 'low'; Q = XV.QUALITY.low; fpsCap = Q.fps;
        rebuildKeepTime();
      } else if (fpsCap > 18) {
        fpsCap = 18;
      }
    }
  }

  function rebuildKeepTime() {
    var keep = t;
    build();
    t = keep;
    // Hopp over åpningsanimasjonen ved kvalitetsbytte
    engine.update(t, 0);
  }

  // ---------- Midnatt / datoskifte ----------
  function checkDate() {
    if (params.date) return;
    var key = XV.date.key(XV.date.osloToday(new Date()));
    if (state && key !== state.key) {
      stage.classList.add('fade');
      setTimeout(function () { build(); stage.classList.remove('fade'); }, 1600);
    }
  }

  // ---------- Små TV-hensyn ----------
  // Forsiktig "pixel shift" mot innbrenning på OLED: hele scenen flytter seg noen få piksler over tid.
  var driftA = 0;
  function drift() {
    driftA += 0.07;
    stage.style.transform = 'translate(' + (Math.cos(driftA) * 4).toFixed(1) + 'px,' + (Math.sin(driftA * 1.3) * 3).toFixed(1) + 'px)';
  }
  function wakeLock() {
    try {
      if (navigator.wakeLock && navigator.wakeLock.request) navigator.wakeLock.request('screen').catch(function () {});
    } catch (e) { /* ikke støttet */ }
  }

  var debugEl = null;
  if (params.debug) {
    debugEl = document.getElementById('debug');
    debugEl.hidden = false;
  }

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { layout(); drawStatic(); }, 250);
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { lastFrame = 0; wakeLock(); checkDate(); }
  });

  build();
  setInterval(checkDate, 15000);
  setInterval(drift, 60000);
  wakeLock();
  window.requestAnimationFrame(frame);
  setTimeout(function () { stage.classList.add('ready'); }, 50);

  // Gjør tilstanden tilgjengelig for feilsøking i konsollen
  XV.debug = { state: function () { return state; }, engine: function () { return engine; } };
})(window.XV);
