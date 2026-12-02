/*
 * icons.js – små illustrasjoner inni åpne luker (tegnet i 88×88, skaleres til lukestørrelsen).
 * Hver funksjon får (ctx, w, h) med origo øverst til venstre i luken.
 * Navnene brukes i DAYS[].icon i config.js.
 */
(function (XV) {
  'use strict';
  var U = XV.util, A = XV.art, P = XV.PALETTE, TAU = U.TAU;
  var circle = A.circle, poly = A.poly, line = A.line, ellipse = A.ellipse;

  function snowGround(ctx, w, h, y) {
    ctx.fillStyle = '#f6f8ff';
    ctx.beginPath(); ctx.moveTo(0, h);
    ctx.lineTo(0, y + 4); ctx.quadraticCurveTo(w * 0.3, y - 4, w * 0.55, y + 2); ctx.quadraticCurveTo(w * 0.8, y + 6, w, y);
    ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  }
  function stars(ctx, w, n, seed) {
    var r = U.seeded(seed);
    for (var i = 0; i < n; i++) circle(ctx, r() * w, r() * 60, 0.6 + r() * 1.4, 'rgba(255,250,230,' + (0.5 + r() * 0.5) + ')');
  }

  XV.icons = {
    snowflake: function (ctx, w, h) {
      var cx = w / 2, cy = h / 2 + 4;
      ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round';
      U.glow(ctx, cx, cy, 40, '#ffffff', 0.5);
      for (var i = 0; i < 6; i++) {
        var a = i * TAU / 6 - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#5b8fd8';
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + ca * 28, cy + sa * 28); ctx.stroke();
        ctx.lineWidth = 3;
        for (var j = 1; j <= 2; j++) {
          var bx = cx + ca * 10 * j + ca * 4, by = cy + sa * 10 * j + sa * 4;
          ctx.beginPath();
          ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a + 0.8) * 8, by + Math.sin(a + 0.8) * 8);
          ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a - 0.8) * 8, by + Math.sin(a - 0.8) * 8);
          ctx.stroke();
        }
      }
      circle(ctx, cx, cy, 5, '#ffffff');
      circle(ctx, 18, 22, 3, '#ffffff'); circle(ctx, 72, 70, 2.5, '#ffffff'); circle(ctx, 70, 24, 2, '#ffffff');
    },
    elf: function (ctx, w, h) {
      snowGround(ctx, w, h, 74);
      A.elf(ctx, { x: 44, y: 82, s: 1.0, pose: 'wave', t: 0.2 });
    },
    hare: function (ctx, w, h) {
      snowGround(ctx, w, h, 70);
      A.hare(ctx, { x: 40, y: 78, s: 1.3, hop: 0.35 });
      for (var i = 0; i < 3; i++) ellipse(ctx, 76 - i * 10, 80 + (i % 2) * 3, 3, 1.6, 0, 'rgba(120,140,190,0.5)');
    },
    lights: function (ctx, w, h) {
      // Et lite hus med tente vinduer
      snowGround(ctx, w, h, 76);
      poly(ctx, [18, 78, 18, 46, 70, 46, 70, 78], '#c8333a');
      poly(ctx, [12, 48, 44, 22, 76, 48], '#5a2f2a');
      poly(ctx, [12, 46, 44, 20, 76, 46, 70, 46, 44, 26, 18, 46], '#f3f6ff');
      U.glow(ctx, 32, 58, 22, '#ffc75a', 0.8); U.glow(ctx, 56, 58, 22, '#ffc75a', 0.8);
      ctx.fillStyle = '#ffe28a'; ctx.fillRect(25, 52, 14, 13); ctx.fillRect(49, 52, 14, 13);
      ctx.fillStyle = '#f3e7cd'; ctx.fillRect(31, 52, 2, 13); ctx.fillRect(55, 52, 2, 13);
      U.glow(ctx, 44, 34, 12, '#ffc75a', 0.9); circle(ctx, 44, 34, 4.5, '#ffe28a');
    },
    snowman: function (ctx, w, h) {
      snowGround(ctx, w, h, 78);
      A.snowman(ctx, 44, 86, 0.3);
      A.snowmanArm(ctx, 44, 86, 0.3, -0.6);
    },
    sledding: function (ctx, w, h) {
      ctx.fillStyle = '#f6f8ff';
      poly(ctx, [0, 34, 88, 82, 88, 88, 0, 88], '#f6f8ff');
      ctx.save(); ctx.translate(44, 60); ctx.rotate(0.5);
      A.sled(ctx, 0, 0, 1, 0, '#c8333a');
      A.elf(ctx, { x: -2, y: -8, s: 0.72, pose: 'sit' });
      ctx.restore();
      ctx.strokeStyle = 'rgba(150,170,215,0.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(4, 40); ctx.lineTo(26, 52); ctx.stroke();
    },
    reindeer: function (ctx, w, h) {
      snowGround(ctx, w, h, 76);
      A.reindeer(ctx, { x: 38, y: 82, s: 0.82 });
    },
    gingerbread: function (ctx, w, h) {
      snowGround(ctx, w, h, 78);
      ctx.fillStyle = '#b8692f'; ctx.fillRect(20, 48, 48, 32);
      poly(ctx, [14, 50, 44, 22, 74, 50], '#8a4a20');
      for (var i = 0; i <= 6; i++) {
        circle(ctx, U.lerp(14, 44, i / 6), U.lerp(50, 22, i / 6), 3.4, '#fff');
        circle(ctx, U.lerp(74, 44, i / 6), U.lerp(50, 22, i / 6), 3.4, '#fff');
      }
      circle(ctx, 30, 36, 3, '#e8424a'); circle(ctx, 58, 36, 3, '#3fb56a'); circle(ctx, 44, 28, 3, '#f2c14e');
      ctx.fillStyle = '#ffd98a'; A.rrect(ctx, 37, 58, 14, 22, 6); ctx.fill();
      circle(ctx, 28, 60, 4.5, '#fff'); circle(ctx, 60, 60, 4.5, '#fff');
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath();
      for (var k = 0; k <= 8; k++) ctx.lineTo(20 + k * 6, 52 + (k % 2) * 4);
      ctx.stroke();
    },
    birds: function (ctx, w, h) {
      ctx.fillStyle = '#7a4a2c'; ctx.fillRect(41, 58, 6, 30);
      ctx.fillStyle = '#7a4a2c'; ctx.fillRect(12, 54, 64, 6);
      poly(ctx, [8, 34, 44, 16, 80, 34], '#8e1f2a');
      poly(ctx, [6, 34, 44, 13, 82, 34, 74, 34, 44, 20, 14, 34], '#f3f6ff');
      ctx.fillStyle = '#55311d'; ctx.fillRect(16, 34, 4, 20); ctx.fillRect(68, 34, 4, 20);
      A.bird(ctx, { x: 30, y: 54, s: 1.3, type: 'bullfinch' });
      A.bird(ctx, { x: 60, y: 54, s: 1.2, type: 'tit', flip: true, peck: 0.6 });
    },
    snowballs: function (ctx, w, h) {
      snowGround(ctx, w, h, 76);
      A.elf(ctx, { x: 30, y: 84, s: 0.9, pose: 'throw', k: 0.85, coat: '#2f6e4a' });
      circle(ctx, 66, 36, 6, '#ffffff');
      circle(ctx, 64, 34, 2, 'rgba(180,195,230,0.8)');
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(44, 42); ctx.quadraticCurveTo(52, 32, 58, 34); ctx.stroke();
      circle(ctx, 70, 80, 6, '#fff'); circle(ctx, 78, 82, 5, '#fff'); circle(ctx, 74, 74, 5, '#f0f4ff');
    },
    factory: function (ctx, w, h) {
      ctx.fillStyle = '#a8453a'; ctx.fillRect(10, 44, 68, 40);
      for (var t = 0; t < 3; t++) {
        poly(ctx, [10 + t * 22.7, 44, 32.7 + t * 22.7, 44, 32.7 + t * 22.7, 30], '#5a3b44');
        poly(ctx, [30 + t * 22.7, 43, 30 + t * 22.7, 33, 27 + t * 22.7, 43], '#ffd36b');
      }
      ctx.fillStyle = '#f3efe6'; ctx.fillRect(14, 12, 12, 32);
      ctx.fillStyle = '#c8333a'; ctx.fillRect(14, 16, 12, 5); ctx.fillRect(14, 28, 12, 5); ctx.fillRect(14, 40, 12, 4);
      circle(ctx, 20, 8, 5, 'rgba(255,255,255,0.8)'); circle(ctx, 28, 3, 4, 'rgba(255,255,255,0.6)');
      circle(ctx, 32, 62, 10, '#ffcf6e');
      ctx.fillStyle = '#3b3b46'; ctx.fillRect(44, 76, 40, 5);
      A.gift(ctx, 58, 76, 14, 12, '#2f7a4f');
      A.gift(ctx, 75, 76, 12, 10, '#3d6a9e');
    },
    aurora: function (ctx, w, h) {
      stars(ctx, w, 14, 12);
      for (var i = 0; i < 3; i++) {
        var g = ctx.createLinearGradient(0, 10, 0, 70);
        g.addColorStop(0, 'rgba(120,255,190,0)');
        g.addColorStop(0.5, i === 1 ? 'rgba(150,120,255,0.55)' : 'rgba(110,255,170,0.7)');
        g.addColorStop(1, 'rgba(110,255,170,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, 30 + i * 8);
        ctx.bezierCurveTo(25, 6 + i * 10, 55, 50 + i * 4, 88, 18 + i * 10);
        ctx.lineTo(88, 52 + i * 10);
        ctx.bezierCurveTo(55, 80, 25, 40, 0, 64 + i * 6);
        ctx.closePath(); ctx.fill();
      }
      poly(ctx, [0, 88, 0, 72, 22, 62, 44, 74, 66, 60, 88, 70, 88, 88], '#e8eefb');
      poly(ctx, [22, 62, 44, 74, 30, 88, 10, 88], '#c6d3ee');
    },
    lucia: function (ctx, w, h) {
      A.luciaFigure(ctx, { x: 44, y: 128, s: 1.35, role: 'lucia', t: 0.3, phase: 0 });
    },
    tree: function (ctx, w, h) {
      snowGround(ctx, w, h, 80);
      var x = 44;
      ctx.fillStyle = '#5a3624'; ctx.fillRect(x - 4, 74, 8, 8);
      var tiers = [[16, 40, 16], [26, 56, 24], [38, 76, 32]];
      for (var i = 2; i >= 0; i--) {
        var tr = tiers[i];
        poly(ctx, [x, tr[0], x - tr[2], tr[1], x, tr[1]], '#2f7d52');
        poly(ctx, [x, tr[0], x + tr[2], tr[1], x, tr[1]], '#1d5a3b');
      }
      var balls = [[36, 50, '#c8333a'], [52, 46, '#f2c14e'], [30, 68, '#3d78c8'], [50, 64, '#c8333a'], [60, 72, '#f2c14e'], [42, 34, '#e6e9f5']];
      balls.forEach(function (b) { circle(ctx, b[0], b[1], 3.6, b[2]); });
      U.glow(ctx, x, 14, 18, '#ffe08a', 0.8);
      A.star(ctx, x, 14, 9, '#f7c948');
      // Liten nisse som pynter
      A.elf(ctx, { x: 74, y: 86, s: 0.5, pose: 'carry' });
      circle(ctx, 80, 64, 3.5, '#c8333a');
    },
    fox: function (ctx, w, h) {
      snowGround(ctx, w, h, 72);
      A.fox(ctx, { x: 50, y: 78, s: 1.05, run: true, phase: 0.2 });
    },
    giftSled: function (ctx, w, h) {
      snowGround(ctx, w, h, 76);
      A.sled(ctx, 26, 82, 1, 0, '#8e5a34');
      A.gift(ctx, 18, 72, 14, 14, '#c8333a');
      A.gift(ctx, 33, 72, 12, 18, '#3d6a9e', '#f3f0e8');
      A.gift(ctx, 24, 56, 10, 8, '#e0a945');
      line(ctx, 50, 74, 60, 64, 1.5, '#5a3a2a');
      A.elf(ctx, { x: 68, y: 84, s: 0.72, pose: 'pull', phase: 0.2 });
    },
    dance: function (ctx, w, h) {
      snowGround(ctx, w, h, 78);
      var x = 44;
      poly(ctx, [x, 10, x - 18, 50, x + 18, 50], '#2f7d52');
      poly(ctx, [x, 26, x - 24, 70, x + 24, 70], '#2f7d52');
      poly(ctx, [x, 26, x + 24, 70, x, 70], '#1d5a3b');
      A.star(ctx, x, 10, 6, '#f7c948');
      A.elf(ctx, { x: 18, y: 86, s: 0.62, pose: 'cheer', t: 0.1 });
      A.elf(ctx, { x: 70, y: 86, s: 0.62, pose: 'cheer', t: 0.5, flip: true, coat: '#2f6e4a' });
      A.elf(ctx, { x: 44, y: 88, s: 0.62, pose: 'cheer', t: 0.9, coat: '#3d6a9e' });
    },
    train: function (ctx, w, h) {
      snowGround(ctx, w, h, 76);
      ctx.fillStyle = '#7d808f'; ctx.fillRect(0, 80, 88, 3);
      A.trainEngine(ctx, { x: 46, y: 80, s: 0.62, wheel: 0.4 });
      circle(ctx, 66, 20, 6, 'rgba(255,255,255,0.9)'); circle(ctx, 58, 12, 5, 'rgba(255,255,255,0.7)'); circle(ctx, 48, 8, 4, 'rgba(255,255,255,0.5)');
    },
    reindeerTeam: function (ctx, w, h) {
      snowGround(ctx, w, h, 76);
      A.reindeer(ctx, { x: 30, y: 78, s: 0.55, harness: true });
      A.reindeer(ctx, { x: 58, y: 86, s: 0.62, harness: true, rudolph: true });
    },
    workshop: function (ctx, w, h) {
      // Hammer, tannhjul og en leke-hest
      ctx.save(); ctx.translate(28, 44); ctx.rotate(-0.6);
      ctx.fillStyle = '#7a4a2c'; ctx.fillRect(-3, -4, 6, 34);
      ctx.fillStyle = '#5a5f6e'; ctx.fillRect(-11, -14, 22, 11);
      ctx.restore();
      ctx.fillStyle = '#c9a64a';
      for (var i = 0; i < 8; i++) {
        ctx.save(); ctx.translate(64, 26); ctx.rotate(i * TAU / 8); ctx.fillRect(-3, -15, 6, 7); ctx.restore();
      }
      circle(ctx, 64, 26, 10, '#c9a64a'); circle(ctx, 64, 26, 4, '#f5b555');
      // Gyngehest
      ctx.strokeStyle = '#8e1f2a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(56, 66, 26, 0.35, Math.PI - 0.35); ctx.stroke();
      poly(ctx, [40, 70, 66, 70, 70, 58, 42, 58], '#c8333a');
      poly(ctx, [62, 60, 72, 46, 80, 48, 76, 54, 70, 62], '#c8333a');
      line(ctx, 44, 70, 42, 80, 3, '#c8333a'); line(ctx, 64, 70, 66, 80, 3, '#c8333a');
      circle(ctx, 76, 49, 1.2, '#2a1b1b');
      poly(ctx, [66, 50, 72, 44, 70, 52], '#f2c14e');
    },
    stars: function (ctx, w, h) {
      stars(ctx, w, 30, 21);
      U.glow(ctx, 44, 38, 40, '#fff3c0', 0.7);
      A.star(ctx, 44, 38, 20, '#ffe48a', 0.42);
      A.star(ctx, 18, 18, 7, '#fff7d6', 0.45);
      A.star(ctx, 72, 62, 6, '#fff7d6', 0.45);
      A.sparkle(ctx, 72, 16, 7, '#ffffff', 1);
      A.sparkle(ctx, 16, 66, 6, '#ffffff', 1);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(56, 74); ctx.lineTo(80, 84); ctx.stroke();
    },
    gifts: function (ctx, w, h) {
      A.gift(ctx, 24, 84, 30, 30, '#c8333a');
      A.gift(ctx, 58, 84, 34, 24, '#2f7a4f', '#f3f0e8');
      A.gift(ctx, 40, 54, 26, 22, '#3d6a9e');
      A.gift(ctx, 68, 54, 16, 18, '#e0a945', '#c8333a');
    },
    sleigh: function (ctx, w, h) {
      snowGround(ctx, w, h, 78);
      A.sleigh(ctx, { x: 46, y: 82, s: 0.5, sack: true });
      A.santa(ctx, { x: 76, y: 86, s: 0.36, pose: 'list' });
    },
    santa: function (ctx, w, h) {
      stars(ctx, w, 16, 24);
      circle(ctx, 62, 30, 18, '#fff4d4');
      U.glow(ctx, 62, 30, 34, '#fff1c4', 0.4);
      ctx.save(); ctx.translate(40, 52); ctx.rotate(-0.15);
      A.reindeer(ctx, { x: 30, y: -2, s: 0.26, fly: true, rudolph: true, phase: 0.2, t: 0 });
      line(ctx, 8, -14, 22, -14, 1, '#d9b46a');
      A.sleigh(ctx, { x: -4, y: 0, s: 0.24, sack: true });
      A.santaSeated(ctx, -2, -6, 0.26, 0, false);
      ctx.restore();
      for (var i = 0; i < 6; i++) A.sparkle(ctx, 6 + i * 6, 70 - i * 2 + (i % 2) * 4, 3, '#ffe9a8', 1 - i * 0.12);
      poly(ctx, [0, 88, 0, 80, 30, 74, 60, 82, 88, 76, 88, 88], '#e8eefb');
    }
  };
})(window.XV);
