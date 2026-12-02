/*
 * scene.js – den statiske delen av verdenen.
 * Tegnes én gang per dag (og ved endring av skjermstørrelse) til to lag:
 *   bg: himmel, fjell, hus med luker, juletreet, bakken
 *   fg: forgrunnsobjekter (akebakke, snømann, pepperkakehus, fabrikk, hytte …)
 * Alt som beveger seg tegnes i features.js på egne lag mellom/over disse.
 */
(function (XV) {
  'use strict';
  var U = XV.util, A = XV.art, P = XV.PALETTE, L = XV.LAYOUT, TAU = U.TAU;
  var poly = A.poly, circle = A.circle, ellipse = A.ellipse, line = A.line;

  var G = XV.geo = {};
  var FONT = '"Trebuchet MS", "Segoe UI", "Samsung Sans", "Tizen Sans", Verdana, sans-serif';
  /** Størrelsen illustrasjonene i icons.js er tegnet for. */
  var ICON = 88;
  /** Nummerskiltet på lukkede luker (brukes også av åpningsanimasjonen). */
  var BADGE = { r: 32, font1: 40, font2: 35 };

  // ---------------------------------------------------------------
  // Bilder i lukene (DAYS[].photo). Lastes bare for åpne luker, og
  // bakgrunnslaget tegnes én gang til når de er klare.
  // ---------------------------------------------------------------
  var photos = {};
  function photoReady(src) {
    var p = photos[src];
    return p && p.ok ? p.img : null;
  }
  function loadPhotos(st, done) {
    var pending = 0, changed = false;
    XV.DAYS.forEach(function (d) {
      if (!d.photo || d.day > st.openCount || photos[d.photo]) return;
      var img = new Image(), rec = { img: img, ok: false };
      photos[d.photo] = rec;
      pending++;
      img.onload = function () { rec.ok = true; changed = true; finish(); };
      img.onerror = function () { finish(); }; // da vises illustrasjonen i stedet
      img.src = d.photo;
    });
    function finish() { if (--pending === 0 && changed) done(); }
  }

  // ---------------------------------------------------------------
  // Geometri som både statiske og levende lag trenger
  // ---------------------------------------------------------------
  function computeGeometry() {
    var d = L.houseDepth, k = 0.55, base = L.houseBase, w = L.win;
    G.houses = []; G.windows = []; G.chimneys = [];
    L.houses.forEach(function (h, i) {
      var top = base - h.h, cx = h.x + h.w / 2, apex = top - L.roofH;
      var eaveY = top + 6;
      var ex = h.side > 0 ? h.x + h.w + 12 : h.x - 12;
      var f = h.chimney;
      var px = cx + (ex - cx) * f + h.side * d * 0.5;
      var py = apex + (eaveY - apex) * f - d * k * 0.5;
      var margin = (h.w - 2 * w.size) / 3;
      var hg = {
        i: i, def: h, x: h.x, w: h.w, top: top, base: base, cx: cx, apex: apex, eaveY: eaveY,
        lx: h.x - 12, rx: h.x + h.w + 12, side: h.side, d: d, k: k,
        chimney: { x: px, y: py - 40 },
        door: { x: cx - 22, y: base - 64, w: 44, h: 64 },
        attic: { x: cx, y: top - 40, r: 15 }
      };
      G.houses.push(hg);
      G.chimneys.push({ x: px, y: py - 42 });
      for (var r = 0; r < 2; r++) {
        for (var c = 0; c < 2; c++) {
          G.windows.push({
            n: i * 4 + r * 2 + c + 1, house: i,
            x: h.x + margin + c * (w.size + margin),
            y: top + w.top + r * (w.size + margin),
            w: w.size, h: w.size
          });
        }
      }
    });

    // Juletreet: fem lag, fra toppen og ned
    var tx = L.tree.x;
    G.tree = {
      x: tx, base: L.tree.base,
      // (fjerde lag er litt smalere så det ikke dekker lukene i hus 3 og 4)
      tiers: [[298, 405, 66], [352, 485, 98], [420, 572, 124], [498, 662, 140], [584, 756, 176]],
      top: 298
    };

    // Forgrunnsobjekter
    var cab = L.cabin;
    G.cabin = {
      x: cab.x, y: cab.y, w: cab.w, h: cab.h,
      win: { x: cab.x + 30, y: cab.y - 146, w: 176, h: 104 },
      chimney: { x: cab.x + cab.w - 52, y: cab.y - cab.h - 92 }
    };
    var cw = G.cabin.win;
    G.cabin.fire = { x: cw.x + 52, y: cw.y + cw.h - 14 };
    G.cabin.candles = [];
    for (var ci = 0; ci < 4; ci++) G.cabin.candles.push({ x: cw.x + 104 + ci * 18, y: cw.y + cw.h - 2 });

    var fa = L.factory;
    G.factory = {
      x: fa.x, y: fa.y, w: fa.w, h: fa.h,
      gear: { x: fa.x + 66, y: fa.y - fa.h + 52 },
      belt: { x0: fa.x + 34, x1: fa.x + fa.w - 56, y: fa.y - 14 },
      hatch: { x: fa.x + fa.w - 62, y: fa.y - 58, w: 44, h: 50 },
      chimneys: [{ x: fa.x + 30, y: fa.y - fa.h - 92 }, { x: fa.x + fa.w - 34, y: fa.y - fa.h - 64 }]
    };
    var gb = L.gingerbread;
    G.gingerbread = { x: gb.x, y: gb.y, w: gb.w, door: { x: gb.x, y: gb.y } };
    G.feeder = { x: L.feeder.x, y: L.feeder.y, trayY: L.feeder.y - 150, x0: L.feeder.x - 40, x1: L.feeder.x + 40 };
    G.snowman = { x: L.snowman.x, y: L.snowman.y, s: 0.92 };

    // Akebakken – en kvadratisk bezier fra toppen og ned mot høyre.
    G.hill = {
      p0: [70, 872], p1: [250, 880], p2: [470, 1030],
      at: function (t) {
        var a = this.p0, b = this.p1, c = this.p2, it = 1 - t;
        return [
          it * it * a[0] + 2 * it * t * b[0] + t * t * c[0],
          it * it * a[1] + 2 * it * t * b[1] + t * t * c[1]
        ];
      }
    };
  }

  // ---------------------------------------------------------------
  // Bakgrunnslaget
  // ---------------------------------------------------------------
  function drawSky(ctx, st) {
    var g = ctx.createLinearGradient(0, 0, 0, 640);
    g.addColorStop(0, P.skyTop);
    g.addColorStop(0.55, P.skyMid);
    g.addColorStop(1, P.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, XV.W, 700);

    var rnd = U.seeded(1224);
    var n = XV.PROGRESSION.stars(st.day);
    G.stars = [];
    if (st.has('starryNight')) {
      // Melkeveien: et svakt, skrått bånd av lys
      for (var m = 0; m < 26; m++) {
        var mt = m / 25;
        U.glow(ctx, 120 + mt * 1600, 40 + mt * 260 + Math.sin(mt * 6) * 30, 120, '#7f8fd8', 0.13);
      }
      for (var mm = 0; mm < 420; mm++) {
        var tt = rnd();
        var mx = 120 + tt * 1600 + (rnd() - 0.5) * 220;
        var my = 40 + tt * 260 + (rnd() - 0.5) * 120;
        ctx.fillStyle = 'rgba(230,236,255,' + (0.25 + rnd() * 0.45) + ')';
        ctx.fillRect(mx, my, 1.6, 1.6);
      }
    }
    for (var i = 0; i < n; i++) {
      var x = rnd() * XV.W, y = rnd() * 440 * (0.35 + 0.65 * rnd());
      var r = 0.8 + rnd() * rnd() * 2.6;
      var dm = Math.hypot(x - L.moon.x, y - L.moon.y);
      if (dm < 90) continue;
      ctx.fillStyle = 'rgba(255,250,235,' + (0.45 + rnd() * 0.55) + ')';
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      G.stars.push({ x: x, y: y, r: r });
    }

    // Månen
    var mo = L.moon;
    U.glow(ctx, mo.x, mo.y, mo.r * 4.2, '#fff1c4', 0.32);
    circle(ctx, mo.x, mo.y, mo.r, '#fff4d4');
    circle(ctx, mo.x + 14, mo.y - 10, 9, 'rgba(220,205,160,0.45)');
    circle(ctx, mo.x - 16, mo.y + 12, 12, 'rgba(220,205,160,0.35)');
    circle(ctx, mo.x + 8, mo.y + 22, 6, 'rgba(220,205,160,0.4)');
  }

  function drawMountains(ctx, st) {
    var snow = XV.PROGRESSION.snowDepth(st.day);
    /*
     * Hver fjelltopp er en trekant delt i en lys venstreside og en mørk høyreside,
     * med en snøhette som har taggete underkant – klassisk low-poly.
     */
    function range(peaks, baseY, cl, cd, capL, capD, capFrac) {
      var cf = capFrac * (0.7 + snow * 0.3);
      peaks.forEach(function (pk, i) {
        var x = pk[0], top = baseY - pk[1], hw = pk[2], ridge = x + pk[3];
        var lx = x - hw, rx = x + hw;
        poly(ctx, [lx, baseY, x, top, ridge, baseY], cl);
        poly(ctx, [ridge, baseY, x, top, rx, baseY], cd);
        // Snøhette: følger toppen ned et stykke, med tagger i nedkant
        var yL = U.lerp(top, baseY, cf), yM = U.lerp(top, baseY, cf * 1.15);
        var xl = U.lerp(x, lx, cf), xm = U.lerp(x, ridge, cf * 1.15), xr = U.lerp(x, rx, cf);
        var j = 10 + U.hash(i * 3.3) * 10;
        poly(ctx, [x, top, xl, yL, U.lerp(xl, xm, 0.33), yL - j, U.lerp(xl, xm, 0.66), yM - 4, xm, yM], capL);
        poly(ctx, [x, top, xm, yM, U.lerp(xm, xr, 0.4), yL - j * 0.6, U.lerp(xm, xr, 0.75), yL + 6, xr, yL], capD);
      });
    }
    // [x, høyde, halvbredde, mønets forskyvning]
    range([[60, 250, 230, 30], [420, 300, 260, -40], [780, 230, 220, 20], [1120, 290, 250, 40], [1500, 250, 240, -30], [1850, 300, 250, 10]],
      600, '#4a5d96', '#34457c', '#dfe7f8', '#aebde2', 0.36);
    range([[-40, 150, 200, 20], [250, 170, 210, 30], [600, 130, 190, -20], [960, 175, 230, 10], [1330, 145, 200, -30], [1680, 165, 220, 20], [1990, 140, 200, 0]],
      640, '#3a4c82', '#2a3a6c', '#eef3fd', '#c3cfec', 0.3);

    // Lite kapell i det fjerne
    var cx = 1460, cy = 600;
    poly(ctx, [cx - 26, cy, cx + 26, cy, cx + 26, cy - 34, cx - 26, cy - 34], '#b9c4df');
    poly(ctx, [cx - 30, cy - 32, cx, cy - 54, cx + 30, cy - 32], '#e8eefb');
    poly(ctx, [cx - 8, cy - 34, cx + 8, cy - 34, cx + 8, cy - 70, cx - 8, cy - 70], '#c8d1ea');
    poly(ctx, [cx - 11, cy - 68, cx, cy - 96, cx + 11, cy - 68], '#e8eefb');
    ctx.fillStyle = st.has('houseLights') ? '#ffd36b' : '#596891';
    ctx.fillRect(cx - 4, cy - 26, 8, 12);
    ctx.fillRect(cx - 2.5, cy - 60, 5, 8);
    if (st.has('houseLights')) U.glow(ctx, cx, cy - 20, 26, '#ffc75a', 0.5);
  }

  function drawForestAndField(ctx, st) {
    var snow = XV.PROGRESSION.snowDepth(st.day);
    // Fjern snømark
    var g = ctx.createLinearGradient(0, 600, 0, 780);
    g.addColorStop(0, '#9fb0da'); g.addColorStop(1, '#cdd8f0');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(0, 640);
    for (var x = 0; x <= XV.W; x += 60) ctx.lineTo(x, 628 + Math.sin(x * 0.006) * 14 + Math.sin(x * 0.017) * 6);
    ctx.lineTo(XV.W, 800); ctx.lineTo(0, 800); ctx.closePath(); ctx.fill();

    // Skogbelte (små lavpoly-grantrær)
    var rnd = U.seeded(99);
    for (var i = 0; i < 90; i++) {
      var tx = rnd() * XV.W;
      var ty = 640 + Math.sin(tx * 0.006) * 14 + rnd() * 30;
      var th = 34 + rnd() * 40;
      A.pine(ctx, tx, ty, th, '#2b5a55', '#1f4444', snow);
    }
  }

  // ---------- Husene ----------
  function drawHouse(ctx, hg, st) {
    var h = hg.def, s = hg.side, d = hg.d, k = hg.k, dk = d * k;
    var snow = XV.PROGRESSION.snowDepth(st.day);
    var wall = h.wall, wallSide = U.shade(wall, -0.32);
    var top = hg.top, base = hg.base, cx = hg.cx, apex = hg.apex, eaveY = hg.eaveY;
    var near = s > 0 ? hg.rx : hg.lx, far = s > 0 ? hg.lx : hg.rx;
    var sx = s > 0 ? h.x + h.w : h.x;

    // Skygge på bakken
    ellipse(ctx, cx + s * 16, base + 4, h.w * 0.62, 14, 0, 'rgba(60,80,140,0.25)');

    // Sidevegg
    poly(ctx, [sx, base, sx + s * d, base - dk, sx + s * d, top - dk, sx, top], wallSide);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(Math.min(sx, sx + s * d), base - 10 - dk, d, 10 + dk);

    // Takflater (dekket av snø)
    var roofCol = h.roof;
    var snowA = 0.35 + snow * 0.65;
    poly(ctx, [cx, apex, far, eaveY, far + s * d, eaveY - dk, cx + s * d, apex - dk], roofCol);
    poly(ctx, [cx, apex, far, eaveY, far + s * d, eaveY - dk, cx + s * d, apex - dk], 'rgba(236,242,255,' + snowA + ')');
    poly(ctx, [cx, apex, near, eaveY, near + s * d, eaveY - dk, cx + s * d, apex - dk], roofCol);
    poly(ctx, [cx, apex, near, eaveY, near + s * d, eaveY - dk, cx + s * d, apex - dk], 'rgba(205,217,242,' + snowA + ')');
    // Takskjegg (tykkelse)
    poly(ctx, [near, eaveY, near + s * d, eaveY - dk, near + s * d, eaveY - dk + 7, near, eaveY + 7], U.shade(roofCol, -0.2));

    // Pipe
    var ch = hg.chimney;
    poly(ctx, [ch.x - 11, ch.y + 2, ch.x + 11, ch.y + 2, ch.x + 11, ch.y + 50, ch.x - 11, ch.y + 50], '#8e4b3c');
    poly(ctx, [ch.x + 3, ch.y + 2, ch.x + 11, ch.y + 2, ch.x + 11, ch.y + 50, ch.x + 3, ch.y + 50], '#6f3a2f');
    ctx.fillStyle = '#5c2f26'; ctx.fillRect(ch.x - 13, ch.y - 2, 26, 6);
    ellipse(ctx, ch.x, ch.y - 3, 13, 3 + snow * 3, 0, '#f3f6ff');

    // Gavl og frontvegg
    poly(ctx, [h.x, top, cx, apex + 4, h.x + h.w, top], U.shade(wall, -0.08));
    ctx.fillStyle = wall; ctx.fillRect(h.x, top, h.w, base - top);
    // Panelstriper
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    for (var px = h.x + 14; px < h.x + h.w; px += 28) ctx.fillRect(px, top, 2, base - top);
    // Hjørnebord
    var trim = h.wall === '#ebe2cf' ? '#c9bfa8' : '#f1e6cf';
    ctx.fillStyle = trim;
    ctx.fillRect(h.x - 2, top, 8, base - top); ctx.fillRect(h.x + h.w - 6, top, 8, base - top);
    // Grunnmur
    ctx.fillStyle = '#5c5f72'; ctx.fillRect(h.x - 2, base - 10, h.w + 4, 10);

    // Vindskier + snøkant
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hg.lx, eaveY + 2); ctx.lineTo(cx, apex); ctx.lineTo(hg.rx, eaveY + 2);
    ctx.lineWidth = 10; ctx.strokeStyle = U.shade(roofCol, -0.15); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hg.lx - 2, eaveY - 4); ctx.lineTo(cx, apex - 6); ctx.lineTo(hg.rx + 2, eaveY - 4);
    ctx.lineWidth = 4 + snow * 6; ctx.strokeStyle = '#f3f6ff'; ctx.stroke();
    // Istapper
    ctx.fillStyle = 'rgba(225,238,255,0.85)';
    for (var ic = 0; ic < 6; ic++) {
      var it = 0.1 + ic * 0.16, ixL = U.lerp(hg.lx, cx, it), iyL = U.lerp(eaveY, apex, it) + 6;
      var ixR = U.lerp(hg.rx, cx, it), iyR = U.lerp(eaveY, apex, it) + 6;
      var il = 6 + U.hash(ic + hg.i * 7) * 10 * snow;
      poly(ctx, [ixL - 2, iyL, ixL + 2, iyL, ixL, iyL + il]);
      ctx.fill();
      poly(ctx, [ixR - 2, iyR, ixR + 2, iyR, ixR, iyR + il]);
      ctx.fill();
    }

    // Loftsvindu
    var lit = st.has('houseLights');
    var at = hg.attic;
    circle(ctx, at.x, at.y, at.r + 4, trim);
    circle(ctx, at.x, at.y, at.r, lit ? '#ffd36b' : '#1d2850');
    if (lit) {
      U.glow(ctx, at.x, at.y, 46, '#ffc75a', 0.45);
      circle(ctx, at.x, at.y, at.r - 3, '#ffe9a8');
    }
    ctx.fillStyle = trim; ctx.fillRect(at.x - 1.5, at.y - at.r, 3, at.r * 2); ctx.fillRect(at.x - at.r, at.y - 1.5, at.r * 2, 3);

    // Dør
    var dr = hg.door;
    if (lit) U.glow(ctx, cx, base + 10, 80, '#ffc75a', 0.35);
    ctx.fillStyle = U.shade(trim, -0.1);
    A.rrect(ctx, dr.x - 4, dr.y - 4, dr.w + 8, dr.h + 4, 8); ctx.fill();
    ctx.fillStyle = '#6b3f25';
    A.rrect(ctx, dr.x, dr.y, dr.w, dr.h, 6); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(dr.x + dr.w / 2, dr.y + 4, dr.w / 2, dr.h - 4);
    ctx.fillStyle = '#563220'; ctx.fillRect(dr.x + 6, dr.y + 10, dr.w - 12, 2); ctx.fillRect(dr.x + 6, dr.y + 34, dr.w - 12, 2);
    circle(ctx, dr.x + dr.w - 9, dr.y + dr.h * 0.55, 2.6, P.gold);
    // Krans
    if (st.day >= XV.PROGRESSION.wreathDays[hg.i]) {
      ctx.lineWidth = 6; ctx.strokeStyle = '#2f6e4a';
      ctx.beginPath(); ctx.arc(cx, dr.y + 22, 10, 0, TAU); ctx.stroke();
      circle(ctx, cx - 6, dr.y + 16, 2, '#e33'); circle(ctx, cx + 7, dr.y + 26, 2, '#e33'); circle(ctx, cx + 4, dr.y + 13, 2, '#e33');
      poly(ctx, [cx, dr.y + 30, cx - 6, dr.y + 37, cx + 6, dr.y + 37], '#c8333a');
    }
    // Lykt ved døra
    var lx = cx + 32, ly = base - 48;
    ctx.fillStyle = '#2b2b33'; ctx.fillRect(lx - 6, ly - 14, 12, 18);
    ctx.fillStyle = lit ? '#ffe08a' : '#3e4766'; ctx.fillRect(lx - 4, ly - 11, 8, 12);
    if (lit) U.glow(ctx, lx, ly - 5, 34, '#ffc75a', 0.6);

    // Snøfonn langs husveggen
    ctx.fillStyle = '#f0f4fe';
    ctx.beginPath(); ctx.moveTo(h.x - 6, base + 2);
    for (var sxp = 0; sxp <= 10; sxp++) {
      var xx = h.x - 6 + sxp * (h.w + 12) / 10;
      if (xx > dr.x - 8 && xx < dr.x + dr.w + 8) { ctx.lineTo(xx, base); continue; }
      ctx.lineTo(xx, base - 4 - snow * 10 - U.hash(sxp + hg.i * 11) * 6 * snow);
    }
    ctx.lineTo(h.x + h.w + 6, base + 4); ctx.closePath(); ctx.fill();

    // Lysslynge (pærene – glitringen tegnes i stringLights)
    if (st.day >= XV.PROGRESSION.roofLightDays[hg.i] && st.day > 0) {
      var cols = ['#ff5a4f', '#ffd36b', '#5fd38a', '#6fb7ff'];
      ctx.lineWidth = 1.5; ctx.strokeStyle = '#2a2a33';
      ctx.beginPath();
      var nb = 9;
      var bulbs = [];
      for (var side = 0; side < 2; side++) {
        var ex = side === 0 ? hg.lx + 4 : hg.rx - 4;
        for (var b = 0; b <= nb; b++) {
          var t = b / nb;
          var bx = U.lerp(ex, cx, t), byy = U.lerp(eaveY + 8, apex + 10, t) + Math.sin(t * Math.PI * nb) * 3;
          if (side === 1 && b === nb) continue;
          if (b === 0) ctx.moveTo(bx, byy); else ctx.lineTo(bx, byy);
          bulbs.push([bx, byy + 3]);
        }
      }
      ctx.stroke();
      bulbs.forEach(function (bp, bi) {
        var col = cols[(bi + hg.i) % cols.length];
        circle(ctx, bp[0], bp[1], 3.6, col);
        G.bulbs.push({ x: bp[0], y: bp[1], c: col, p: U.hash(bi * 3.1 + hg.i * 17) * TAU, sp: 1.2 + U.hash(bi + hg.i) * 2.5 });
      });
    }
  }

  // ---------- Lukene ----------
  function drawWindow(ctx, win, st) {
    var x = win.x, y = win.y, w = win.w, h = win.h;
    var house = L.houses[win.house];
    var snow = XV.PROGRESSION.snowDepth(st.day);
    var open = win.n <= st.openCount;
    var trim = house.wall === '#ebe2cf' ? '#cfc4ab' : '#f3e7cd';
    var lit = st.has('houseLights');

    // Ramme
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 5, y - 3, w + 12, h + 12);
    ctx.fillStyle = trim; ctx.fillRect(x - 6, y - 6, w + 12, h + 12);

    if (open) {
      var info = XV.DAYS[win.n - 1];
      var photo = info.photo && photoReady(info.photo);
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
      if (photo) {
        // Dagens bilde (bok, film …) fyller hele luken
        ctx.drawImage(photo, x, y, w, h);
        // Litt dybde og et glassskjær, så det ser ut som det står inne i vinduet
        ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(20,16,30,0.28)';
        ctx.strokeRect(x, y, w, h);
        poly(ctx, [x + w * 0.52, y, x + w * 0.74, y, x + w * 0.28, y + h, x + w * 0.06, y + h], 'rgba(255,255,255,0.07)');
      } else {
        var g = ctx.createLinearGradient(0, y, 0, y + h);
        if (info.iconSky) {
          g.addColorStop(0, '#0f1d48'); g.addColorStop(1, '#2d4789');
        } else {
          g.addColorStop(0, '#fff0b8'); g.addColorStop(1, '#f5b555');
        }
        ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
        // Illustrasjonene er tegnet for 88×88 og skaleres til lukestørrelsen
        ctx.translate(x, y); ctx.scale(w / ICON, h / ICON);
        var icon = XV.icons[info.icon];
        if (icon) icon(ctx, ICON, ICON);
      }
      ctx.restore();
      // Små gardiner
      if (!info.iconSky && !photo) {
        poly(ctx, [x, y, x + 22, y, x, y + 38], 'rgba(200,51,58,0.85)');
        poly(ctx, [x + w, y, x + w - 22, y, x + w, y + 38], 'rgba(200,51,58,0.85)');
      }
      // Lite nummerskilt (nede i hjørnet på bilder, så det ikke dekker tittelen)
      var bx = x + 14, by = photo ? y + h - 14 : y + 14;
      circle(ctx, bx, by, 13, P.cream);
      ctx.lineWidth = 2; ctx.strokeStyle = '#7d1d24';
      ctx.beginPath(); ctx.arc(bx, by, 13, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#7d1d24';
      ctx.font = 'bold 16px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(win.n), bx, by + 1);
    } else {
      var sh = house.shutter, shD = U.shade(sh, -0.25);
      if (lit) { ctx.fillStyle = '#ffd36b'; ctx.fillRect(x, y, w, h); }
      else { ctx.fillStyle = '#1a2142'; ctx.fillRect(x, y, w, h); }
      var hw = w / 2;
      for (var s = 0; s < 2; s++) {
        var sx = x + s * (hw + 1.5);
        ctx.fillStyle = sh; ctx.fillRect(sx, y, hw - 1.5, h);
        ctx.fillStyle = shD;
        ctx.fillRect(sx + (hw - 1.5) / 3, y + 2, 1.5, h - 4);
        ctx.fillRect(sx + (hw - 1.5) * 2 / 3, y + 2, 1.5, h - 4);
        ctx.fillRect(sx + 3, y + 10, hw - 7.5, 4);
        ctx.fillRect(sx + 3, y + h - 14, hw - 7.5, 4);
      }
      // Nummerskilt
      var cx = x + w / 2, cy = y + h / 2;
      circle(ctx, cx + 1, cy + 2, BADGE.r, 'rgba(0,0,0,0.25)');
      circle(ctx, cx, cy, BADGE.r, P.cream);
      ctx.lineWidth = 3; ctx.strokeStyle = '#b89a6a';
      ctx.beginPath(); ctx.arc(cx, cy, BADGE.r - 4, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#7d1d24';
      ctx.font = 'bold ' + (win.n >= 10 ? BADGE.font2 : BADGE.font1) + 'px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(win.n), cx, cy + 2);
    }
    // Snø på vinduskarmen
    ctx.fillStyle = '#f3f6ff';
    A.rrect(ctx, x - 10, y + h + 3, w + 20, 5 + snow * 5, 4); ctx.fill();
  }

  // ---------- Juletreet ----------
  function drawTree(ctx, st) {
    var T = G.tree, x = T.x, snow = XV.PROGRESSION.snowDepth(st.day);
    ellipse(ctx, x, T.base + 4, 210, 22, 0, 'rgba(60,80,140,0.28)');
    ctx.fillStyle = '#5a3624'; ctx.fillRect(x - 17, T.base - 26, 34, 30);
    ctx.fillStyle = '#44281b'; ctx.fillRect(x, T.base - 26, 17, 30);
    var light = '#2f7d52', dark = '#1d5a3b';
    for (var i = T.tiers.length - 1; i >= 0; i--) drawTreeTier(ctx, x, T.tiers[i], light, dark, snow);
    // Snøhaug ved foten
    ctx.fillStyle = '#eef3fe';
    ctx.beginPath(); ctx.ellipse(x, T.base + 4, 120, 14, 0, Math.PI, TAU); ctx.fill();

    G.treeLights = [];
    if (st.has('treeDecorations')) drawTreeDecorations(ctx, st);
  }
  function drawTreeTier(ctx, x, tier, light, dark, snow) {
    var top = tier[0], bot = tier[1], hw = tier[2];
    poly(ctx, [x, top, x - hw, bot, x - hw * 0.55, bot - 9, x - hw * 0.15, bot + 2, x, bot - 4], light);
    poly(ctx, [x, top, x, bot - 4, x + hw * 0.25, bot + 2, x + hw * 0.6, bot - 9, x + hw, bot], dark);
    if (snow > 0) {
      var h = bot - top;
      poly(ctx, [x, top + 2, x - hw * 0.62, top + h * 0.62, x - hw * 0.5, top + h * 0.6, x - hw * 0.2, top + h * 0.34, x - 3, top + 14],
        'rgba(240,245,255,' + (0.5 + snow * 0.5) + ')');
      poly(ctx, [x + 3, top + 12, x + hw * 0.55, top + h * 0.6, x + hw * 0.7, top + h * 0.7, x + hw * 0.15, top + h * 0.22],
        'rgba(190,206,236,' + (0.4 + snow * 0.5) + ')');
      poly(ctx, [x - hw, bot, x - hw * 0.55, bot - 9, x - hw * 0.15, bot + 2, x - hw * 0.15, bot - 4 - snow * 4, x - hw * 0.55, bot - 13 - snow * 3, x - hw + 4, bot - 4],
        'rgba(240,245,255,0.9)');
    }
  }
  function drawTreeDecorations(ctx, st) {
    var T = G.tree, x = T.x, rnd = U.seeded(1414);
    // Girlandere
    ctx.lineWidth = 3; ctx.strokeStyle = '#f2c14e';
    for (var i = 1; i < T.tiers.length; i++) {
      var tr = T.tiers[i], y0 = U.lerp(tr[0], tr[1], 0.55), hw = tr[2] * 0.62;
      ctx.beginPath();
      ctx.moveTo(x - hw, y0 - 6);
      ctx.quadraticCurveTo(x, y0 + 26, x + hw, y0 - 12);
      ctx.stroke();
      // Lyspærer langs girlanderen
      for (var b = 0; b <= 7; b++) {
        var t = b / 7, it = 1 - t;
        var bx = it * it * (x - hw) + 2 * it * t * x + t * t * (x + hw);
        var by = it * it * (y0 - 6) + 2 * it * t * (y0 + 26) + t * t * (y0 - 12);
        var col = ['#ffe08a', '#ff6b5e', '#7fd6ff', '#ffe08a'][b % 4];
        circle(ctx, bx, by + 3, 3.4, col);
        G.treeLights.push({ x: bx, y: by + 3, c: col, p: rnd() * TAU, sp: 1 + rnd() * 2.5 });
      }
    }
    // Julekuler
    var cols = ['#c8333a', '#f2c14e', '#3d78c8', '#e6e9f5', '#c8333a', '#9b59b6'];
    for (var j = 0; j < 30; j++) {
      var ti = 1 + Math.floor(rnd() * (T.tiers.length - 1));
      var tier = T.tiers[ti];
      var fy = 0.35 + rnd() * 0.6;
      var yy = U.lerp(tier[0], tier[1], fy);
      var half = tier[2] * fy * 0.85;
      var xx = x + (rnd() * 2 - 1) * half;
      var c = cols[j % cols.length];
      ctx.fillStyle = '#c9a64a'; ctx.fillRect(xx - 1.5, yy - 9, 3, 3);
      circle(ctx, xx, yy, 6.5, c);
      circle(ctx, xx - 2, yy - 2, 2, 'rgba(255,255,255,0.7)');
    }
    // Stjerne på toppen
    U.glow(ctx, x, T.top - 8, 90, '#ffe08a', 0.6);
    A.star(ctx, x, T.top - 8, 32, '#f7c948', 0.45);
    A.star(ctx, x, T.top - 8, 18, '#fff2b0', 0.45);
    // Pynt på husene: små stjerner i loftsvinduene
  }

  function drawGround(ctx, st) {
    var snow = XV.PROGRESSION.snowDepth(st.day);
    var g = ctx.createLinearGradient(0, 760, 0, 1080);
    g.addColorStop(0, '#dfe7f8'); g.addColorStop(1, '#f2f5fd');
    ctx.fillStyle = g;
    ctx.fillRect(0, 760, XV.W, 320);
    // Veien gjennom landsbyen
    ctx.fillStyle = '#d0daf0';
    ctx.beginPath(); ctx.moveTo(0, 792);
    for (var x = 0; x <= XV.W; x += 80) ctx.lineTo(x, 790 + Math.sin(x * 0.01) * 3);
    for (var x2 = XV.W; x2 >= 0; x2 -= 80) ctx.lineTo(x2, 842 + Math.sin(x2 * 0.013) * 4);
    ctx.closePath(); ctx.fill();
    // Spor i snøen
    ctx.fillStyle = 'rgba(150,168,210,0.35)';
    var rnd = U.seeded(55);
    for (var i = 0; i < 70; i++) {
      var fx = rnd() * XV.W, fy = 800 + rnd() * 36;
      ellipse(ctx, fx, fy, 4, 2, 0, ctx.fillStyle);
    }
    // Lysskjær fra vinduer på bakken
    if (st.has('houseLights')) {
      G.houses.forEach(function (hg) { U.glow(ctx, hg.cx, hg.base + 30, 150, '#ffcf73', 0.22); });
    }
    // Små snøfonner
    var rnd2 = U.seeded(77);
    for (var j = 0; j < 14; j++) {
      var bx = rnd2() * XV.W, by = 860 + rnd2() * 180;
      ellipse(ctx, bx, by, 40 + rnd2() * 60, 6 + snow * 6, 0, 'rgba(255,255,255,0.55)');
      ellipse(ctx, bx + 6, by + 4, 40 + rnd2() * 40, 4, 0, 'rgba(170,188,225,0.25)');
    }
  }

  /** Gatelykter langs veien – tennes samtidig med lysene i husene. */
  function drawLamps(ctx, st) {
    var lit = st.has('houseLights');
    var snow = XV.PROGRESSION.snowDepth(st.day);
    [276, 836, 1084, 1644].forEach(function (x) {
      var base = 804, top = base - 104;
      A.shadow(ctx, x, base, 16, 0.25);
      if (lit) U.glow(ctx, x, base + 4, 90, '#ffcf73', 0.25);
      ctx.fillStyle = '#2b2f45';
      ctx.fillRect(x - 3, top, 6, base - top);
      ctx.fillRect(x - 8, base - 8, 16, 8);
      ctx.fillStyle = '#3a3f5a'; ctx.fillRect(x - 11, top - 2, 22, 4);
      poly(ctx, [x - 9, top - 2, x + 9, top - 2, x + 11, top - 28, x - 11, top - 28], lit ? '#ffe08a' : '#34406a');
      ctx.fillStyle = '#2b2f45'; ctx.fillRect(x - 1, top - 28, 2, 26);
      poly(ctx, [x - 15, top - 27, x + 15, top - 27, x, top - 40], '#2b2f45');
      poly(ctx, [x - 13, top - 30, x, top - 41 - snow * 3, x + 13, top - 30], '#f3f6ff');
      if (lit) U.glow(ctx, x, top - 15, 60, '#ffc75a', 0.55);
      // Liten rød sløyfe
      poly(ctx, [x, top + 16, x - 8, top + 10, x - 8, top + 22], '#c8333a');
      poly(ctx, [x, top + 16, x + 8, top + 10, x + 8, top + 22], '#c8333a');
    });
  }

  function drawGiftsUnderTree(ctx) {
    var x = G.tree.x, y = G.tree.base + 8;
    var gifts = [[-120, 34, 26, 0], [-84, 26, 36, 1], [-50, 40, 30, 2], [-12, 30, 22, 3], [24, 36, 34, 4], [62, 28, 26, 6], [98, 38, 30, 0], [132, 24, 20, 2]];
    gifts.forEach(function (g, i) {
      A.gift(ctx, x + g[0], y + (i % 2) * 6, g[1], g[2], A.GIFT_COLORS[g[3]], i % 3 === 0 ? '#f3f0e8' : P.gold);
    });
    // Ved dørene
    G.houses.forEach(function (hg, i) {
      var gx = hg.side > 0 ? hg.door.x - 26 : hg.door.x + hg.door.w + 26;
      A.gift(ctx, gx, hg.base + 6, 24, 22, A.GIFT_COLORS[(i + 2) % 7]);
      A.gift(ctx, gx + 12 * hg.side, hg.base + 12, 18, 14, A.GIFT_COLORS[(i + 4) % 7], '#f3f0e8');
    });
  }

  // ---------------------------------------------------------------
  // Forgrunnslaget
  // ---------------------------------------------------------------
  function drawHill(ctx, st) {
    var snow = XV.PROGRESSION.snowDepth(st.day);
    ctx.beginPath();
    ctx.moveTo(0, 1080); ctx.lineTo(0, 870);
    ctx.quadraticCurveTo(30, 858, 70, 862);
    ctx.quadraticCurveTo(250, 870, 470, 1020);
    ctx.lineTo(540, 1080); ctx.closePath();
    var g = ctx.createLinearGradient(0, 860, 0, 1080);
    g.addColorStop(0, '#f6f8ff'); g.addColorStop(1, '#d7e0f4');
    ctx.fillStyle = g; ctx.fill();
    // Fasett-skygge
    poly(ctx, [70, 862, 260, 900, 470, 1020, 360, 1080, 160, 1080], 'rgba(170,188,225,0.28)');
    // Akespor
    ctx.strokeStyle = 'rgba(160,178,220,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (var i = 0; i <= 20; i++) {
      var p = G.hill.at(i / 20);
      if (i === 0) ctx.moveTo(p[0], p[1] + 4); else ctx.lineTo(p[0], p[1] + 4);
    }
    ctx.stroke();
    A.pine(ctx, 26, 880, 110, '#2f7a4f', '#1d5538', snow);
    A.pine(ctx, 120, 1000, 80, '#2f7a4f', '#1d5538', snow);
  }

  function drawFeeder(ctx) {
    var f = G.feeder, x = f.x, y = f.y, ty = f.trayY;
    A.shadow(ctx, x, y, 28);
    ctx.fillStyle = '#6b4a2f'; ctx.fillRect(x - 4, ty, 8, y - ty);
    ctx.fillStyle = '#7a4a2c'; ctx.fillRect(x - 44, ty - 4, 88, 8);
    ctx.fillStyle = '#c9a86a'; ctx.fillRect(x - 40, ty - 8, 80, 4);
    ctx.fillStyle = '#55311d'; ctx.fillRect(x - 38, ty - 52, 5, 48); ctx.fillRect(x + 33, ty - 52, 5, 48);
    poly(ctx, [x - 52, ty - 46, x, ty - 74, x + 52, ty - 46], '#8e1f2a');
    poly(ctx, [x, ty - 74, x + 52, ty - 46, x, ty - 46], '#6e1820');
    poly(ctx, [x - 54, ty - 47, x, ty - 77, x + 54, ty - 47, x + 46, ty - 50, x, ty - 72, x - 46, ty - 50], '#f3f6ff');
    // Frø
    for (var i = 0; i < 12; i++) circle(ctx, x - 34 + i * 6, ty - 9, 1.5, '#a07a45');
    // Liten kornbånd-nek
    poly(ctx, [x + 4, ty - 4, x + 18, ty + 30, x - 10, ty + 30], '#e0b04a');
  }

  function drawGingerbread(ctx, st) {
    var gb = G.gingerbread, x = gb.x, y = gb.y, w = gb.w, h = w * 0.6;
    var lit = st.has('houseLights');
    A.shadow(ctx, x, y + 2, w * 0.7, 0.25);
    // Sidevegg (vi ser venstre side)
    poly(ctx, [x - w / 2, y, x - w / 2 - 18, y - 10, x - w / 2 - 18, y - h - 10, x - w / 2, y - h], '#8f4f22');
    ctx.fillStyle = '#b8692f'; ctx.fillRect(x - w / 2, y - h, w, h);
    ctx.fillStyle = '#a65d29'; ctx.fillRect(x, y - h, w / 2, h);
    // Tak
    var ry = y - h;
    poly(ctx, [x - w / 2 - 14, ry + 4, x, ry - 78, x + w / 2 + 14, ry + 4], '#8a4a20');
    poly(ctx, [x - w / 2 - 14, ry + 4, x, ry - 78, x - w / 2 - 30, ry - 6], '#7a3f1a');
    // Glasur langs takkanten
    ctx.fillStyle = '#ffffff';
    for (var i = 0; i <= 10; i++) {
      var t = i / 10;
      circle(ctx, U.lerp(x - w / 2 - 14, x, t), U.lerp(ry + 4, ry - 78, t), 6, '#fff');
      circle(ctx, U.lerp(x + w / 2 + 14, x, t), U.lerp(ry + 4, ry - 78, t), 6, '#fff');
    }
    var candy = ['#e8424a', '#3fb56a', '#f2c14e', '#5aa0e8'];
    for (var j = 0; j < 8; j++) {
      var tj = 0.12 + j * 0.1;
      circle(ctx, U.lerp(x - w / 2 - 6, x, tj), U.lerp(ry + 10, ry - 64, tj), 5, candy[j % 4]);
      circle(ctx, U.lerp(x + w / 2 + 6, x, tj), U.lerp(ry + 10, ry - 64, tj), 5, candy[(j + 2) % 4]);
    }
    // Sikksakk-glasur
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (var k = 0; k <= 12; k++) ctx.lineTo(x - w / 2 + k * w / 12, y - h + 8 + (k % 2) * 8);
    ctx.stroke();
    ctx.beginPath();
    for (var k2 = 0; k2 <= 12; k2++) ctx.lineTo(x - w / 2 + k2 * w / 12, y - 6 - (k2 % 2) * 6);
    ctx.stroke();
    // Vinduer
    [-44, 44].forEach(function (dx) {
      circle(ctx, x + dx, y - h * 0.55, 13, '#fff');
      circle(ctx, x + dx, y - h * 0.55, 10, lit ? '#ffd36b' : '#3a2a3a');
      ctx.fillStyle = '#fff'; ctx.fillRect(x + dx - 1, y - h * 0.55 - 10, 2, 20); ctx.fillRect(x + dx - 10, y - h * 0.55 - 1, 20, 2);
      if (lit) U.glow(ctx, x + dx, y - h * 0.55, 30, '#ffc75a', 0.4);
    });
    // Åpen dør med varmt lys
    U.glow(ctx, x, y - 20, 60, '#ffc75a', 0.55);
    ctx.fillStyle = '#ffd98a';
    A.rrect(ctx, x - 17, y - 50, 34, 50, 14); ctx.fill();
    poly(ctx, [x - 17, y - 36, x - 30, y - 44, x - 30, y + 2, x - 17, y], '#6e3a1a');
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    A.rrect(ctx, x - 17, y - 50, 34, 50, 14); ctx.stroke();
    // Sukkerstenger
    [-w / 2 - 34, w / 2 + 22].forEach(function (dx) {
      ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + dx, y); ctx.lineTo(x + dx, y - 56); ctx.arc(x + dx + 8, y - 56, 8, Math.PI, 0); ctx.stroke();
      ctx.strokeStyle = '#e8424a'; ctx.lineWidth = 6; ctx.setLineDash([5, 6]);
      ctx.beginPath(); ctx.moveTo(x + dx, y); ctx.lineTo(x + dx, y - 56); ctx.arc(x + dx + 8, y - 56, 8, Math.PI, 0); ctx.stroke();
      ctx.setLineDash([]);
    });
    // Snø på mønet
    poly(ctx, [x - 20, ry - 66, x, ry - 84, x + 20, ry - 66, x, ry - 72], '#fff');
  }

  function drawFactory(ctx, st) {
    var F = G.factory, x = F.x, y = F.y, w = F.w, h = F.h;
    var up = st.has('workshop');
    var snow = XV.PROGRESSION.snowDepth(st.day);
    A.shadow(ctx, x + w / 2, y + 2, w * 0.6, 0.25);
    // Piper (stripete, som sukkerstenger)
    F.chimneys.forEach(function (c, i) {
      if (i === 1 && !up) return;
      var top = c.y, hgt = (y - h) - top + 4;
      ctx.fillStyle = '#f3efe6'; ctx.fillRect(c.x - 12, top, 24, hgt);
      ctx.fillStyle = '#c8333a';
      for (var s = 0; s < hgt; s += 16) ctx.fillRect(c.x - 12, top + s, 24, 8);
      ctx.fillStyle = '#3a2a2a'; ctx.fillRect(c.x - 15, top - 6, 30, 7);
      ellipse(ctx, c.x, top - 7, 15, 4, 0, '#f3f6ff');
    });
    // Vegg
    poly(ctx, [x, y, x - 20, y - 10, x - 20, y - h - 10, x, y - h], '#7c3029');
    ctx.fillStyle = '#a8453a'; ctx.fillRect(x, y - h, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (var by = y - h + 10; by < y; by += 14) ctx.fillRect(x, by, w, 2);
    // Sagtak med lysende glass
    var teeth = 3, tw = w / teeth;
    for (var t = 0; t < teeth; t++) {
      var tx = x + t * tw;
      poly(ctx, [tx, y - h, tx + tw, y - h, tx + tw, y - h - 34], '#5a3b44');
      poly(ctx, [tx + tw - 4, y - h - 2, tx + tw - 4, y - h - 30, tx + tw - 10, y - h - 2], '#ffd36b');
      poly(ctx, [tx + 4, y - h - 1, tx + tw - 12, y - h - 1, tx + tw - 12, y - h - 24], 'rgba(243,246,255,' + (0.5 + snow * 0.5) + ')');
    }
    // Rundt vindu (tannhjulet tegnes levende)
    var gr = F.gear;
    circle(ctx, gr.x, gr.y, 30, '#e8d9b8');
    circle(ctx, gr.x, gr.y, 25, '#ffcf6e');
    U.glow(ctx, gr.x, gr.y, 60, '#ffc75a', 0.4);
    // Vindu 2
    ctx.fillStyle = '#e8d9b8'; ctx.fillRect(x + 112, y - h + 26, 40, 40);
    ctx.fillStyle = '#ffd36b'; ctx.fillRect(x + 116, y - h + 30, 32, 32);
    ctx.fillStyle = '#e8d9b8'; ctx.fillRect(x + 131, y - h + 30, 2, 32); ctx.fillRect(x + 116, y - h + 45, 32, 2);
    // Luke der gavene kommer ut
    var hc = F.hatch;
    ctx.fillStyle = '#3a2420'; ctx.fillRect(hc.x, hc.y, hc.w, hc.h);
    ctx.fillStyle = '#5a3020'; ctx.fillRect(hc.x - 4, hc.y - 6, hc.w + 8, 6);
    U.glow(ctx, hc.x + hc.w / 2, hc.y + hc.h / 2, 40, '#ffb347', 0.35);
    // Transportbånd
    var bt = F.belt;
    ctx.fillStyle = '#3b3b46'; ctx.fillRect(bt.x0 - 6, bt.y, bt.x1 - bt.x0 + 60, 9);
    for (var r = bt.x0; r < bt.x1 + 50; r += 16) circle(ctx, r, bt.y + 9, 4, '#6b6b78');
    ctx.fillStyle = '#4a4a55'; ctx.fillRect(bt.x0 - 2, bt.y + 9, 4, 14); ctx.fillRect(bt.x1 + 40, bt.y + 9, 4, 14);
    // Kurv til venstre
    poly(ctx, [x + 4, y - 30, x + 34, y - 30, x + 30, y, x + 8, y], '#8a5a34');
    ctx.fillStyle = '#a06d43'; ctx.fillRect(x + 4, y - 32, 30, 4);
    // Skilt
    if (up) {
      ctx.fillStyle = '#2f6e4a'; A.rrect(ctx, x + w / 2 - 40, y - h - 70, 80, 34, 8); ctx.fill();
      ctx.strokeStyle = P.gold; ctx.lineWidth = 3; A.rrect(ctx, x + w / 2 - 40, y - h - 70, 80, 34, 8); ctx.stroke();
      A.star(ctx, x + w / 2, y - h - 53, 12, P.gold);
      A.gift(ctx, x + w / 2 - 24, y - h - 42, 14, 12, '#c8333a');
      A.gift(ctx, x + w / 2 + 24, y - h - 42, 14, 12, '#3d6a9e');
      ctx.fillStyle = '#3a2a2a'; ctx.fillRect(x + w / 2 - 30, y - h - 36, 4, 6); ctx.fillRect(x + w / 2 + 26, y - h - 36, 4, 6);
      // Lysslynge langs taket
      var cols = ['#ff5a4f', '#ffd36b', '#5fd38a', '#6fb7ff'];
      for (var bi = 0; bi < 14; bi++) {
        var bx = x + 6 + bi * (w - 12) / 13, byy = y - h + 6 + Math.sin(bi * 1.4) * 2;
        circle(ctx, bx, byy, 3.4, cols[bi % 4]);
        G.bulbs.push({ x: bx, y: byy, c: cols[bi % 4], p: bi * 1.7, sp: 2 + (bi % 3), fg: true });
      }
    } else {
      ctx.fillStyle = '#7a4a2c'; A.rrect(ctx, x + w / 2 - 26, y - h - 60, 52, 26, 6); ctx.fill();
      A.gift(ctx, x + w / 2, y - h - 38, 18, 14, '#c8333a');
      ctx.fillStyle = '#3a2a2a'; ctx.fillRect(x + w / 2 - 20, y - h - 36, 3, 4); ctx.fillRect(x + w / 2 + 17, y - h - 36, 3, 4);
    }
    // Snø langs taket
    ctx.fillStyle = '#f3f6ff';
    A.rrect(ctx, x - 22, y - h - 6, w + 26, 6 + snow * 4, 3); ctx.fill();
  }

  function drawCabin(ctx, st) {
    var C = G.cabin, x = C.x, y = C.y, w = C.w, h = C.h;
    var snow = XV.PROGRESSION.snowDepth(st.day);
    A.shadow(ctx, x + w / 2, y + 4, w * 0.62, 0.28);
    // Pipe (stein)
    var ch = C.chimney;
    ctx.fillStyle = '#7d7f90'; ctx.fillRect(ch.x - 16, ch.y, 32, 100);
    ctx.fillStyle = '#676979'; ctx.fillRect(ch.x + 2, ch.y, 14, 100);
    ellipse(ctx, ch.x, ch.y - 2, 18, 4 + snow * 2, 0, '#f3f6ff');
    // Sidevegg (venstre)
    poly(ctx, [x, y, x - 26, y - 14, x - 26, y - h - 14, x, y - h], '#55311d');
    // Tak
    var rt = y - h;
    poly(ctx, [x - 40, rt + 8, x + w + 16, rt + 8, x + w - 6, rt - 74, x - 12, rt - 74], '#4a2f22');
    poly(ctx, [x - 36, rt + 2, x + w + 12, rt + 2, x + w - 8, rt - 72, x - 10, rt - 72], 'rgba(238,243,255,' + (0.6 + snow * 0.4) + ')');
    poly(ctx, [x - 36, rt + 2, x + w + 12, rt + 2, x + w + 4, rt - 14, x - 28, rt - 14], 'rgba(200,214,240,0.7)');
    // Tømmervegg
    ctx.fillStyle = '#7a4a2c'; ctx.fillRect(x, y - h, w, h);
    for (var ly = y - h + 2; ly < y; ly += 17) {
      ctx.fillStyle = '#8c5734'; ctx.fillRect(x, ly, w, 12);
      ctx.fillStyle = '#5e3820'; ctx.fillRect(x, ly + 12, w, 3);
      circle(ctx, x - 2, ly + 7, 7, '#a06a42'); circle(ctx, x - 2, ly + 7, 3.5, '#7a4a2c');
    }
    // Det store vinduet: stue med peis og adventslys
    var W = C.win;
    ctx.fillStyle = '#4a2a18'; ctx.fillRect(W.x - 9, W.y - 9, W.w + 18, W.h + 18);
    var g = ctx.createLinearGradient(0, W.y, 0, W.y + W.h);
    g.addColorStop(0, '#6b3a2a'); g.addColorStop(1, '#a8603a');
    ctx.fillStyle = g; ctx.fillRect(W.x, W.y, W.w, W.h);
    // Bilde på veggen
    ctx.fillStyle = '#d9b46a'; ctx.fillRect(W.x + 116, W.y + 12, 38, 28);
    ctx.fillStyle = '#2f4a7a'; ctx.fillRect(W.x + 120, W.y + 16, 30, 20);
    poly(ctx, [W.x + 120, W.y + 36, W.x + 133, W.y + 22, W.x + 150, W.y + 36], '#e8eefb');
    // Peis
    var fx = C.fire.x, fy = C.fire.y;
    poly(ctx, [fx - 44, W.y + W.h, fx - 44, W.y + 30, fx + 44, W.y + 30, fx + 44, W.y + W.h], '#8d8a96');
    ctx.fillStyle = '#6f6c79';
    for (var s = 0; s < 5; s++) ctx.fillRect(fx - 44, W.y + 40 + s * 14, 88, 2);
    ctx.fillStyle = '#5a3a2a'; ctx.fillRect(fx - 52, W.y + 24, 104, 8);
    ctx.fillStyle = '#1e1214';
    ctx.beginPath(); ctx.moveTo(fx - 28, W.y + W.h); ctx.lineTo(fx - 28, W.y + 58);
    ctx.quadraticCurveTo(fx, W.y + 40, fx + 28, W.y + 58); ctx.lineTo(fx + 28, W.y + W.h); ctx.closePath(); ctx.fill();
    // Strømper på peishylla
    ['#c8333a', '#2f6e4a', '#f3f0e8'].forEach(function (c, i) {
      var sx = fx - 34 + i * 30;
      poly(ctx, [sx, W.y + 32, sx + 10, W.y + 32, sx + 10, W.y + 50, sx + 16, W.y + 54, sx + 14, W.y + 60, sx, W.y + 56], c);
    });
    // Ved
    ctx.fillStyle = '#6b3f25'; ctx.fillRect(fx - 20, fy - 2, 40, 7);
    // Vinduspost/karm
    ctx.fillStyle = '#4a2a18'; ctx.fillRect(W.x - 9, W.y + W.h - 2, W.w + 18, 8);
    // Adventsstake: grønn krans med fire lys (lysene tennes i features.js)
    var cs = C.candles;
    ctx.fillStyle = '#2f6e4a';
    A.rrect(ctx, cs[0].x - 12, cs[0].y - 8, cs[3].x - cs[0].x + 24, 10, 5); ctx.fill();
    for (var b = 0; b < 7; b++) circle(ctx, cs[0].x - 8 + b * 10, cs[0].y - 4, 2.2, '#e33');
    C.candleTops = [];
    for (var i = 0; i < 4; i++) {
      // Første lys har brent lengst – det blir kortest
      var burned = Math.max(0, st.advent - i - 1);
      var ch2 = 46 - burned * 7;
      ctx.fillStyle = '#f5f1e6'; ctx.fillRect(cs[i].x - 5, cs[i].y - 8 - ch2, 10, ch2);
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(cs[i].x + 1, cs[i].y - 8 - ch2, 4, ch2);
      ctx.fillStyle = '#2a1b1b'; ctx.fillRect(cs[i].x - 0.8, cs[i].y - 12 - ch2, 1.6, 4);
      C.candleTops.push({ x: cs[i].x, y: cs[i].y - 11 - ch2 });
    }
    // Snø på vinduskarmen utenfor
    ctx.fillStyle = '#f3f6ff';
    A.rrect(ctx, W.x - 16, W.y + W.h + 6, W.w + 32, 8 + snow * 4, 4); ctx.fill();
    // Dør
    var dx = x + w - 52;
    ctx.fillStyle = '#4a2a18'; ctx.fillRect(dx - 4, y - 96, 48, 96);
    ctx.fillStyle = '#6b3f25'; ctx.fillRect(dx, y - 92, 40, 92);
    circle(ctx, dx + 32, y - 46, 3, P.gold);
    ctx.lineWidth = 6; ctx.strokeStyle = '#2f6e4a';
    ctx.beginPath(); ctx.arc(dx + 20, y - 68, 11, 0, TAU); ctx.stroke();
    poly(ctx, [dx + 20, y - 58, dx + 14, y - 51, dx + 26, y - 51], '#c8333a');
    U.glow(ctx, dx + 20, y - 40, 70, '#ffc75a', 0.3);
    // Snøfonn
    ctx.fillStyle = '#f0f4fe';
    ctx.beginPath(); ctx.moveTo(x - 30, y + 6);
    for (var k = 0; k <= 12; k++) ctx.lineTo(x - 30 + k * (w + 40) / 12, y - 6 - snow * 10 - U.hash(k + 3) * 8);
    ctx.lineTo(x + w + 10, y + 6); ctx.closePath(); ctx.fill();
  }

  function drawPlaceholderPines(ctx, x, y, snow) {
    A.pine(ctx, x - 30, y, 90, '#2f7a4f', '#1d5538', snow);
    A.pine(ctx, x + 26, y + 10, 70, '#2f7a4f', '#1d5538', snow);
    ellipse(ctx, x, y + 8, 70, 10, 0, 'rgba(255,255,255,0.7)');
  }

  function drawFrontBanks(ctx, st) {
    var snow = XV.PROGRESSION.snowDepth(st.day);
    ctx.fillStyle = '#f5f8ff';
    ctx.beginPath(); ctx.moveTo(0, 1080);
    for (var x = 0; x <= XV.W; x += 40) {
      ctx.lineTo(x, 1072 - snow * 18 - (Math.sin(x * 0.011) * 0.5 + 0.5) * 16 * snow - U.hash(x) * 6);
    }
    ctx.lineTo(XV.W, 1080); ctx.closePath(); ctx.fill();
  }

  function drawTrack(ctx) {
    var y = L.trackY;
    ctx.fillStyle = '#6b4a2f';
    for (var x = 0; x < XV.W; x += 26) ctx.fillRect(x, y - 2, 14, 8);
    ctx.fillStyle = '#7d808f';
    ctx.fillRect(0, y - 4, XV.W, 3); ctx.fillRect(0, y + 3, XV.W, 3);
  }

  // ---------------------------------------------------------------
  // Offentlig API
  // ---------------------------------------------------------------
  XV.scene = {
    computeGeometry: computeGeometry,
    loadPhotos: loadPhotos,
    BADGE: BADGE,

    drawBackground: function (ctx, st) {
      G.bulbs = [];
      drawSky(ctx, st);
      drawMountains(ctx, st);
      drawForestAndField(ctx, st);
      drawGround(ctx, st);
      G.houses.forEach(function (hg) { drawHouse(ctx, hg, st); });
      G.windows.forEach(function (w) { drawWindow(ctx, w, st); });
      drawTree(ctx, st);
      drawLamps(ctx, st);
      if (st.has('giftPiles')) drawGiftsUnderTree(ctx);
    },

    drawForeground: function (ctx, st) {
      var snow = XV.PROGRESSION.snowDepth(st.day);
      drawHill(ctx, st);
      if (st.has('birdFeeder')) drawFeeder(ctx);
      if (st.has('snowman')) A.snowman(ctx, G.snowman.x, G.snowman.y, G.snowman.s);
      else drawPlaceholderPines(ctx, G.snowman.x + 10, G.snowman.y, snow);
      if (st.has('gingerbread')) drawGingerbread(ctx, st);
      else drawPlaceholderPines(ctx, G.gingerbread.x, G.gingerbread.y, snow);
      if (st.has('giftFactory')) drawFactory(ctx, st);
      else drawPlaceholderPines(ctx, G.factory.x + G.factory.w / 2, G.factory.y, snow);
      drawCabin(ctx, st);
      if (st.has('giftPiles')) {
        A.gift(ctx, G.cabin.x - 40, G.cabin.y + 4, 34, 30, '#c8333a');
        A.gift(ctx, G.cabin.x - 8, G.cabin.y + 8, 26, 20, '#2f7a4f', '#f3f0e8');
        A.gift(ctx, G.snowman.x + 70, G.snowman.y + 6, 30, 26, '#3d6a9e');
        A.gift(ctx, G.snowman.x + 96, G.snowman.y + 10, 22, 18, '#e0a945', '#c8333a');
        A.gift(ctx, 250, 1048, 32, 28, '#8b4a9c');
        A.gift(ctx, 1560, 1050, 30, 24, '#c8333a', '#f3f0e8');
      }
      if (st.has('christmasEve')) {
        // Julenissen har lagt igjen en stor gavehaug der sleden sto i går
        var gx = 960, gy = 1012;
        A.shadow(ctx, gx, gy + 2, 130, 0.25);
        U.glow(ctx, gx, gy - 40, 160, '#ffd36b', 0.25);
        [[-96, 0, 44, 36, 0], [-48, 6, 50, 44, 2], [6, 2, 56, 50, 1], [62, 6, 46, 38, 4], [108, 2, 36, 30, 3],
          [-70, -36, 34, 28, 6], [-20, -44, 40, 32, 5], [34, -48, 38, 34, 0], [84, -32, 30, 24, 2], [10, -84, 30, 26, 3]
        ].forEach(function (g, i) {
          A.gift(ctx, gx + g[0], gy + g[1], g[2], g[3], A.GIFT_COLORS[g[4]], i % 3 === 0 ? '#f3f0e8' : XV.PALETTE.gold);
        });
        A.star(ctx, gx + 10, gy - 128, 14, '#f7c948');
      }
      drawFrontBanks(ctx, st);
      if (st.has('train')) drawTrack(ctx);
    },

    FONT: FONT
  };
})(window.XV);
