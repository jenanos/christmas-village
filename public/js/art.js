/*
 * art.js – tegnebibliotek for figurer og bygninger.
 * Alle figurer tegnes med enkle, flate polygoner (low-poly-stil) og
 * gjenbrukes både i landsbyen og som illustrasjoner i lukene.
 *
 * Konvensjon: o.x/o.y = punktet der figuren står på bakken,
 * o.s = skala, o.flip = speilvend (figuren ser mot venstre).
 */
(function (XV) {
  'use strict';
  var U = XV.util, TAU = U.TAU, P = XV.PALETTE;
  var A = XV.art = {};

  // ---------- Primitiver ----------
  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.ellipse) {
    CanvasRenderingContext2D.prototype.ellipse = function (x, y, rx, ry, rot, a0, a1, ccw) {
      this.save(); this.translate(x, y); this.rotate(rot); this.scale(rx, ry);
      this.arc(0, 0, 1, a0, a1, ccw); this.restore();
    };
  }

  function poly(ctx, pts, fill) {
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function circle(ctx, x, y, r, fill) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = fill; ctx.fill();
  }
  function ellipse(ctx, x, y, rx, ry, rot, fill) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU); ctx.fillStyle = fill; ctx.fill();
  }
  function line(ctx, x1, y1, x2, y2, w, col) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.stroke();
  }
  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  function starPath(ctx, x, y, r, inner, n, rot) {
    ctx.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var a = (rot || -Math.PI / 2) + i * Math.PI / n;
      var rr = i % 2 === 0 ? r : r * inner;
      if (i === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
  }
  A.poly = poly; A.circle = circle; A.ellipse = ellipse; A.line = line; A.rrect = rrect; A.starPath = starPath;

  A.star = function (ctx, x, y, r, fill, inner, n) {
    starPath(ctx, x, y, r, inner || 0.45, n || 5);
    ctx.fillStyle = fill; ctx.fill();
  };

  /** Liten glitrestjerne (fire tagger). */
  A.sparkle = function (ctx, x, y, r, col, alpha) {
    if (alpha <= 0.01) return;
    var a0 = ctx.globalAlpha;
    ctx.globalAlpha = a0 * alpha;
    starPath(ctx, x, y, r, 0.22, 4, 0);
    ctx.fillStyle = col || '#fffbe6'; ctx.fill();
    ctx.globalAlpha = a0;
  };

  /** Flakkende flamme. size ≈ høyde. */
  A.flame = function (ctx, x, y, size, t, seed) {
    var n = U.noise(t * 7 + (seed || 0) * 13.7);
    var n2 = U.noise(t * 11 + (seed || 0) * 3.1 + 40);
    var h = size * (0.82 + n * 0.3);
    var lean = (n2 - 0.5) * size * 0.35;
    var w = size * 0.32;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - w, y - h * 0.35, x + lean, y - h);
    ctx.quadraticCurveTo(x + w, y - h * 0.35, x, y);
    ctx.fillStyle = '#ffb53b'; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y - 1);
    ctx.quadraticCurveTo(x - w * 0.5, y - h * 0.3, x + lean * 0.6, y - h * 0.68);
    ctx.quadraticCurveTo(x + w * 0.5, y - h * 0.3, x, y - 1);
    ctx.fillStyle = '#fff4c2'; ctx.fill();
  };

  /** Skygge på snøen under en figur. */
  A.shadow = function (ctx, x, y, rx, alpha) {
    ellipse(ctx, x, y, rx, rx * 0.22, 0, 'rgba(70,90,150,' + (alpha || 0.22) + ')');
  };

  // ---------- Gave ----------
  A.gift = function (ctx, x, y, w, h, color, ribbon) {
    ribbon = ribbon || P.gold;
    var x0 = x - w / 2, y0 = y - h;
    ctx.fillStyle = color; ctx.fillRect(x0, y0, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x, y0, w / 2, h);
    ctx.fillStyle = U.shade(color, 0.15); ctx.fillRect(x0 - 2, y0 - 5, w + 4, 6);
    ctx.fillStyle = ribbon;
    var rw = Math.max(2.5, w * 0.14);
    ctx.fillRect(x - rw / 2, y0 - 5, rw, h + 5);
    ctx.fillRect(x0 - 2, y0 - 3, w + 4, Math.max(2, rw * 0.6));
    var b = Math.max(4, w * 0.22);
    poly(ctx, [x, y0 - 5, x - b, y0 - 5 - b * 0.8, x - b * 0.9, y0 - 3], ribbon);
    poly(ctx, [x, y0 - 5, x + b, y0 - 5 - b * 0.8, x + b * 0.9, y0 - 3], ribbon);
  };
  A.GIFT_COLORS = ['#c8333a', '#2f7a4f', '#3d6a9e', '#e0a945', '#8b4a9c', '#f3f0e8', '#d9534f'];

  // ---------- Nisse ----------
  /**
   * o.pose: 'idle' | 'walk' | 'wave' | 'cheer' | 'throw' | 'hold' | 'pull' |
   *         'carry' | 'brush' | 'hammer' | 'sit'
   * o.phase: gangsyklus 0–1, o.t: tid (for vinking osv.), o.k: posefremdrift 0–1
   */
  A.elf = function (ctx, o) {
    var s = o.s || 1, t = o.t || 0, pose = o.pose || 'idle';
    var walking = pose === 'walk' || pose === 'pull' || o.walk;
    var ph = (o.phase || 0) * TAU;
    var coat = o.coat || '#c8333a', hat = o.hat || '#d63b3f';
    var coatDark = U.shade(coat, -0.25), hatDark = U.shade(hat, -0.22);
    var pants = o.pants || '#4b536d', mitt = o.mitt || '#2f6e4a';
    var sw = walking ? Math.sin(ph) : 0;
    var by = walking ? -Math.abs(Math.cos(ph)) * 2 : 0;
    if (pose === 'hammer' || pose === 'cheer') by += -Math.abs(Math.sin(t * 6)) * 1.5;

    ctx.save();
    ctx.translate(o.x || 0, o.y || 0);
    ctx.scale(o.flip ? -s : s, s);
    if (o.rot) ctx.rotate(o.rot);

    // Bein
    if (pose === 'sit') {
      poly(ctx, [-6, -18, 6, -18, 16, -10, 16, -4, 2, -6, -6, -8], pants);
      ellipse(ctx, 18, -6, 5, 3.2, 0, '#2b1d1a');
    } else {
      var legs = [[-5, -sw * 5], [5, sw * 5]];
      for (var i = 0; i < 2; i++) {
        var hx = legs[i][0], off = legs[i][1];
        poly(ctx, [hx - 3, by - 17, hx + 3, by - 17, hx + 3 + off, -3, hx - 3 + off, -3], pants);
        ellipse(ctx, hx + off + 2, -2.6, 5, 3, 0, '#2b1d1a');
      }
    }

    // Armposisjoner
    var shY = by - 35;
    var back = [-8 - sw * 4, by - 20], front = [8 + sw * 4, by - 20];
    if (pose === 'wave') {
      var a = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * 9));
      front = [6 + Math.sin(a) * 16, shY - Math.cos(a) * 16];
    } else if (pose === 'cheer') {
      var c = Math.sin(t * 8) * 2;
      back = [-13, shY - 15 + c]; front = [13, shY - 15 - c];
    } else if (pose === 'throw') {
      var k = U.clamp(o.k || 0, 0, 1);
      var ang = U.lerp(-2.4, 0.9, U.easeIn(k));
      front = [6 + Math.sin(ang + Math.PI / 2) * 16, shY - Math.cos(ang + Math.PI / 2) * 16];
      back = [10, by - 27];
    } else if (pose === 'hold') {
      back = [12, by - 27]; front = [13, by - 26];
    } else if (pose === 'pull') {
      back = [-14, by - 24]; front = [-12, by - 23];
    } else if (pose === 'carry') {
      back = [10, by - 38]; front = [12, by - 37];
    } else if (pose === 'brush') {
      front = [12 + Math.sin(t * 8) * 5, by - 30]; back = [9, by - 24];
    } else if (pose === 'hammer') {
      var hm = Math.abs(Math.sin(t * 6));
      front = [10 + hm * 4, shY - 4 - hm * 12]; back = [9, by - 24];
    } else if (pose === 'sit') {
      back = [10, by - 26]; front = [12, by - 25];
    }

    // Bakre arm
    line(ctx, -5, shY, back[0], back[1], 5.5, coatDark);
    circle(ctx, back[0], back[1], 3.2, U.shade(mitt, -0.2));

    // Kropp
    poly(ctx, [-11.5, by - 13, 11.5, by - 13, 7.5, by - 40, -7.5, by - 40], coat);
    poly(ctx, [0.5, by - 13, 11.5, by - 13, 7.5, by - 40, 0.5, by - 40], coatDark);
    ctx.fillStyle = '#3a2618'; ctx.fillRect(-10.5, by - 21, 21, 3.5);
    ctx.fillStyle = P.gold; ctx.fillRect(-2, by - 21.5, 4, 4.5);

    // Hode
    circle(ctx, 0, by - 49, 10, '#f4cba6');
    if (o.beard) poly(ctx, [-8, by - 48, 10, by - 48, 4, by - 33, -3, by - 35], '#f4f1ea');
    circle(ctx, 3.5, by - 46, 2.4, 'rgba(230,110,110,0.45)');
    circle(ctx, 4, by - 51, 1.4, '#2a1b1b');
    circle(ctx, 9, by - 47.5, 2.5, '#e8957a');

    // Lue (nissens røde topplue som henger bakover)
    var flop = walking ? Math.sin(ph * 2) * 1.5 : Math.sin(t * 2) * 0.8;
    poly(ctx, [-11.5, by - 53, 11.5, by - 53, 3, by - 66, -10 + flop, by - 79], hat);
    poly(ctx, [0, by - 53, 11.5, by - 53, 3, by - 66], hatDark);
    ctx.fillStyle = U.shade(hat, -0.35); ctx.fillRect(-11.5, by - 55, 23, 3);
    circle(ctx, -10.5 + flop, by - 79, 3.6, '#f5f1e8');

    // Fremre arm
    line(ctx, 5, shY, front[0], front[1], 5.5, coat);
    circle(ctx, front[0], front[1], 3.3, mitt);
    if (pose === 'hammer') {
      line(ctx, front[0], front[1], front[0] + 9, front[1] - 6, 2.5, '#7a4a2c');
      ctx.fillStyle = '#5a5f6e'; ctx.fillRect(front[0] + 6, front[1] - 11, 7, 6);
    }
    if (pose === 'brush') {
      ctx.fillStyle = '#7a4a2c'; ctx.fillRect(front[0] + 1, front[1] - 3, 8, 5);
    }
    ctx.restore();
  };

  /** Julenissen selv – stående. */
  A.santa = function (ctx, o) {
    var s = o.s || 1, t = o.t || 0, pose = o.pose || 'idle';
    var ph = (o.phase || 0) * TAU, walking = pose === 'walk';
    var sw = walking ? Math.sin(ph) : 0;
    var by = walking ? -Math.abs(Math.cos(ph)) * 2 : 0;
    ctx.save();
    ctx.translate(o.x || 0, o.y || 0);
    ctx.scale(o.flip ? -s : s, s);
    // Støvler
    ellipse(ctx, -6 - sw * 4, -3, 7, 4, 0, '#1f1a1d');
    ellipse(ctx, 8 + sw * 4, -3, 7, 4, 0, '#1f1a1d');
    poly(ctx, [-10, -5, -2, -5, -2, -18, -10, -18], '#1f1a1d');
    poly(ctx, [3, -5, 11, -5, 11, -18, 3, -18], '#1f1a1d');
    // Arm bak
    var shY = by - 50;
    var front = [14 + sw * 4, by - 30];
    if (pose === 'wave') {
      var a = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * 7));
      front = [8 + Math.sin(a) * 22, shY - Math.cos(a) * 22];
    } else if (pose === 'list') {
      front = [16, by - 40];
    }
    line(ctx, -8, shY, -16 - sw * 3, by - 30, 8, '#9e2228');
    circle(ctx, -16 - sw * 3, by - 30, 4.4, '#1f1a1d');
    // Frakk
    poly(ctx, [-18, by - 16, 18, by - 16, 13, by - 56, -13, by - 56], '#c8262e');
    poly(ctx, [0, by - 16, 18, by - 16, 13, by - 56, 0, by - 56], '#a11f27');
    ctx.fillStyle = '#f5f1ea'; ctx.fillRect(-18, by - 20, 36, 6);
    ctx.fillRect(-2.5, by - 56, 5, 38);
    ctx.fillStyle = '#1f1a1d'; ctx.fillRect(-16, by - 34, 32, 5);
    ctx.fillStyle = P.gold; ctx.fillRect(-3.5, by - 35, 7, 7);
    // Hode
    circle(ctx, 0, by - 66, 12.5, '#f4cba6');
    poly(ctx, [-12, by - 66, 13, by - 66, 9, by - 50, 0, by - 42, -9, by - 50], '#f7f4ee');
    poly(ctx, [-4, by - 61, 10, by - 61, 3, by - 57], '#f7f4ee');
    circle(ctx, 6, by - 68, 1.6, '#2a1b1b');
    circle(ctx, 11, by - 64, 3, '#e8957a');
    circle(ctx, 4, by - 63, 2.6, 'rgba(230,110,110,0.5)');
    // Lue
    poly(ctx, [-13, by - 72, 13, by - 72, 2, by - 88, -14, by - 92], '#c8262e');
    ctx.fillStyle = '#f5f1ea'; rrect(ctx, -14, by - 76, 28, 7, 3.5); ctx.fill();
    circle(ctx, -14, by - 92, 4.5, '#f5f1ea');
    // Fremre arm
    line(ctx, 8, shY, front[0], front[1], 8, '#c8262e');
    circle(ctx, front[0], front[1], 4.4, '#1f1a1d');
    if (pose === 'list') {
      ctx.fillStyle = '#f7f0dc'; ctx.fillRect(front[0] + 2, front[1] - 10, 12, 22);
      ctx.fillStyle = '#b9ab88';
      for (var i = 0; i < 4; i++) ctx.fillRect(front[0] + 4, front[1] - 6 + i * 4.5, 8, 1.4);
    }
    ctx.restore();
  };

  /** Julenissen sittende (i sleden). Origo = setet. */
  A.santaSeated = function (ctx, x, y, s, t, wave) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    var shY = -38;
    poly(ctx, [-16, 0, 16, 0, 12, -42, -12, -42], '#c8262e');
    poly(ctx, [0, 0, 16, 0, 12, -42, 0, -42], '#a11f27');
    ctx.fillStyle = '#f5f1ea'; ctx.fillRect(-2.5, -42, 5, 40);
    circle(ctx, 0, -52, 12, '#f4cba6');
    poly(ctx, [-12, -52, 13, -52, 9, -37, 0, -30, -9, -37], '#f7f4ee');
    circle(ctx, 6, -54, 1.6, '#2a1b1b');
    circle(ctx, 11, -50, 3, '#e8957a');
    poly(ctx, [-13, -58, 13, -58, 2, -74, -16, -76], '#c8262e');
    ctx.fillStyle = '#f5f1ea'; rrect(ctx, -14, -62, 28, 7, 3.5); ctx.fill();
    circle(ctx, -16, -76, 4.5, '#f5f1ea');
    var hand;
    if (wave) {
      var a = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(t * 7));
      hand = [6 + Math.sin(a) * 20, shY - Math.cos(a) * 20];
    } else hand = [20, -24];
    line(ctx, 6, shY, hand[0], hand[1], 8, '#c8262e');
    circle(ctx, hand[0], hand[1], 4.4, '#1f1a1d');
    ctx.restore();
  };

  // ---------- Reinsdyr ----------
  /** o.walk, o.fly, o.phase, o.headDown (0–1), o.rudolph, o.harness */
  A.reindeer = function (ctx, o) {
    var s = o.s || 1, ph = (o.phase || 0) * TAU, t = o.t || 0;
    var fur = o.fur || '#93603c', furDark = U.shade(fur, -0.28), belly = '#d9b78e';
    var moving = o.walk || o.fly;
    ctx.save();
    ctx.translate(o.x || 0, o.y || 0);
    ctx.scale(o.flip ? -s : s, s);
    var bob = o.walk ? Math.sin(ph * 2) * 1.2 : (o.fly ? Math.sin(ph) * 2 : 0);
    ctx.translate(0, bob);

    function leg(x, phase, col, fly, front) {
      var a;
      if (fly) a = (front ? -1.05 : 1.0) + Math.sin(phase) * 0.25;
      else a = moving ? Math.sin(phase) * 0.42 : 0;
      ctx.save(); ctx.translate(x, -34); ctx.rotate(a);
      poly(ctx, [-3.6, 0, 3.6, 0, 2, 31, -2, 31], col);
      ctx.fillStyle = '#3a2a22'; ctx.fillRect(-2.6, 30, 5.2, 4);
      ctx.restore();
    }
    leg(-16, ph + Math.PI, furDark, o.fly, false);
    leg(23, ph, furDark, o.fly, true);

    // Hale og kropp
    poly(ctx, [-29, -49, -37, -54, -31, -43], '#f3ead8');
    poly(ctx, [-31, -41, -26, -55, -6, -58, 18, -57, 28, -50, 27, -36, 14, -31, -22, -31], fur);
    poly(ctx, [-26, -55, -6, -58, 18, -57, 22, -53, -4, -52, -24, -49], U.shade(fur, 0.12));
    poly(ctx, [-22, -31, 14, -31, 21, -37, -18, -38], belly);

    leg(-21, ph, fur, o.fly, false);
    leg(18, ph + Math.PI, fur, o.fly, true);

    if (o.harness) {
      poly(ctx, [-3, -57, 4, -57, 6, -31, -1, -31], '#b8373b');
      circle(ctx, 1.5, -34, 2.6, P.gold);
    }

    // Hals og hode
    var nod = o.walk ? Math.sin(ph * 2) * 0.06 : 0;
    ctx.save();
    ctx.translate(20, -50);
    ctx.rotate((o.headDown || 0) * 0.85 + nod + (o.fly ? -0.12 : 0));
    poly(ctx, [-7, 3, 6, -1, 16, -24, 8, -31, -3, -14], fur);
    poly(ctx, [6, -1, 16, -24, 12, -22, 3, 2], belly);
    if (o.harness) {
      poly(ctx, [-6, -2, 6, -6, 8, -1, -4, 4], '#b8373b');
      circle(ctx, 0, 3, 2.6, P.gold); circle(ctx, 6, 1, 2.6, P.gold);
    }
    poly(ctx, [6, -36, 18, -37, 30, -28, 29, -22, 21, -21, 9, -25], fur);
    poly(ctx, [18, -37, 30, -28, 29, -22, 21, -24], U.shade(fur, 0.1));
    poly(ctx, [8, -34, 0, -40, 9, -38], furDark);
    circle(ctx, 17, -31, 1.7, '#1f1410');
    if (o.rudolph) {
      U.glow(ctx, 30, -25, 14, '#ff4a3a', 0.6 + 0.3 * Math.sin(t * 4));
      circle(ctx, 30, -25, 3.8, '#ff3b30');
    } else {
      circle(ctx, 30, -25, 3.1, '#3b2620');
    }
    // Gevir
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#c4ab7a'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(15, -36); ctx.lineTo(16, -50); ctx.lineTo(12, -60);
    ctx.moveTo(16, -50); ctx.lineTo(23, -56);
    ctx.stroke();
    ctx.strokeStyle = '#e3cd9e'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(11, -36); ctx.lineTo(7, -48); ctx.lineTo(1, -58);
    ctx.moveTo(7, -48); ctx.lineTo(14, -56);
    ctx.moveTo(3, -55); ctx.lineTo(-3, -58);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  };

  // ---------- Hare ----------
  /** o.hop: 0–1 innenfor ett hopp (eller undefined når den sitter). */
  A.hare = function (ctx, o) {
    var s = o.s || 1, t = o.t || 0;
    var hopping = typeof o.hop === 'number';
    var st = hopping ? Math.sin(o.hop * Math.PI) : 0;
    ctx.save();
    ctx.translate(o.x || 0, o.y || 0);
    ctx.scale(o.flip ? -s : s, s);
    if (hopping) ctx.rotate((o.hop < 0.5 ? -0.25 : 0.2) * st);
    ellipse(ctx, -8 + st * -4, -3, 9 + st * 3, 3.5, 0, '#d6dceb');
    ellipse(ctx, -2, -13, 15 + st * 4, 10 - st * 2, 0, '#eef1f7');
    ellipse(ctx, 0, -9, 12, 5, 0, '#d5dcea');
    circle(ctx, -16 - st * 3, -15, 4.2, '#ffffff');
    ellipse(ctx, 10 + st * 5, -2.5, 4.5, 2.4, 0, '#dfe4ee');
    var tw = Math.sin(t * 3) > 0.92 ? 0.25 : 0;
    ellipse(ctx, 6, -34, 3.2, 10.5, -0.4 - tw, '#e6eaf3');
    ellipse(ctx, 10, -35, 3.2, 10.5, -0.12, '#f1f4fa');
    ellipse(ctx, 11.5, -44, 2.2, 2.8, -0.12, '#2b2b33');
    ellipse(ctx, 2.2, -43, 2.2, 2.8, -0.4 - tw, '#2b2b33');
    circle(ctx, 12, -22, 7.5, '#f3f5fa');
    circle(ctx, 15, -24, 1.6, '#2a1b1b');
    circle(ctx, 19, -20.5, 1.4, '#e39aa0');
    ctx.restore();
  };

  // ---------- Rev ----------
  A.fox = function (ctx, o) {
    var s = o.s || 1, ph = (o.phase || 0) * TAU;
    var run = !!o.run;
    var orange = '#e07a2e', dark = '#b65b1f', white = '#f8f1e7';
    ctx.save();
    ctx.translate(o.x || 0, o.y || 0);
    ctx.scale(o.flip ? -s : s, s);
    var bob = run ? Math.sin(ph * 2) * 1.5 : 0;
    ctx.translate(0, bob);
    function leg(x, phase, col) {
      var a = run ? Math.sin(phase) * 0.6 : 0;
      ctx.save(); ctx.translate(x, -16); ctx.rotate(a);
      poly(ctx, [-2.4, 0, 2.4, 0, 1.6, 15, -1.6, 15], col);
      ctx.restore();
    }
    leg(-14, ph + Math.PI, '#2a1e1a'); leg(14, ph, '#2a1e1a');
    // Hale
    var tw = run ? Math.sin(ph) * 3 : Math.sin((o.t || 0) * 2) * 2;
    ctx.beginPath();
    ctx.moveTo(-18, -24);
    ctx.quadraticCurveTo(-36, -38 + tw, -52, -26 + tw);
    ctx.quadraticCurveTo(-38, -16, -18, -17);
    ctx.closePath(); ctx.fillStyle = orange; ctx.fill();
    circle(ctx, -50, -27 + tw, 6, white);
    // Kropp
    poly(ctx, [-22, -28, 4, -31, 16, -29, 22, -22, 16, -14, -20, -15], orange);
    poly(ctx, [-22, -28, 4, -31, 16, -29, 10, -26, -18, -24], U.shade(orange, 0.12));
    poly(ctx, [0, -15, 16, -14, 21, -22, 6, -20], white);
    leg(-18, ph, '#2a1e1a'); leg(10, ph + Math.PI, '#2a1e1a');
    // Hode
    poly(ctx, [14, -26, 18, -38, 28, -40, 38, -29, 26, -21], orange);
    poly(ctx, [26, -21, 38, -29, 32, -25, 24, -24], white);
    poly(ctx, [18, -37, 19, -48, 25, -39], dark);
    poly(ctx, [23, -39, 27, -50, 30, -38], orange);
    circle(ctx, 38, -29, 2.2, '#1d1512');
    circle(ctx, 27, -33, 1.6, '#1d1512');
    ctx.restore();
  };

  // ---------- Fugler ----------
  var BIRDS = {
    bullfinch: { back: '#565b6c', belly: '#e2574c', cap: '#1f1f26' },
    tit: { back: '#6f9c5d', belly: '#f2d24b', cap: '#3f6fd1', cheek: '#ffffff' },
    sparrow: { back: '#8a6a4a', belly: '#dccbb0', cap: '#6b4a33' }
  };
  /** o.type, o.flap (vingevinkel 0–1 når den flyr), o.peck (0–1) */
  A.bird = function (ctx, o) {
    var c = BIRDS[o.type] || BIRDS.bullfinch, s = o.s || 1;
    var flying = typeof o.flap === 'number';
    ctx.save();
    ctx.translate(o.x || 0, o.y || 0);
    ctx.scale(o.flip ? -s : s, s);
    if (o.peck) { ctx.translate(0, -2); ctx.rotate(o.peck * 0.7); ctx.translate(0, 2); }
    poly(ctx, [-6, -8, -14, -11, -13, -5], U.shade(c.back, -0.15));
    ellipse(ctx, 0, -8, 8, 6.5, 0, c.back);
    ellipse(ctx, 2, -6, 6, 4.5, 0, c.belly);
    circle(ctx, 6, -14, 5, c.back);
    ctx.beginPath(); ctx.arc(6, -14, 5, Math.PI, TAU); ctx.fillStyle = c.cap; ctx.fill();
    if (c.cheek) circle(ctx, 7, -13, 2.4, c.cheek);
    circle(ctx, 8, -15, 1.1, '#151515');
    poly(ctx, [10.5, -15, 14, -13.5, 10.5, -12.3], '#2a2a2a');
    if (flying) {
      var f = Math.sin(o.flap * TAU);
      poly(ctx, [-4, -10, 6, -10, -3 - 4 * f, -10 - 14 * f], U.shade(c.back, -0.2));
    } else {
      ellipse(ctx, -2, -9, 5, 3.4, 0.2, U.shade(c.back, -0.2));
      line(ctx, -1, -2.5, -1, 0, 1.2, '#3b3030');
      line(ctx, 2, -2.5, 2.5, 0, 1.2, '#3b3030');
    }
    ctx.restore();
  };

  // ---------- Snømann ----------
  A.snowman = function (ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    A.shadow(ctx, 6, 0, 64, 0.25);
    var balls = [[-48, 50], [-122, 37], [-176, 27]];
    for (var i = 0; i < balls.length; i++) {
      var by = balls[i][0], r = balls[i][1];
      circle(ctx, 0, by, r, '#c9d5ee');
      ctx.save();
      ctx.beginPath(); ctx.arc(0, by, r, 0, TAU); ctx.clip();
      circle(ctx, -r * 0.16, by - r * 0.16, r * 0.92, '#f7f9ff');
      ctx.restore();
    }
    // Knapper, ansikt
    for (var b = 0; b < 3; b++) circle(ctx, 0, -138 + b * 15, 4, '#2b2b33');
    circle(ctx, -9, -182, 3.6, '#2b2b33'); circle(ctx, 8, -182, 3.6, '#2b2b33');
    for (var m = 0; m < 5; m++) {
      var ma = Math.PI * (0.2 + m * 0.15);
      circle(ctx, Math.cos(ma) * 11, -170 + Math.sin(ma) * 5, 1.8, '#2b2b33');
    }
    poly(ctx, [0, -176, 28, -171, 0, -168], '#f08a24');
    // Skjerf
    poly(ctx, [-27, -154, 27, -154, 25, -145, -25, -145], '#c8333a');
    poly(ctx, [-20, -150, -10, -150, -14, -115, -24, -117], '#c8333a');
    ctx.fillStyle = '#f3e3c3';
    ctx.fillRect(-20, -138, 9, 3); ctx.fillRect(-21, -128, 9, 3);
    // Hatt
    ctx.fillStyle = '#2b2633'; ctx.fillRect(-30, -202, 60, 7);
    ctx.fillRect(-20, -242, 40, 42);
    ctx.fillStyle = '#c8333a'; ctx.fillRect(-20, -210, 40, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-20, -244, 40, 4);
    // Venstre pinnearm (statisk)
    line(ctx, -33, -128, -80, -152, 4, '#6b4a2f');
    line(ctx, -66, -145, -74, -162, 3, '#6b4a2f');
    ctx.restore();
  };
  /** Høyre arm – egen funksjon slik at den kan vinke. angle i radianer. */
  A.snowmanArm = function (ctx, x, y, s, angle) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.translate(33, -128); ctx.rotate(angle);
    line(ctx, 0, 0, 48, -18, 4, '#6b4a2f');
    line(ctx, 32, -12, 40, -28, 3, '#6b4a2f');
    line(ctx, 48, -18, 56, -14, 3, '#6b4a2f');
    ctx.restore();
  };

  // ---------- Juletre (lite, bakgrunn/forgrunn) ----------
  A.pine = function (ctx, x, y, h, light, dark, snow) {
    var w = h * 0.42;
    ctx.fillStyle = '#4a2f22'; ctx.fillRect(x - h * 0.04, y - h * 0.12, h * 0.08, h * 0.12);
    var tiers = 3;
    for (var i = 0; i < tiers; i++) {
      var top = y - h + i * h * 0.24;
      var bot = y - h * 0.1 - (tiers - 1 - i) * h * 0.18;
      var hw = w * (0.55 + i * 0.22);
      poly(ctx, [x, top, x - hw, bot, x, bot], light);
      poly(ctx, [x, top, x + hw, bot, x, bot], dark);
      if (snow > 0) {
        poly(ctx, [x, top, x - hw * 0.45, top + (bot - top) * 0.45, x - hw * 0.1, top + (bot - top) * 0.38, x, top + (bot - top) * 0.46,
          x + hw * 0.3, top + (bot - top) * 0.32], 'rgba(243,246,255,' + (0.55 + snow * 0.45) + ')');
      }
    }
  };

  // ---------- Slede (julenissens) ----------
  A.sleigh = function (ctx, o) {
    var s = o.s || 1;
    ctx.save();
    ctx.translate(o.x || 0, o.y || 0);
    ctx.scale(o.flip ? -s : s, s);
    // Meier
    ctx.strokeStyle = '#e7b84a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-74, -6); ctx.lineTo(56, -6);
    ctx.quadraticCurveTo(84, -6, 82, -24);
    ctx.quadraticCurveTo(80, -34, 72, -30);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-50, -6); ctx.lineTo(-46, -18); ctx.moveTo(30, -6); ctx.lineTo(28, -18); ctx.stroke();
    if (o.sack) {
      ellipse(ctx, -26, -58, 30, 26, 0.1, '#8a5a34');
      ellipse(ctx, -30, -64, 22, 16, 0.1, '#a06d43');
      A.gift(ctx, -40, -76, 18, 16, '#2f7a4f');
      A.gift(ctx, -16, -80, 16, 18, '#3d6a9e');
      A.gift(ctx, -28, -88, 14, 12, '#e0a945');
      line(ctx, -8, -72, 0, -84, 4, '#6e4529');
    }
    // Kasse
    ctx.beginPath();
    ctx.moveTo(-72, -72); ctx.lineTo(-58, -18); ctx.lineTo(46, -18);
    ctx.quadraticCurveTo(70, -20, 72, -46);
    ctx.quadraticCurveTo(70, -62, 58, -54);
    ctx.lineTo(48, -38); ctx.lineTo(-44, -38); ctx.lineTo(-52, -72);
    ctx.closePath();
    ctx.fillStyle = '#c8262e'; ctx.fill();
    poly(ctx, [-58, -18, 46, -18, 52, -26, -56, -26], '#a11f27');
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-52, -72); ctx.lineTo(-44, -38); ctx.lineTo(48, -38); ctx.lineTo(58, -54); ctx.stroke();
    // Ornament
    A.star(ctx, 0, -28, 6, '#f2c14e');
    ctx.restore();
  };

  /** Liten akebrett/kjelke. */
  A.sled = function (ctx, x, y, s, rot, col) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
    ctx.strokeStyle = '#3b2a22'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-22, -2); ctx.lineTo(18, -2); ctx.quadraticCurveTo(28, -3, 26, -12); ctx.stroke();
    ctx.fillStyle = col || '#c8333a'; ctx.fillRect(-22, -11, 38, 6);
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(-22, -7, 38, 2);
    ctx.restore();
  };

  // ---------- Tog ----------
  A.trainEngine = function (ctx, o) {
    var s = o.s || 1, rot = o.wheel || 0;
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(s, s);
    ctx.fillStyle = '#2b2b33'; ctx.fillRect(-62, -22, 116, 9);
    // Førerhus
    ctx.fillStyle = '#2f6e4a'; ctx.fillRect(-60, -76, 40, 56);
    ctx.fillStyle = '#1d3b2e'; ctx.fillRect(-64, -82, 48, 8);
    ctx.fillStyle = '#ffd36b'; ctx.fillRect(-52, -68, 22, 20);
    // Kjele
    ctx.fillStyle = '#c8333a'; ctx.fillRect(-20, -58, 66, 38);
    ctx.fillStyle = '#9e2228'; ctx.fillRect(-20, -34, 66, 14);
    ctx.fillStyle = P.gold; ctx.fillRect(-2, -58, 4, 38); ctx.fillRect(24, -58, 4, 38);
    circle(ctx, 46, -39, 19, '#3a3a46');
    circle(ctx, 46, -39, 13, '#c8333a');
    poly(ctx, [22, -58, 36, -58, 41, -84, 17, -84], '#2b2b33');
    circle(ctx, 4, -62, 8, P.gold);
    poly(ctx, [50, -20, 68, -4, 50, -4], '#c8a64a');
    U.glow(ctx, 60, -50, 26, '#ffe08a', 0.7);
    circle(ctx, 58, -50, 5, '#fff2b8');
    var wheels = [[-44, 13], [-20, 13], [12, 11], [36, 11]];
    for (var i = 0; i < wheels.length; i++) A.wheel(ctx, wheels[i][0], -wheels[i][1], wheels[i][1], rot);
    ctx.restore();
  };
  A.wheel = function (ctx, x, y, r, rot) {
    circle(ctx, x, y, r, '#2b2b33');
    circle(ctx, x, y, r * 0.65, '#8e1f2a');
    line(ctx, x - Math.cos(rot) * r * 0.6, y - Math.sin(rot) * r * 0.6, x + Math.cos(rot) * r * 0.6, y + Math.sin(rot) * r * 0.6, 2, P.gold);
    circle(ctx, x, y, r * 0.22, P.gold);
  };
  A.trainWagon = function (ctx, o) {
    var s = o.s || 1;
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(s, s);
    ctx.fillStyle = '#2b2b33'; ctx.fillRect(-44, -22, 88, 8);
    ctx.fillStyle = o.color || '#2f6e4a'; ctx.fillRect(-42, -40, 84, 20);
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(-42, -26, 84, 6);
    ctx.fillStyle = P.gold; ctx.fillRect(-42, -42, 84, 3);
    if (o.cargo === 'tree') {
      A.pine(ctx, 0, -40, 70, '#2f7a4f', '#1d5538', 0.6);
      A.star(ctx, 0, -112, 6, P.gold);
    } else if (o.cargo === 'elves') {
      A.elf(ctx, { x: -16, y: -36, s: 0.62, pose: 'wave', t: o.t, coat: '#3d6a9e' });
      A.elf(ctx, { x: 16, y: -36, s: 0.62, pose: 'cheer', t: o.t + 1, coat: '#2f7a4f', hat: '#c8333a' });
    } else {
      A.gift(ctx, -22, -40, 28, 24, '#c8333a');
      A.gift(ctx, 6, -40, 24, 30, '#3d6a9e', '#f3f0e8');
      A.gift(ctx, 28, -40, 18, 18, '#e0a945', '#c8333a');
      A.gift(ctx, -8, -70, 18, 14, '#8b4a9c');
    }
    A.wheel(ctx, -26, -10, 10, o.wheel || 0);
    A.wheel(ctx, 26, -10, 10, o.wheel || 0);
    ctx.restore();
  };

  // ---------- Luciatog ----------
  /** o.role: 'lucia' | 'maid' | 'star' */
  A.luciaFigure = function (ctx, o) {
    var s = o.s || 1, t = o.t || 0, ph = (o.phase || 0) * TAU;
    var by = -Math.abs(Math.cos(ph)) * 1.2;
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(s, s);
    // Kjole
    poly(ctx, [-13, 0, 13, 0, 8, by - 42, -8, by - 42], '#f7f8fd');
    poly(ctx, [1, 0, 13, 0, 8, by - 42, 1, by - 42], '#dde3f2');
    if (o.role === 'lucia') poly(ctx, [-8, by - 30, -5, by - 34, 9, by - 16, 7, by - 12], '#c8333a');
    else if (o.role === 'maid') { ctx.fillStyle = '#d7dce8'; ctx.fillRect(-8, by - 26, 16, 3); }
    // Hår
    var hair = o.hair || '#f0c86a';
    poly(ctx, [-9, by - 54, 9, by - 54, 10, by - 36, -10, by - 36], hair);
    circle(ctx, 0, by - 51, 9, '#f4cba6');
    ctx.beginPath(); ctx.arc(0, by - 52, 9.5, Math.PI * 1.05, TAU * 0.98); ctx.fillStyle = hair; ctx.fill();
    circle(ctx, 3.5, by - 50, 1.3, '#2a1b1b');
    circle(ctx, 2.5, by - 46.5, 2.2, 'rgba(230,110,110,0.45)');
    // Armer og lys
    line(ctx, -4, by - 38, 6, by - 28, 4.5, '#eef1f8');
    line(ctx, 4, by - 38, 8, by - 28, 4.5, '#e2e7f3');
    if (o.role === 'star') {
      poly(ctx, [-9, by - 58, 9, by - 58, 1, by - 100], '#f7f8fd');
      poly(ctx, [1, by - 58, 9, by - 58, 1, by - 100], '#dde3f2');
      A.star(ctx, 0, by - 70, 3.5, P.gold); A.star(ctx, 2, by - 84, 2.6, P.gold);
      line(ctx, 8, by - 28, 12, by - 66, 1.8, '#c9a64a');
      var sp = Math.sin(t * 3) * 0.2;
      ctx.save(); ctx.translate(12, by - 70); ctx.rotate(sp);
      A.star(ctx, 0, 0, 8, P.gold, 0.45);
      ctx.restore();
      U.glow(ctx, 12, by - 70, 22, '#ffe7a0', 0.5);
    } else {
      ctx.fillStyle = '#fbf7ea'; ctx.fillRect(6, by - 40, 3.5, 12);
      U.glow(ctx, 8, by - 44, 26, '#ffcf6b', 0.55);
      A.flame(ctx, 7.8, by - 40, 9, t, o.seed || 0);
    }
    if (o.role === 'lucia') {
      poly(ctx, [-11, by - 58, 11, by - 58, 11, by - 55, -11, by - 55], '#3d7a4a');
      for (var i = 0; i < 5; i++) {
        var cx = -8 + i * 4;
        ctx.fillStyle = '#fbf7ea'; ctx.fillRect(cx - 1.2, by - 66, 2.4, 9);
        A.flame(ctx, cx, by - 66, 6, t, i + (o.seed || 0));
      }
      U.glow(ctx, 0, by - 68, 34, '#ffcf6b', 0.55);
    } else if (o.role === 'maid') {
      ctx.strokeStyle = '#e6ecf7'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, by - 55, 9.5, Math.PI * 1.1, TAU * 0.95); ctx.stroke();
    }
    ctx.restore();
  };

  /** Pepperkakemann. */
  A.gingerMan = function (ctx, o) {
    var s = o.s || 1, ph = (o.phase || 0) * TAU, t = o.t || 0;
    var sw = o.walk ? Math.sin(ph) : 0;
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip ? -s : s, s);
    var c = '#b8692f';
    line(ctx, -4, -14, -6 - sw * 4, -2, 7, c);
    line(ctx, 4, -14, 6 + sw * 4, -2, 7, c);
    ellipse(ctx, 0, -20, 9, 11, 0, c);
    var wave = o.wave ? Math.sin(t * 9) * 0.5 : 0;
    line(ctx, -5, -26, -15, -20, 6.5, c);
    line(ctx, 5, -26, 14 + wave * 4, -36 + wave * 4, 6.5, c);
    circle(ctx, 0, -38, 9, c);
    circle(ctx, -3, -40, 1.4, '#3a2214'); circle(ctx, 3, -40, 1.4, '#3a2214');
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, -37, 4, 0.3, Math.PI - 0.3); ctx.stroke();
    circle(ctx, 0, -24, 1.6, '#e33'); circle(ctx, 0, -18, 1.6, '#3a3');
    ctx.restore();
  };
})(window.XV);
