/*
 * features-base.js – grunnstemningen som alltid er med, pluss dag 1–8.
 * Se engine.js for hvordan ambient/events fungerer.
 */
(function (XV) {
  'use strict';
  var U = XV.util, A = XV.art, G = XV.geo, L = XV.LAYOUT, TAU = U.TAU;
  var def = XV.defineFeature;

  var COATS = ['#c8333a', '#2f6e4a', '#3d6a9e', '#8e5a9c', '#c46a2f', '#5d6d7e'];
  var HATS = ['#d63b3f', '#d63b3f', '#2f7a4f', '#d63b3f', '#c8333a', '#d63b3f'];
  XV.ELF_COATS = COATS; XV.ELF_HATS = HATS;
  var ELF_S = 0.85;

  /** Hjelper: posisjon langs en tidslinje [0,1]. */
  function prog(inst, t, dur) { return U.clamp((t - inst.startedAt) / dur, 0, 1); }
  XV.prog = prog;

  // =================================================================
  // GRUNNSTEMNING
  // =================================================================

  def('chimneySmoke', {
    ambient: function (w) {
      var st = w.st;
      var sources = G.chimneys.map(function (c) { return { x: c.x, y: c.y, rate: 0.9, big: 1 }; });
      sources.push({ x: G.cabin.chimney.x, y: G.cabin.chimney.y - 6, rate: 0.8, big: 1.2 });
      if (st.has('giftFactory')) {
        sources.push({ x: G.factory.chimneys[0].x, y: G.factory.chimneys[0].y - 8, rate: st.has('workshop') ? 0.45 : 0.7, big: 1.1, magic: st.has('workshop') });
        if (st.has('workshop')) sources.push({ x: G.factory.chimneys[1].x, y: G.factory.chimneys[1].y - 8, rate: 0.5, big: 1, magic: true });
      }
      var sprite = U.glowSprite('#dde4f4');
      var puffs = [];
      sources.forEach(function (s) { s.acc = Math.random() * s.rate; });
      var smokeQ = w.Q.smoke;
      return {
        layer: 'mid', z: -100,
        update: function (t, dt) {
          for (var i = 0; i < sources.length; i++) {
            var s = sources[i];
            s.acc += dt;
            var rate = s.rate / smokeQ;
            while (s.acc > rate) {
              s.acc -= rate;
              puffs.push({ x: s.x + U.rand(-3, 3), y: s.y, sx: s.x, age: 0, life: U.rand(5, 7.5), r0: U.rand(5, 8) * s.big, seed: Math.random() * 10 });
              if (s.magic && Math.random() < 0.5) w.burst(s.x, s.y - 6, { n: 1, layer: 'mid', speed: 10, up: -26, life: 2.4, size: 4, colors: ['#ffe28a', '#ff8fa3', '#9ee7ff'] });
            }
          }
          for (var j = puffs.length - 1; j >= 0; j--) {
            var p = puffs[j];
            p.age += dt;
            if (p.age > p.life) puffs.splice(j, 1);
          }
        },
        draw: function (ctx, t) {
          var wind = 7 + Math.sin(t * 0.05) * 4;
          for (var i = 0; i < puffs.length; i++) {
            var p = puffs[i], k = p.age / p.life;
            var x = p.x + wind * p.age + Math.sin(p.age * 0.9 + p.seed) * 5 * k;
            var y = p.y - 19 * p.age * (1 - k * 0.25);
            var r = p.r0 + k * 26;
            var a = (k < 0.1 ? k / 0.1 : 1) * (1 - k) * 0.75;
            ctx.globalAlpha = a;
            ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
          }
          ctx.globalAlpha = 1;
        }
      };
    }
  });

  def('fireplace', {
    ambient: function () {
      var C = G.cabin, W = C.win, f = C.fire;
      return {
        layer: 'top', z: 900,
        draw: function (ctx, t) {
          ctx.save();
          ctx.beginPath(); ctx.rect(W.x, W.y, W.w, W.h); ctx.clip();
          var fl = U.noise(t * 6) * 0.6 + U.noise(t * 13 + 5) * 0.4;
          U.glow(ctx, f.x, f.y - 14, 80 + fl * 16, '#ff9a3c', 0.28 + fl * 0.2);
          A.flame(ctx, f.x - 11, f.y, 22, t, 1);
          A.flame(ctx, f.x + 10, f.y, 20, t, 2);
          A.flame(ctx, f.x, f.y, 30, t, 3);
          A.circle(ctx, f.x - 6, f.y + 1, 2, '#ff7b2e');
          A.circle(ctx, f.x + 7, f.y + 2, 1.6, '#ffb347');
          ctx.restore();
        }
      };
    }
  });

  def('adventCandles', {
    ambient: function (w) {
      var st = w.st, C = G.cabin, W = C.win;
      var newest = st.adventSunday; // 1–4 hvis i dag er en adventssøndag
      var nextBurst = 2;
      return {
        layer: 'top', z: 901,
        update: function (t) {
          if (newest && t > nextBurst) {
            var c = C.candleTops[newest - 1];
            w.burst(c.x, c.y - 10, { n: 6, layer: 'top', speed: 26, up: -18, life: 1.8, size: 5, colors: ['#fff3b0', '#ffe08a'] });
            nextBurst = t + U.rand(2.5, 4.5);
          }
        },
        draw: function (ctx, t) {
          for (var i = 0; i < st.advent; i++) {
            var c = C.candleTops[i];
            var isNew = newest === i + 1;
            var pulse = isNew ? 0.5 + 0.5 * Math.sin(t * 2.2) : 0;
            U.glow(ctx, c.x, c.y - 6, 30 + pulse * 26, '#ffcf6b', 0.55 + pulse * 0.3);
            if (isNew) {
              // Den nye flammen får ekstra oppmerksomhet: stråleglans og små stjerner rundt
              for (var s = 0; s < 3; s++) {
                var a = t * 0.9 + s * TAU / 3;
                A.sparkle(ctx, c.x + Math.cos(a) * 22, c.y - 8 + Math.sin(a) * 14, 5, '#fff6c8', 0.6 + 0.4 * Math.sin(t * 3 + s));
              }
            }
            A.flame(ctx, c.x, c.y, isNew ? 15 : 13, t, i * 2.3);
          }
          if (newest) U.glow(ctx, W.x + W.w / 2, W.y + W.h / 2, 150, '#ffd36b', 0.12 + 0.08 * Math.sin(t * 2.2));
        }
      };
    }
  });

  def('stringLights', {
    ambient: function (w) {
      var low = w.Q.extras < 1;
      var eve = w.st.finale;
      // Geometrien (G.bulbs) er bygget før motoren startes.
      function make(arr, layer) {
        return {
          layer: layer, z: 50,
          draw: function (ctx, t) {
            for (var i = 0; i < arr.length; i++) {
              if (low && i % 2) continue;
              var b = arr[i];
              var v = 0.5 + 0.5 * Math.sin(t * b.sp + b.p);
              v = v * v;
              U.glow(ctx, b.x, b.y, 10 + v * 6 + (eve ? 4 : 0), b.c, 0.2 + v * 0.6);
              if (v > 0.85) A.circle(ctx, b.x, b.y, 2.2, '#ffffff');
            }
          }
        };
      }
      var bulbs = G.bulbs || [];
      return [
        make(bulbs.filter(function (b) { return !b.fg; }).concat(G.treeLights || []), 'mid'),
        make(bulbs.filter(function (b) { return b.fg; }), 'top')
      ];
    }
  });

  def('starTwinkle', {
    ambient: function (w) {
      var n = Math.round((w.st.has('starryNight') ? 22 : 12) * w.Q.extras);
      var tw = [];
      for (var i = 0; i < n; i++) tw.push({ i: Math.floor(Math.random() * 1e6), period: U.rand(3, 7), off: Math.random() * 7, size: U.rand(5, 9) });
      return {
        layer: 'mid', z: -200,
        draw: function (ctx, t) {
          var stars = G.stars || [];
          if (!stars.length) return;
          for (var i = 0; i < tw.length; i++) {
            var s = tw[i];
            var cyc = (t + s.off) / s.period;
            var k = cyc - Math.floor(cyc);
            var star = stars[(s.i + Math.floor(cyc) * 7) % stars.length];
            var a = U.bump(k / 0.4);
            if (k < 0.4) A.sparkle(ctx, star.x, star.y, s.size * (0.6 + a * 0.6), '#fffbe6', a * 0.9);
          }
        }
      };
    }
  });

  // Små fugler som flyr over himmelen
  def('skyBirds', {
    events: [{
      every: [45, 100], big: false,
      start: function (w) {
        var dir = U.chance(0.5) ? 1 : -1;
        var y0 = U.rand(130, 330), n = U.randInt(2, 4);
        var birds = [];
        for (var i = 0; i < n; i++) birds.push({ dx: -i * U.rand(28, 40), dy: U.rand(-18, 18), ph: Math.random(), type: U.pick(['bullfinch', 'tit', 'sparrow']) });
        var speed = U.rand(90, 130);
        var inst = {
          layer: 'mid', z: -150,
          update: function (t) { return (t - inst.startedAt) * speed < XV.W + 400; },
          draw: function (ctx, t) {
            var age = t - inst.startedAt;
            var xh = dir > 0 ? -100 + age * speed : XV.W + 100 - age * speed;
            for (var i = 0; i < birds.length; i++) {
              var b = birds[i];
              var x = xh + (dir > 0 ? b.dx : -b.dx);
              var y = y0 + b.dy + Math.sin(age * 2 + i) * 8;
              A.bird(ctx, { x: x, y: y, s: 0.9, type: b.type, flap: age * 3.2 + b.ph, flip: dir < 0 });
            }
          }
        };
        return inst;
      }
    }]
  });

  // Dagens luke(r): glød, glitter og en liten åpningsanimasjon.
  // Noen dager åpnes to luker samtidig – da får begge sin egen glød, og
  // skoddene på den andre slår seg opp litt etter den første.
  def('calendarGlow', {
    ambient: function (w) {
      var st = w.st;
      var preview = st.day === 0; // før 1. desember: luke 1 gløder svakt
      var nums = preview || !st.newLuker.length ? [1] : st.newLuker;
      var pad = 44;
      var openDur = 2.2;
      var items = nums.map(function (n, j) {
        var win = G.windows[n - 1];
        var glow = U.makeCanvas(win.w + pad * 2, win.h + pad * 2);
        var g = glow.getContext('2d');
        for (var i = 14; i >= 1; i--) {
          g.strokeStyle = 'rgba(255,214,110,' + (0.07 + (14 - i) * 0.016) + ')';
          g.lineWidth = i * 2.8;
          A.rrect(g, pad - 6, pad - 6, win.w + 12, win.h + 12, 8);
          g.stroke();
        }
        g.strokeStyle = 'rgba(255,236,170,0.95)'; g.lineWidth = 4;
        A.rrect(g, pad - 7, pad - 7, win.w + 14, win.h + 14, 6); g.stroke();
        return {
          win: win, glow: glow, house: L.houses[win.house],
          openStart: 1.4 + j * 1.6, phase: j * 1.7, nextBurst: 6 + j * 3
        };
      });
      function perim(win, k) {
        var x = win.x - 10, y = win.y - 10, ww = win.w + 20, hh = win.h + 20, per = 2 * (ww + hh), d = (k % 1) * per;
        if (d < ww) return [x + d, y];
        d -= ww; if (d < hh) return [x + ww, y + d];
        d -= hh; if (d < ww) return [x + ww - d, y + hh];
        d -= ww; return [x, y + hh - d];
      }
      function drawOne(ctx, t, it) {
        var win = it.win;
        var pulse = preview ? 0.25 + 0.15 * Math.sin(t * 1.2) : 0.78 + 0.22 * Math.sin(t * 2 + it.phase);
        ctx.globalAlpha = pulse;
        ctx.drawImage(it.glow, win.x - pad, win.y - pad);
        ctx.globalAlpha = 1;
        if (preview) return;
        // Glitrestjerner som vandrer rundt rammen
        for (var s = 0; s < 3; s++) {
          var p = perim(win, t * 0.07 + s / 3 + it.phase);
          A.sparkle(ctx, p[0], p[1], 7, '#fffbe0', 0.6 + 0.4 * Math.sin(t * 4 + s * 2));
        }
        // Skodder som slår seg opp når siden lastes / ny dag starter
        var k = (t - it.openStart) / openDur;
        if (k < 1) {
          var e = U.smooth(Math.max(0, k));
          var hw = win.w / 2;
          var sw = hw * (1 - e);
          ctx.fillStyle = it.house.shutter;
          ctx.fillRect(win.x, win.y, sw, win.h);
          ctx.fillRect(win.x + win.w - sw, win.y, sw, win.h);
          ctx.fillStyle = U.shade(it.house.shutter, -0.25);
          ctx.fillRect(win.x + sw - 3, win.y, 3, win.h);
          ctx.fillRect(win.x + win.w - sw, win.y, 3, win.h);
          if (k < 0) {
            var B = XV.scene.BADGE;
            A.circle(ctx, win.x + hw, win.y + win.h / 2, B.r, XV.PALETTE.cream);
            ctx.fillStyle = '#7d1d24';
            ctx.font = 'bold ' + (win.n >= 10 ? B.font2 : B.font1) + 'px ' + XV.scene.FONT;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(String(win.n), win.x + hw, win.y + win.h / 2 + 2);
          }
          if (k > 0 && k < 0.2) {
            w.burst(win.x + hw, win.y + win.h / 2, { n: 2, layer: 'mid', speed: 120, life: 1.2, size: 7, colors: ['#fff3b0', '#ffe08a'] });
          }
        }
      }
      return {
        layer: 'mid', z: 10,
        update: function (t) {
          if (preview) return;
          items.forEach(function (it) {
            if (t <= it.nextBurst) return;
            for (var i = 0; i < 4; i++) {
              var p = perim(it.win, Math.random());
              w.burst(p[0], p[1], { n: 3, layer: 'mid', speed: 40, life: 1.3, size: 6, colors: ['#fff3b0', '#ffe08a', '#ffffff'] });
            }
            it.nextBurst = t + U.rand(7, 13);
          });
        },
        draw: function (ctx, t) {
          for (var i = 0; i < items.length; i++) drawOne(ctx, t, items[i]);
        }
      };
    }
  });

  // =================================================================
  // DAG 1 – snøfall
  // =================================================================
  var flakeSprites = null;
  function getFlakes() {
    if (flakeSprites) return flakeSprites;
    flakeSprites = [2, 3.2, 4.6].map(function (r) {
      var c = U.makeCanvas(r * 4, r * 4), g = c.getContext('2d');
      var grd = g.createRadialGradient(r * 2, r * 2, 0, r * 2, r * 2, r * 2);
      grd.addColorStop(0, 'rgba(255,255,255,1)');
      grd.addColorStop(0.45, 'rgba(255,255,255,0.9)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd; g.fillRect(0, 0, r * 4, r * 4);
      return c;
    });
    // Et "ekte" snøkrystall for de store, langsomme fnuggene
    var cr = U.makeCanvas(40, 40), cg = cr.getContext('2d');
    cg.strokeStyle = 'rgba(255,255,255,0.95)'; cg.lineWidth = 2; cg.lineCap = 'round';
    for (var i = 0; i < 6; i++) {
      var a = i * TAU / 6;
      cg.beginPath(); cg.moveTo(20, 20); cg.lineTo(20 + Math.cos(a) * 16, 20 + Math.sin(a) * 16);
      var bx = 20 + Math.cos(a) * 9, by = 20 + Math.sin(a) * 9;
      cg.moveTo(bx, by); cg.lineTo(bx + Math.cos(a + 0.8) * 5, by + Math.sin(a + 0.8) * 5);
      cg.moveTo(bx, by); cg.lineTo(bx + Math.cos(a - 0.8) * 5, by + Math.sin(a - 0.8) * 5);
      cg.stroke();
    }
    flakeSprites.crystal = cr;
    return flakeSprites;
  }

  def('snowfall', {
    ambient: function (w) {
      var st = w.st, sprites = getFlakes();
      var density = XV.PROGRESSION.snowfall(st.day);
      var n = Math.round(w.Q.snow * density);
      var crystals = st.day === 1 ? 9 : Math.round(4 * w.Q.extras);
      var eve = st.finale;
      var flakes = [];
      function make(f, top) {
        var size = Math.random();
        f.k = size < 0.55 ? 0 : size < 0.88 ? 1 : 2;
        f.x = Math.random() * XV.W;
        f.y = top ? -10 : Math.random() * XV.H;
        f.vy = 22 + f.k * 18 + Math.random() * 12;
        f.sway = 10 + Math.random() * 20;
        f.ph = Math.random() * TAU;
        f.gold = eve && Math.random() < 0.12;
        return f;
      }
      for (var i = 0; i < n; i++) flakes.push(make({}, false));
      var big = [];
      for (var j = 0; j < crystals; j++) big.push({ x: Math.random() * XV.W, y: Math.random() * XV.H, vy: U.rand(14, 22), ph: Math.random() * TAU, rot: Math.random() * 6, s: U.rand(0.6, 1.1) });
      return {
        layer: 'top', z: 5000,
        update: function (t, dt) {
          var wind = Math.sin(t * 0.07) * 8;
          for (var i = 0; i < flakes.length; i++) {
            var f = flakes[i];
            f.y += f.vy * dt;
            f.x += (Math.sin(t * 0.7 + f.ph) * f.sway * 0.5 + wind) * dt;
            if (f.y > XV.H + 10) make(f, true);
            if (f.x < -10) f.x += XV.W + 20; else if (f.x > XV.W + 10) f.x -= XV.W + 20;
          }
          for (var j = 0; j < big.length; j++) {
            var b = big[j];
            b.y += b.vy * dt; b.x += (Math.sin(t * 0.5 + b.ph) * 14 + wind) * dt; b.rot += dt * 0.4;
            if (b.y > XV.H + 20) { b.y = -20; b.x = Math.random() * XV.W; }
          }
        },
        draw: function (ctx, t) {
          for (var i = 0; i < flakes.length; i++) {
            var f = flakes[i], sp = sprites[f.k], r = sp.width / 2;
            if (f.gold) U.glow(ctx, f.x, f.y, 6, '#ffe08a', 0.9);
            else ctx.drawImage(sp, f.x - r, f.y - r);
          }
          for (var j = 0; j < big.length; j++) {
            var b = big[j];
            ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot); ctx.scale(b.s, b.s);
            ctx.drawImage(sprites.crystal, -20, -20);
            ctx.restore();
          }
        }
      };
    }
  });

  // =================================================================
  // DAG 2 – nissene som rusler rundt (og titter frem)
  // =================================================================
  function Wanderer(i, w) {
    this.w = w;
    this.x = U.rand(180, 1740); this.y = U.rand(802, 834); this.z = this.y;
    this.ty = this.y; this.tx = this.x;
    this.dir = U.chance(0.5) ? 1 : -1;
    this.phase = 0; this.state = 'idle'; this.timer = U.rand(0.5, 2.5); this.dur = 1;
    this.coat = COATS[i % COATS.length]; this.hat = HATS[i % HATS.length];
    this.beard = i === 1;
    this.layer = 'mid';
  }
  Wanderer.prototype.next = function () {
    var r = Math.random();
    if (this.state !== 'walk' && r < 0.55) {
      this.state = 'walk';
      this.tx = U.clamp(this.x + U.rand(-520, 520), 90, 1830);
      this.ty = U.rand(802, 834);
    } else if (r < 0.72) { this.state = 'wave'; this.dur = this.timer = 2.6; }
    else if (r < 0.86) { this.state = 'jump'; this.dur = this.timer = 1.4; }
    else { this.state = 'idle'; this.dur = this.timer = U.rand(1.5, 3.5); }
  };
  Wanderer.prototype.update = function (t, dt) {
    if (this.state === 'walk') {
      var d = this.tx - this.x;
      if (Math.abs(d) < 3) { this.state = 'idle'; this.timer = U.rand(0.6, 2); }
      else {
        this.dir = d > 0 ? 1 : -1;
        this.x += this.dir * 44 * dt;
        this.phase += dt * 1.7;
        this.y += (this.ty - this.y) * Math.min(1, dt * 0.8);
      }
    } else {
      this.timer -= dt;
      if (this.state === 'idle' && this.timer < this.dur / 2 && !this.turned) { this.turned = true; if (Math.random() < 0.4) this.dir *= -1; }
      if (this.timer <= 0) { this.turned = false; this.next(); }
    }
    this.z = this.y;
  };
  Wanderer.prototype.draw = function (ctx, t) {
    var by = 0, pose = 'idle';
    if (this.w.flags.santaOverhead) pose = 'cheer';
    else if (this.state === 'walk') pose = 'walk';
    else if (this.state === 'wave') pose = 'wave';
    else if (this.state === 'jump') {
      var p = 1 - this.timer / this.dur;
      by = -Math.abs(Math.sin(p * TAU)) * 22;
      pose = 'cheer';
    }
    A.shadow(ctx, this.x, this.y, 13 + by * 0.15, 0.22);
    A.elf(ctx, { x: this.x, y: this.y + by, s: ELF_S, pose: pose, phase: this.phase, t: t + this.x * 0.01, coat: this.coat, hat: this.hat, beard: this.beard, flip: this.dir < 0 });
  };

  def('elves', {
    ambient: function (w) {
      var n = XV.PROGRESSION.elves(w.st.day);
      var list = [];
      for (var i = 0; i < n; i++) list.push(new Wanderer(i, w));
      if (w.st.isSpot('elves')) { list[0].state = 'wave'; list[0].timer = list[0].dur = 3; list[0].x = 960 + 230; }
      return list;
    }
  });

  def('peekers', {
    events: [{
      every: [20, 45], spot: [7, 12], big: false,
      start: function (w) {
        var st = w.st;
        var spots = [
          { x0: G.snowman.x, x1: G.snowman.x + 50, y: G.snowman.y - 12, dir: 1, who: ['elf', 'hare'], need: 'snowman' },
          { x0: G.cabin.x + 40, x1: G.cabin.x - 34, y: G.cabin.y - 16, dir: -1, who: ['elf', 'fox'] },
          { x0: G.gingerbread.x, x1: G.gingerbread.x - 96, y: G.gingerbread.y - 8, dir: -1, who: ['elf', 'hare'], need: 'gingerbread' },
          { x0: 846, x1: 806, y: 772, dir: -1, who: ['elf'], clip: [0, 0, 818, 1080] },
          { x0: 314, x1: 280, y: 770, dir: -1, who: ['elf'], clip: [0, 0, 288, 1080] },
          { x0: 1606, x1: 1642, y: 770, dir: 1, who: ['elf'], clip: [1632, 0, 300, 1080] },
          { vertical: true, x: 190, y0: 968, y1: 906, dir: 1, who: ['elf', 'hare'] }
        ].filter(function (s) { return !s.need || st.has(s.need); });
        var s = U.pick(spots);
        var who = U.pick(s.who.filter(function (k) {
          return k === 'elf' || (k === 'hare' && st.has('hare')) || (k === 'fox' && st.has('fox'));
        }));
        var coat = U.pick(COATS), dur = 6;
        var inst = {
          layer: 'mid', z: s.vertical ? s.y1 : s.y,
          update: function (t) { return t - inst.startedAt < dur; },
          draw: function (ctx, t) {
            var age = t - inst.startedAt;
            var e = U.envelope(age / dur, 0.17, 0.17);
            var x = s.vertical ? s.x : U.lerp(s.x0, s.x1, e);
            var y = s.vertical ? U.lerp(s.y0, s.y1, e) : s.y;
            var tilt = Math.sin(age * 2.2) * 0.06 * e;
            if (s.clip) { ctx.save(); ctx.beginPath(); ctx.rect(s.clip[0], s.clip[1], s.clip[2], s.clip[3]); ctx.clip(); }
            var flip = s.dir < 0;
            if (who === 'elf') {
              var waving = age > 1.4 && age < 3.8;
              A.elf(ctx, { x: x, y: y, s: ELF_S, pose: waving ? 'wave' : 'idle', t: t, coat: coat, flip: flip, rot: tilt * (flip ? -1 : 1) });
            } else if (who === 'hare') {
              A.hare(ctx, { x: x, y: y, s: 1, t: t * 3, flip: flip });
            } else {
              A.fox(ctx, { x: x, y: y, s: 1, t: t, flip: flip });
            }
            if (s.clip) ctx.restore();
          }
        };
        return inst;
      }
    }]
  });

  // =================================================================
  // DAG 3 – hare
  // =================================================================
  def('hare', {
    events: [{
      every: [45, 90], spot: [8, 16], big: true,
      start: function (w) {
        var dir = U.chance(0.5) ? 1 : -1;
        var y = U.rand(1028, 1040);
        var x = dir > 0 ? -40 : XV.W + 40;
        var hopDur = 0.42, hopLen = 46;
        var state = 'hop', k = 0, pause = 0, hopsLeft = U.randInt(3, 7);
        var inst = {
          layer: 'top', z: y,
          update: function (t, dt) {
            if (state === 'hop') {
              k += dt / hopDur;
              x += dir * hopLen * dt / hopDur;
              if (k >= 1) {
                k = 0; hopsLeft--;
                if (hopsLeft <= 0) { state = 'sit'; pause = U.rand(1.2, 2.8); hopsLeft = U.randInt(3, 8); }
              }
            } else {
              pause -= dt;
              if (pause <= 0) state = 'hop';
            }
            return dir > 0 ? x < XV.W + 60 : x > -60;
          },
          draw: function (ctx, t) {
            var hy = state === 'hop' ? -Math.sin(k * Math.PI) * 20 : 0;
            A.shadow(ctx, x, y, 16, 0.2);
            A.hare(ctx, { x: x, y: y + hy, s: 1.15, hop: state === 'hop' ? k : undefined, t: t * 2, flip: dir < 0 });
          }
        };
        return inst;
      }
    }]
  });

  // DAG 4 – lys i husene (kun statisk: se scene.js)
  def('houseLights', {});

  // =================================================================
  // DAG 5 – snømann
  // =================================================================
  def('snowman', {
    ambient: function (w) {
      var S = G.snowman, spot = w.st.isSpot('snowman');
      var next = U.rand(3, 8), waveStart = -10;
      return {
        layer: 'top', z: S.y - 1,
        update: function (t) {
          if (t > next) { waveStart = t; next = t + (spot ? U.rand(7, 12) : U.rand(14, 35)); }
        },
        draw: function (ctx, t) {
          var k = (t - waveStart) / 3.2;
          var e = U.envelope(k, 0.2, 0.25);
          var ang = 0.15 - e * 1.0 + Math.sin(t * 9) * 0.35 * e;
          A.snowmanArm(ctx, S.x, S.y, S.s, ang);
        }
      };
    },
    events: [{
      // "En snømann bygges": en nisse ruller en snøball bort til snømannen
      every: [140, 260], spot: [10, 16], big: true,
      start: function (w) {
        var S = G.snowman, dur = 12;
        var x0 = S.x - 330, x1 = S.x - 80, y = S.y + 30;
        var coat = U.pick(COATS), burstDone = false;
        var inst = {
          layer: 'top', z: y,
          update: function (t) {
            var age = t - inst.startedAt;
            if (age > 7 && !burstDone) {
              burstDone = true;
              w.burst(S.x, S.y - 120, { n: 16, layer: 'top', speed: 90, life: 1.6, size: 7, colors: ['#ffffff', '#fff3b0', '#cfe3ff'] });
            }
            return age < dur;
          },
          draw: function (ctx, t) {
            var age = t - inst.startedAt;
            var a = U.envelope(age / dur, 0.05, 0.08);
            ctx.globalAlpha = a;
            var mk = U.smooth(U.clamp(age / 6.5, 0, 1));
            var bx = U.lerp(x0, x1, mk);
            var r = 12 + mk * 16;
            if (age < 7.2) {
              A.shadow(ctx, bx + 30, y, r + 4, 0.2);
              A.elf(ctx, { x: bx, y: y, s: ELF_S, pose: age < 6.5 ? 'hold' : 'cheer', phase: age * 1.5, walk: age < 6.5, t: t, coat: coat });
              ctx.save(); ctx.translate(bx + 22 + r, y - r); ctx.rotate(bx * 0.05);
              A.circle(ctx, 0, 0, r, '#f4f7ff');
              A.circle(ctx, r * 0.25, r * 0.25, r * 0.7, 'rgba(200,214,240,0.6)');
              ctx.restore();
            } else {
              var jy = -Math.abs(Math.sin((age - 7) * 6)) * 18;
              A.elf(ctx, { x: x1, y: y + jy, s: ELF_S, pose: 'cheer', t: t, coat: coat });
            }
            ctx.globalAlpha = 1;
          }
        };
        return inst;
      }
    }]
  });

  // =================================================================
  // DAG 6 – aking
  // =================================================================
  def('sledding', {
    events: [{
      every: [30, 60], spot: [5, 9], big: false,
      start: function (w) {
        var H = G.hill, tandem = U.chance(0.3);
        var coats = [U.pick(COATS), U.pick(COATS)];
        var sledCol = U.pick(['#c8333a', '#2f6e4a', '#3d6a9e', '#e0a945']);
        var tRide = 3.4, tSlide = 1.2, tCheer = 1.6, tOut = 0.8, tIn = 0.6;
        var dur = tIn + tRide + tSlide + tCheer + tOut;
        var lastSpray = 0;
        var inst = {
          layer: 'top', z: 960,
          update: function (t) {
            var age = t - inst.startedAt;
            if (age > tIn && age < tIn + tRide + tSlide && t - lastSpray > 0.08) {
              lastSpray = t;
              var p = inst.pos;
              if (p) w.burst(p[0] - 18, p[1], { n: 1, kind: 'dot', layer: 'top', speed: 30, up: -20, g: 60, life: 0.7, size: 3, colors: ['#ffffff', '#e8eefc'] });
            }
            return age < dur;
          },
          draw: function (ctx, t) {
            var age = t - inst.startedAt;
            var pos, rot = 0, alpha = 1, pose = 'sit';
            var end = H.at(1);
            if (age < tIn) { pos = H.at(0); alpha = age / tIn; }
            else if (age < tIn + tRide) {
              var k = U.easeIn((age - tIn) / tRide);
              pos = H.at(k);
              var p2 = H.at(Math.min(1, k + 0.02));
              rot = Math.atan2(p2[1] - pos[1], p2[0] - pos[0] + 0.001);
            } else if (age < tIn + tRide + tSlide) {
              var s = U.easeOut((age - tIn - tRide) / tSlide);
              pos = [end[0] + s * 70, end[1] + s * 12];
              rot = 0.18 * (1 - s);
            } else {
              pos = [end[0] + 70, end[1] + 12];
              pose = 'cheer';
              alpha = 1 - U.clamp((age - (dur - tOut)) / tOut, 0, 1);
            }
            inst.pos = pos;
            ctx.globalAlpha = alpha;
            ctx.save(); ctx.translate(pos[0], pos[1]); ctx.rotate(rot);
            A.sled(ctx, 0, 0, 1.1, 0, sledCol);
            if (pose === 'cheer') {
              A.elf(ctx, { x: 10, y: -6, s: ELF_S, pose: 'cheer', t: t, coat: coats[0] });
              if (tandem) A.elf(ctx, { x: -12, y: -6, s: ELF_S * 0.9, pose: 'cheer', t: t + 0.5, coat: coats[1] });
            } else {
              if (tandem) A.elf(ctx, { x: -14, y: -9, s: ELF_S * 0.9, pose: 'sit', coat: coats[1] });
              A.elf(ctx, { x: 2, y: -9, s: ELF_S, pose: 'sit', coat: coats[0] });
            }
            ctx.restore();
            ctx.globalAlpha = 1;
          }
        };
        return inst;
      }
    }]
  });

  // =================================================================
  // DAG 7 – reinsdyr på besøk
  // =================================================================
  def('reindeer', {
    events: [{
      every: [70, 130], spot: [10, 18], big: true,
      start: function (w) {
        var dir = U.chance(0.5) ? 1 : -1;
        var y = U.rand(820, 836);
        var x = dir > 0 ? -80 : XV.W + 80;
        var stops = [U.rand(300, 800), U.rand(1100, 1600)];
        var state = 'walk', timer = 0, phase = 0, graze = 0;
        var inst = {
          layer: 'mid', z: y,
          update: function (t, dt) {
            if (state === 'walk') {
              x += dir * 58 * dt; phase += dt * 1.3;
              graze = Math.max(0, graze - dt * 2);
              var target = dir > 0 ? stops[0] : XV.W - stops[0];
              if (stops.length && (dir > 0 ? x >= target : x <= target)) {
                stops.shift(); state = 'stop'; timer = U.rand(3, 5);
              }
            } else {
              timer -= dt;
              graze = Math.min(1, graze + dt * 1.5);
              if (timer < 0.6) graze = Math.max(0, graze - dt * 3);
              if (timer <= 0) state = 'walk';
            }
            return dir > 0 ? x < XV.W + 120 : x > -120;
          },
          draw: function (ctx, t) {
            A.shadow(ctx, x, y, 40, 0.22);
            A.reindeer(ctx, { x: x, y: y, s: 0.9, walk: state === 'walk', phase: phase, headDown: graze * (0.75 + Math.sin(t * 5) * 0.05), flip: dir < 0, t: t });
          }
        };
        return inst;
      }
    }]
  });

  // =================================================================
  // DAG 8 – pepperkakehuset åpner
  // =================================================================
  def('gingerbread', {
    events: [{
      every: [35, 70], spot: [8, 14], big: false,
      start: function () {
        var gb = G.gingerbread, dur = 9;
        var inst = {
          layer: 'top', z: gb.y + 6,
          update: function (t) { return t - inst.startedAt < dur; },
          draw: function (ctx, t) {
            var age = t - inst.startedAt;
            var out = U.envelope(age / dur, 0.25, 0.25);
            var x = gb.x + out * 46, y = gb.y + 2 + out * 10;
            var walking = (age < 2.25 || age > dur - 2.25);
            ctx.globalAlpha = U.clamp(out * 3, 0, 1);
            A.shadow(ctx, x, y, 12, 0.2);
            A.gingerMan(ctx, { x: x, y: y, s: 1.15, walk: walking, phase: age * 1.6, wave: !walking, t: t, flip: age > dur / 2 && walking });
            ctx.globalAlpha = 1;
          }
        };
        return inst;
      }
    }]
  });
})(window.XV);
