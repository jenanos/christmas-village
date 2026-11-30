/*
 * features-advent.js – dag 9–24.
 */
(function (XV) {
  'use strict';
  var U = XV.util, A = XV.art, G = XV.geo, L = XV.LAYOUT, TAU = U.TAU;
  var def = XV.defineFeature;
  var COATS = XV.ELF_COATS, HATS = XV.ELF_HATS;
  var ELF_S = 0.85;

  // =================================================================
  // DAG 9 – fuglebrett
  // =================================================================
  def('birdFeeder', {
    ambient: function (w) {
      var F = G.feeder, spot = w.st.isSpot('birdFeeder');
      var types = ['bullfinch', 'tit', 'bullfinch', 'tit', 'sparrow', 'bullfinch'];
      var n = spot ? 6 : 4;
      var birds = [];
      for (var i = 0; i < n; i++) {
        birds.push({ type: types[i], state: 'away', timer: U.rand(0.5, 5), x: 0, y: 0, k: 0, dir: 1, ph: Math.random(), peckT: 0, z: F.y });
      }
      function bez(a, c, b, k) {
        var it = 1 - k;
        return [it * it * a[0] + 2 * it * k * c[0] + k * k * b[0], it * it * a[1] + 2 * it * k * c[1] + k * k * b[1]];
      }
      return {
        layer: 'top', z: F.y + 1,
        update: function (t, dt) {
          for (var i = 0; i < birds.length; i++) {
            var b = birds[i];
            if (b.state === 'away') {
              b.timer -= dt;
              if (b.timer <= 0) {
                var side = U.chance(0.5) ? 1 : -1;
                b.from = [F.x + side * U.rand(300, 700), U.rand(640, 780)];
                b.to = [U.rand(F.x0 + 6, F.x1 - 6), F.trayY - 8];
                b.ctrl = [(b.from[0] + b.to[0]) / 2, Math.min(b.from[1], b.to[1]) - 70];
                b.state = 'in'; b.k = 0; b.dir = b.to[0] > b.from[0] ? 1 : -1;
              }
            } else if (b.state === 'in' || b.state === 'out') {
              b.k += dt / 1.7;
              var p = bez(b.from, b.ctrl, b.to, U.smooth(b.k));
              b.x = p[0]; b.y = p[1];
              if (b.k >= 1) {
                if (b.state === 'in') { b.state = 'perch'; b.timer = U.rand(4, 11); b.hop = U.rand(0.8, 2); }
                else { b.state = 'away'; b.timer = spot ? U.rand(1.5, 5) : U.rand(4, 12); }
              }
            } else {
              b.timer -= dt; b.hop -= dt;
              b.peckT = (Math.sin(t * 9 + b.ph * 10) > 0.6) ? 1 : 0;
              if (b.hop <= 0) {
                b.hop = U.rand(0.8, 2.2);
                var nx = U.clamp(b.x + U.rand(-16, 16), F.x0 + 6, F.x1 - 6);
                b.dir = nx > b.x ? 1 : -1; b.x = nx;
              }
              if (b.timer <= 0) {
                var s2 = U.chance(0.5) ? 1 : -1;
                b.from = [b.x, b.y];
                b.to = [F.x + s2 * U.rand(400, 800), U.rand(560, 740)];
                b.ctrl = [(b.from[0] + b.to[0]) / 2, b.from[1] - 60];
                b.state = 'out'; b.k = 0; b.dir = s2;
              }
            }
          }
        },
        draw: function (ctx, t) {
          for (var i = 0; i < birds.length; i++) {
            var b = birds[i];
            if (b.state === 'away') continue;
            var flying = b.state !== 'perch';
            A.bird(ctx, { x: b.x, y: b.y, s: 1.25, type: b.type, flap: flying ? t * 3.6 + b.ph : undefined, peck: flying ? 0 : b.peckT, flip: b.dir < 0 });
          }
        }
      };
    }
  });

  // =================================================================
  // DAG 10 – snøballkrig
  // =================================================================
  function drawFort(ctx, x, y, w, s) {
    var h = 26 * s, r = 8 * s;
    ctx.fillStyle = '#eef3fe';
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x - w / 2 + 6 * s, y - h); ctx.lineTo(x + w / 2 - 6 * s, y - h); ctx.lineTo(x + w / 2, y);
    ctx.closePath(); ctx.fill();
    for (var i = 0; i < 6; i++) A.circle(ctx, x - w / 2 + 10 * s + i * (w - 20 * s) / 5, y - h, r, '#f6f9ff');
    ctx.fillStyle = 'rgba(160,180,220,0.35)'; ctx.fillRect(x - w / 2 + 4 * s, y - h / 2, w - 8 * s, 2 * s);
    A.ellipse(ctx, x, y, w * 0.55, 6 * s, 0, 'rgba(70,90,150,0.15)');
  }

  def('snowballFight', {
    events: [{
      every: [80, 150], spot: [10, 16], big: true,
      start: function (w) {
        // Midt i forgrunnen når det er ledig, ellers på veien (reinsdyrene står i midten fra dag 19)
        var busy = w.st.has('reindeerTeam') || w.st.has('sleighReady');
        var S = busy ? 1 : 1.3, Y = busy ? 832 : 978, X0 = busy ? 150 : 812, X1 = busy ? 400 : 1108;
        var dur = 18;
        var forts = [{ x: X0, y: Y + 12 * S }, { x: X1, y: Y + 12 * S }];
        var elves = [
          { x: X0 - 24 * S, y: Y, dir: 1, fort: 0 }, { x: X0 + 26 * S, y: Y + 3, dir: 1, fort: 0 },
          { x: X1 - 24 * S, y: Y, dir: -1, fort: 1 }, { x: X1 + 26 * S, y: Y + 3, dir: -1, fort: 1 }
        ];
        elves.forEach(function (e, i) {
          e.coat = COATS[(i * 2 + 1) % COATS.length]; e.hat = HATS[i];
          e.state = 'duck'; e.timer = U.rand(0.4, 2.2); e.up = 0; e.k = 0; e.flinch = 0;
        });
        var balls = [];
        var inst = {
          layer: busy ? 'mid' : 'top', z: Y + 12 * S,
          update: function (t, dt) {
            var age = t - inst.startedAt;
            elves.forEach(function (e) {
              e.flinch = Math.max(0, e.flinch - dt * 2);
              if (age > dur - 2) e.state = 'duck';
              if (e.state === 'duck') {
                e.up = Math.max(0, e.up - dt * 4);
                e.timer -= dt;
                if (e.timer <= 0 && age < dur - 3) e.state = 'rise';
              } else if (e.state === 'rise') {
                e.up = Math.min(1, e.up + dt * 4);
                if (e.up >= 1) { e.state = 'throw'; e.k = 0; e.thrown = false; }
              } else if (e.state === 'throw') {
                e.k += dt / 0.55;
                if (e.k >= 0.72 && !e.thrown) {
                  e.thrown = true;
                  var foes = elves.filter(function (o) { return o.dir !== e.dir; });
                  var tg = U.pick(foes);
                  balls.push({ x0: e.x + e.dir * 14 * S, y0: e.y - 52 * S, tg: tg, x1: tg.x, y1: tg.y - 40 * S, k: 0, d: U.rand(0.8, 1.05) });
                }
                if (e.k >= 1) { e.state = 'look'; e.timer = 0.7; }
              } else if (e.state === 'look') {
                e.timer -= dt;
                if (e.timer <= 0) { e.state = 'duck'; e.timer = U.rand(0.8, 2.4); }
              }
            });
            for (var i = balls.length - 1; i >= 0; i--) {
              var b = balls[i];
              b.k += dt / b.d;
              if (b.k >= 1) {
                balls.splice(i, 1);
                var hit = b.tg.up > 0.5 && Math.random() < 0.6;
                var px = hit ? b.tg.x : b.x1 - b.tg.dir * 22 * S, py = hit ? b.tg.y - 46 * S : b.tg.y - 6;
                if (hit) b.tg.flinch = 1;
                w.burst(px, py, { n: 8, kind: 'dot', layer: inst.layer, speed: 70, up: -40, g: 160, life: 0.6, size: 3.5, colors: ['#ffffff', '#e3ebfb'] });
              }
            }
            return age < dur;
          },
          draw: function (ctx, t) {
            var age = t - inst.startedAt;
            ctx.globalAlpha = U.envelope(age / dur, 0.05, 0.05);
            elves.forEach(function (e) {
              var f = forts[e.fort];
              ctx.save();
              ctx.beginPath(); ctx.rect(0, 0, XV.W, f.y - 4); ctx.clip();
              var yy = e.y + (1 - e.up) * 34 * S - e.flinch * 6;
              A.elf(ctx, { x: e.x, y: yy, s: ELF_S * S, pose: e.state === 'throw' ? 'throw' : (e.flinch > 0.3 ? 'cheer' : 'idle'), k: e.k, t: t, coat: e.coat, hat: e.hat, flip: e.dir < 0, rot: e.flinch * 0.2 * -e.dir });
              ctx.restore();
            });
            forts.forEach(function (f) { drawFort(ctx, f.x, f.y, 104 * S, S); });
            balls.forEach(function (b) {
              var x = U.lerp(b.x0, b.x1, b.k), y = U.lerp(b.y0, b.y1, b.k) - Math.sin(b.k * Math.PI) * 80 * S;
              A.circle(ctx, x, y, 6 * S, '#ffffff');
              A.circle(ctx, x + 1.5 * S, y + 1.5 * S, 3 * S, 'rgba(180,196,232,0.8)');
            });
            ctx.globalAlpha = 1;
          }
        };
        return inst;
      }
    }]
  });

  // =================================================================
  // DAG 11 – julegavefabrikk (DAG 20: julenissens verksted)
  // =================================================================
  def('giftFactory', {
    ambient: function (w) {
      var F = G.factory, busy = w.st.has('workshop');
      var gifts = [], acc = 0, every = busy ? 1.7 : 3.2;
      return {
        layer: 'top', z: F.y - 20,
        update: function (t, dt) {
          acc += dt;
          if (acc > every) {
            acc = 0;
            gifts.push({ x: F.belt.x1 + 40, w: U.rand(14, 22), h: U.rand(12, 20), c: U.pick(A.GIFT_COLORS), drop: 0 });
          }
          for (var i = gifts.length - 1; i >= 0; i--) {
            var g = gifts[i];
            if (g.x > F.belt.x0) g.x -= (busy ? 34 : 24) * dt;
            else {
              g.drop += dt * 2.2;
              g.x = U.lerp(F.belt.x0, F.x + 19, Math.min(1, g.drop));
              if (g.drop > 1.2) gifts.splice(i, 1);
            }
          }
        },
        draw: function (ctx, t) {
          // Tannhjul i det runde vinduet
          var gr = F.gear, rot = t * (busy ? 1.4 : 0.7);
          ctx.save(); ctx.translate(gr.x, gr.y); ctx.rotate(rot);
          ctx.fillStyle = '#b08a3c';
          for (var i = 0; i < 8; i++) { ctx.rotate(TAU / 8); ctx.fillRect(-3.5, -21, 7, 7); }
          A.circle(ctx, 0, 0, 16, '#c9a64a');
          A.circle(ctx, 0, 0, 6, '#ffe7a8');
          ctx.restore();
          for (var j = 0; j < gifts.length; j++) {
            var g = gifts[j];
            var y = F.belt.y;
            var a = 1;
            if (g.drop > 0) { y = F.belt.y + U.easeIn(Math.min(1, g.drop)) * 14; a = 1 - U.clamp(g.drop - 0.9, 0, 0.3) / 0.3; }
            if (g.x > F.hatch.x + F.hatch.w) continue;
            ctx.globalAlpha = a;
            A.gift(ctx, g.x, y, g.w, g.h, g.c);
            ctx.globalAlpha = 1;
          }
        }
      };
    }
  });

  def('workshop', {
    ambient: function (w) {
      var F = G.factory;
      var bx = F.x + 120, by = F.y + 34;
      var lastHit = 0;
      return {
        layer: 'top', z: by,
        update: function (t) {
          var phase = (t * 6 / Math.PI) % 2;
          if (phase < 0.1 && t - lastHit > 0.3) {
            lastHit = t;
            w.burst(bx + 18, by - 30, { n: 3, layer: 'top', speed: 70, up: -30, life: 0.6, size: 4, colors: ['#ffe08a', '#ffb347', '#ffffff'] });
          }
        },
        draw: function (ctx, t) {
          // Arbeidsbenk
          ctx.fillStyle = '#7a4a2c'; ctx.fillRect(bx + 4, by - 26, 44, 6);
          ctx.fillStyle = '#55311d'; ctx.fillRect(bx + 8, by - 20, 4, 20); ctx.fillRect(bx + 40, by - 20, 4, 20);
          // Leketog på benken
          ctx.fillStyle = '#3d6a9e'; ctx.fillRect(bx + 14, by - 38, 18, 12);
          ctx.fillStyle = '#c8333a'; ctx.fillRect(bx + 30, by - 34, 10, 8);
          A.circle(ctx, bx + 18, by - 26, 3.5, '#2b2b33'); A.circle(ctx, bx + 34, by - 26, 3.5, '#2b2b33');
          A.shadow(ctx, bx - 8, by, 14, 0.2);
          A.elf(ctx, { x: bx - 8, y: by, s: ELF_S, pose: 'hammer', t: t, coat: '#2f6e4a', beard: true });
        }
      };
    }
  });

  // =================================================================
  // DAG 12 – nordlys
  // =================================================================
  var auroraSprite = null;
  function getAurora() {
    if (auroraSprite) return auroraSprite;
    var c = U.makeCanvas(32, 256), g = c.getContext('2d');
    var v = g.createLinearGradient(0, 0, 0, 256);
    v.addColorStop(0, 'rgba(170,110,255,0)');
    v.addColorStop(0.35, 'rgba(120,150,255,0.25)');
    v.addColorStop(0.75, 'rgba(90,255,180,0.75)');
    v.addColorStop(0.9, 'rgba(160,255,200,0.95)');
    v.addColorStop(1, 'rgba(120,255,190,0)');
    g.fillStyle = v; g.fillRect(0, 0, 32, 256);
    g.globalCompositeOperation = 'destination-in';
    var h = g.createLinearGradient(0, 0, 32, 0);
    h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = h; g.fillRect(0, 0, 32, 256);
    auroraSprite = c;
    return c;
  }

  def('aurora', {
    ambient: function (w) {
      var st = w.st;
      var I = st.day === 12 ? 1 : (st.isChristmasEve || st.afterChristmas) ? 0.8 : 0.34;
      var step = w.Q.extras < 1 ? 40 : (w.Q.fps > 40 ? 22 : 28);
      var sprite = getAurora();
      var ribbons = [
        { y: 215, amp: 46, f1: 0.0031, f2: 0.0093, sp: 0.11, ph: 0, a: 1 },
        { y: 150, amp: 36, f1: 0.0024, f2: 0.0071, sp: 0.08, ph: 2.1, a: 0.6 },
        { y: 255, amp: 30, f1: 0.0041, f2: 0.012, sp: 0.14, ph: 4.2, a: 0.45 }
      ];
      return {
        layer: 'mid', z: -300,
        draw: function (ctx, t) {
          var op = ctx.globalCompositeOperation;
          ctx.globalCompositeOperation = 'lighter';
          var sw = step * 1.9;
          for (var r = 0; r < ribbons.length; r++) {
            var R = ribbons[r];
            for (var x = -40; x < XV.W + 40; x += step) {
              var base = R.y + Math.sin(x * R.f1 + t * R.sp + R.ph) * R.amp + Math.sin(x * R.f2 - t * R.sp * 1.7) * R.amp * 0.35;
              var hgt = 150 + 70 * Math.sin(x * 0.006 + t * 0.21 + R.ph);
              var a = I * R.a * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(x * 0.0045 - t * 0.33 + R.ph)));
              a *= 0.25 + 0.75 * U.smooth(Math.abs(x - L.moon.x) / 260);
              ctx.globalAlpha = a;
              ctx.drawImage(sprite, x - sw / 2, base - hgt, sw, hgt);
            }
          }
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = op;
        }
      };
    }
  });

  // =================================================================
  // DAG 13 – Luciatog
  // =================================================================
  def('lucia', {
    events: [{
      every: [25, 40], spot: [4, 8], big: true,
      start: function (w) {
        var hair = ['#f0c86a', '#8a5a3a', '#e6b35a', '#5a3a2a', '#d9a066', '#f3d27a', '#7a4a2c'];
        var roles = ['lucia', 'maid', 'maid', 'maid', 'maid', 'star', 'star'];
        var figs = roles.map(function (r, i) { return { role: r, hair: hair[i], off: i * 52, y: 824 + (i % 2) * 7, seed: i * 1.7 }; });
        var head = -40, Y = 826, nextNote = 0;
        var inst = {
          layer: 'mid', z: Y + 8,
          update: function (t, dt) {
            head += 30 * dt;
            if (t > nextNote) {
              nextNote = t + U.rand(0.8, 1.6);
              var f = U.pick(figs), fx = head - f.off;
              if (fx > 0 && fx < XV.W) w.burst(fx, f.y - 100, { n: 1, kind: 'note', layer: 'mid', speed: 8, up: -32, life: 3, size: 6, colors: ['#fff6d0', '#ffffff', '#ffe08a'] });
            }
            return head - figs[figs.length - 1].off < XV.W + 60;
          },
          draw: function (ctx, t) {
            for (var i = figs.length - 1; i >= 0; i--) {
              var f = figs[i], x = head - f.off;
              if (x < -60 || x > XV.W + 60) continue;
              A.shadow(ctx, x, f.y, 16, 0.2);
              U.glow(ctx, x + 6, f.y - 30, 70, '#ffcf73', 0.18);
              A.luciaFigure(ctx, { x: x, y: f.y, s: 1.3, role: f.role, hair: f.hair, t: t, phase: (head + f.off) * 0.012, seed: f.seed });
            }
          }
        };
        return inst;
      }
    }]
  });

  // =================================================================
  // DAG 14 – juletreet pyntes
  // =================================================================
  def('treeDecorations', {});

  def('treeDecorating', {
    events: [{
      every: [30, 50], spot: [4, 8], big: true,
      start: function (w) {
        var dur = 14, lb = [846, 808], lt = [900, 616];
        var ornCol = U.pick(['#c8333a', '#f2c14e', '#3d78c8', '#9b59b6']);
        var orn = [930, 612], bursted = false;
        var inst = {
          layer: 'mid', z: 810,
          update: function (t) {
            var age = t - inst.startedAt;
            if (age > 5.2 && !bursted) {
              bursted = true;
              w.burst(orn[0], orn[1], { n: 14, layer: 'mid', speed: 80, life: 1.4, size: 7, colors: ['#fff3b0', '#ffffff', ornCol] });
            }
            return age < dur;
          },
          draw: function (ctx, t) {
            var age = t - inst.startedAt;
            ctx.globalAlpha = U.envelope(age / dur, 0.06, 0.06);
            // Stige
            ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 4; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(lb[0] - 12, lb[1]); ctx.lineTo(lt[0] - 12, lt[1]); ctx.moveTo(lb[0] + 12, lb[1]); ctx.lineTo(lt[0] + 12, lt[1]); ctx.stroke();
            ctx.lineWidth = 3;
            for (var r = 1; r < 10; r++) {
              var k = r / 10;
              var rx = U.lerp(lb[0], lt[0], k), ry = U.lerp(lb[1], lt[1], k);
              ctx.beginPath(); ctx.moveTo(rx - 12, ry); ctx.lineTo(rx + 12, ry); ctx.stroke();
            }
            // Klatrende nisse
            var u;
            if (age < 1) u = 0;
            else if (age < 4.6) u = U.smooth((age - 1) / 3.6) * 0.8;
            else if (age < 7) u = 0.8;
            else if (age < 10.4) u = 0.8 * (1 - U.smooth((age - 7) / 3.4));
            else u = 0;
            var ex = U.lerp(lb[0], lt[0], u), ey = U.lerp(lb[1], lt[1], u) + 2;
            var climbing = (age > 1 && age < 4.6) || (age > 7 && age < 10.4);
            var pose = age >= 4.6 && age < 7 ? 'hold' : (age >= 10.4 ? 'cheer' : 'idle');
            A.elf(ctx, { x: ex, y: ey - (climbing ? Math.abs(Math.sin(age * 8)) * 3 : 0), s: ELF_S, pose: pose, t: t, coat: '#3d6a9e', walk: climbing, phase: age * 2 });
            if (age < 5.2 && age > 1) {
              A.circle(ctx, ex + 12, ey - 26, 6, ornCol);
            }
            if (age >= 5.2) {
              var bounce = Math.sin(Math.min(1, (age - 5.2) / 0.8) * Math.PI * 3) * (1 - Math.min(1, (age - 5.2) / 0.8)) * 6;
              ctx.fillStyle = '#c9a64a'; ctx.fillRect(orn[0] - 1.5, orn[1] - 12, 3, 4);
              A.circle(ctx, orn[0], orn[1] + bounce, 8, ornCol);
              A.circle(ctx, orn[0] - 2.5, orn[1] - 2.5 + bounce, 2.5, 'rgba(255,255,255,0.7)');
            }
            // Hjelper på bakken med kurv
            var hx = 780, hy = 822;
            A.shadow(ctx, hx, hy, 14, 0.2);
            A.elf(ctx, { x: hx, y: hy - (age > 5.2 && age < 6.6 ? Math.abs(Math.sin(age * 8)) * 14 : 0), s: ELF_S, pose: age > 5.2 && age < 6.6 ? 'cheer' : 'hold', t: t, coat: '#c8333a', beard: true });
            ctx.fillStyle = '#8a5a34'; ctx.fillRect(hx + 4, hy - 30, 20, 12);
            A.circle(ctx, hx + 9, hy - 31, 4, '#f2c14e'); A.circle(ctx, hx + 18, hy - 31, 4, '#c8333a');
            ctx.globalAlpha = 1;
          }
        };
        return inst;
      }
    }]
  });

  // =================================================================
  // DAG 15 – rev
  // =================================================================
  def('fox', {
    events: [{
      every: [60, 120], spot: [9, 15], big: true,
      start: function (w) {
        var dir = U.chance(0.5) ? 1 : -1, y = U.rand(1030, 1042);
        var x = dir > 0 ? -70 : XV.W + 70;
        var stopAt = U.rand(600, 1300), stopped = false, state = 'trot', timer = 0, phase = 0;
        var inst = {
          layer: 'top', z: y,
          update: function (t, dt) {
            if (state === 'stop') {
              timer -= dt;
              if (timer <= 0) state = 'run';
            } else {
              var sp = state === 'trot' ? 120 : 210;
              x += dir * sp * dt; phase += dt * (state === 'trot' ? 2.2 : 3.4);
              var pos = dir > 0 ? x : XV.W - x;
              if (!stopped && pos > stopAt) { stopped = true; state = 'stop'; timer = U.rand(1.8, 3); }
            }
            return dir > 0 ? x < XV.W + 100 : x > -100;
          },
          draw: function (ctx, t) {
            A.shadow(ctx, x, y, 30, 0.2);
            A.fox(ctx, { x: x, y: y, s: 1.15, run: state !== 'stop', phase: phase, t: t * 2.5, flip: dir < 0 });
          }
        };
        return inst;
      }
    }]
  });

  // =================================================================
  // DAG 16 – julegaver fraktes på en slede
  // =================================================================
  def('giftSled', {
    events: [{
      every: [55, 100], spot: [8, 14], big: true,
      start: function (w) {
        var dir = U.chance(0.5) ? 1 : -1, y = U.rand(834, 842);
        var x = dir > 0 ? -60 : XV.W + 60, phase = 0, coat = U.pick(COATS);
        var load = [];
        for (var i = 0; i < 4; i++) load.push({ w: U.rand(16, 24), h: U.rand(14, 22), c: A.GIFT_COLORS[(i * 3 + 1) % 7] });
        var inst = {
          layer: 'mid', z: y,
          update: function (t, dt) {
            x += dir * 52 * dt; phase += dt * 1.6;
            return dir > 0 ? x < XV.W + 140 : x > -140;
          },
          draw: function (ctx, t) {
            var sx = x - dir * 62;
            A.shadow(ctx, sx, y, 30, 0.2);
            A.shadow(ctx, x, y, 13, 0.2);
            ctx.save(); ctx.translate(sx, y);
            if (dir < 0) ctx.scale(-1, 1);
            A.sled(ctx, 0, 0, 1.3, 0, '#8e5a34');
            var bob = Math.abs(Math.sin(phase * Math.PI * 2)) * 1.5;
            A.gift(ctx, -12, -14 - bob, load[0].w, load[0].h, load[0].c);
            A.gift(ctx, 10, -14, load[1].w, load[1].h, load[1].c, '#f3f0e8');
            A.gift(ctx, -2, -14 - load[0].h - 6 - bob, load[2].w * 0.8, load[2].h * 0.8, load[2].c);
            ctx.restore();
            ctx.strokeStyle = '#5a3a2a'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(sx + dir * 30, y - 14); ctx.lineTo(x - dir * 12, y - 22); ctx.stroke();
            A.elf(ctx, { x: x, y: y, s: ELF_S, pose: 'pull', phase: phase, t: t, coat: coat, flip: dir < 0 });
          }
        };
        return inst;
      }
    }]
  });

  // =================================================================
  // DAG 17 – nissene danser rundt juletreet
  // =================================================================
  def('treeDance', {
    events: [{
      every: [80, 150], spot: [8, 14], big: true,
      start: function (w) {
        var dur = 22, n = 6, cx = G.tree.x, cy = 790, rx = 222, ry = 30;
        var T = G.tree, t4 = T.tiers[4];
        var dancers = [];
        for (var i = 0; i < n; i++) dancers.push({ a0: i * TAU / n, coat: COATS[i % COATS.length], hat: HATS[i % HATS.length] });
        var nextNote = 0;
        var inst = {
          layer: 'mid', z: cy + 2,
          update: function (t) {
            var age = t - inst.startedAt;
            if (t > nextNote && age < dur - 2) {
              nextNote = t + U.rand(0.6, 1.2);
              w.burst(cx + U.rand(-200, 200), cy - 110, { n: 1, kind: 'note', layer: 'mid', speed: 8, up: -30, life: 2.6, size: 6, colors: ['#fff6d0', '#ffffff', '#ffe08a'] });
            }
            return age < dur;
          },
          draw: function (ctx, t) {
            var age = t - inst.startedAt;
            ctx.globalAlpha = U.envelope(age / dur, 0.06, 0.06);
            var rot = age * 0.45;
            var list = dancers.map(function (d, i) {
              var a = d.a0 + rot;
              return { d: d, i: i, x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, back: Math.sin(a) < 0, dir: -Math.sin(a) };
            }).sort(function (p, q) { return p.y - q.y; });
            // Dansere bak treet klippes mot treets silhuett
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, XV.W, XV.H);
            ctx.moveTo(cx, t4[0]); ctx.lineTo(cx + t4[2], t4[1]); ctx.lineTo(cx + 17, t4[1]); ctx.lineTo(cx + 17, T.base + 4);
            ctx.lineTo(cx - 17, T.base + 4); ctx.lineTo(cx - 17, t4[1]); ctx.lineTo(cx - t4[2], t4[1]); ctx.closePath();
            ctx.clip('evenodd');
            list.forEach(function (p) {
              if (!p.back) return;
              var hop = Math.abs(Math.sin(t * 5 + p.i)) * 9;
              A.elf(ctx, { x: p.x, y: p.y - hop, s: ELF_S * 0.9, pose: 'cheer', t: t + p.i, coat: p.d.coat, hat: p.d.hat, flip: p.dir < 0 });
            });
            ctx.restore();
            list.forEach(function (p) {
              if (p.back) return;
              var hop = Math.abs(Math.sin(t * 5 + p.i)) * 9;
              A.shadow(ctx, p.x, p.y, 13, 0.2);
              A.elf(ctx, { x: p.x, y: p.y - hop, s: ELF_S, pose: 'cheer', t: t + p.i, coat: p.d.coat, hat: p.d.hat, flip: p.dir < 0 });
            });
            ctx.globalAlpha = 1;
          }
        };
        return inst;
      }
    }]
  });

  // =================================================================
  // DAG 18 – juletog
  // =================================================================
  def('train', {
    events: [{
      every: [90, 170], spot: [12, 20], big: true,
      start: function (w) {
        var y = L.trackY + 2, x = -80, s = 0.95;
        var cargo = ['gifts', 'tree', 'elves'];
        var puffs = [], lastPuff = 0, sprite = U.glowSprite('#eef2fb');
        var inst = {
          layer: 'top', z: 2000,
          update: function (t, dt) {
            x += 125 * dt;
            if (t - lastPuff > 0.28) {
              lastPuff = t;
              puffs.push({ x: x + 29 * s, y: y - 88 * s, age: 0, r: U.rand(7, 11) });
            }
            for (var i = puffs.length - 1; i >= 0; i--) {
              var p = puffs[i]; p.age += dt; p.y -= 30 * dt; p.x -= 40 * dt;
              if (p.age > 2) puffs.splice(i, 1);
            }
            return (x - 320 < XV.W + 120) || puffs.length > 0;
          },
          draw: function (ctx, t) {
            var wheel = x / 12;
            for (var i = cargo.length - 1; i >= 0; i--) {
              A.trainWagon(ctx, { x: x - 112 - i * 98, y: y, s: s, cargo: cargo[i], wheel: wheel, t: t, color: ['#2f6e4a', '#3d6a9e', '#8e1f2a'][i] });
            }
            A.trainEngine(ctx, { x: x, y: y, s: s, wheel: wheel });
            for (var j = 0; j < puffs.length; j++) {
              var p = puffs[j], k = p.age / 2, r = p.r + k * 26;
              ctx.globalAlpha = (1 - k) * 0.8;
              ctx.drawImage(sprite, p.x - r, p.y - r, r * 2, r * 2);
            }
            ctx.globalAlpha = 1;
          }
        };
        return inst;
      }
    }]
  });

  // =================================================================
  // DAG 19 – reinsdyrene gjør seg klare (DAG 23: spent for sleden)
  // =================================================================
  var SLEIGH = { x: 876, y: 1010 };
  def('reindeerTeam', {
    ambient: function (w) {
      var harnessed = w.st.has('sleighReady');
      var spots = harnessed
        ? [{ x: 990, y: 994, dir: 1 }, { x: 1004, y: 1012, dir: 1 }, { x: 1070, y: 994, dir: 1 }, { x: 1084, y: 1012, dir: 1, rudolph: true }]
        : [{ x: 842, y: 990, dir: 1 }, { x: 930, y: 1006, dir: -1 }, { x: 1010, y: 988, dir: 1, rudolph: true }, { x: 1092, y: 1006, dir: -1 }];
      var list = spots.map(function (s) {
        var r = { s: s, graze: 0, target: 0, timer: U.rand(1, 5), toss: -10, z: s.y, layer: 'top' };
        r.update = function (t, dt) {
          r.timer -= dt;
          if (r.timer <= 0) {
            r.timer = U.rand(2.5, 6);
            r.target = harnessed ? (Math.random() < 0.3 ? 0.35 : 0) : (Math.random() < 0.55 ? 1 : 0);
            if (Math.random() < 0.25) r.toss = t;
          }
          r.graze += (r.target - r.graze) * Math.min(1, dt * 2.5);
        };
        r.draw = function (ctx, t) {
          var toss = U.bump((t - r.toss) / 0.8) * -0.4;
          A.shadow(ctx, s.x, s.y, 40, 0.22);
          A.reindeer(ctx, { x: s.x, y: s.y, s: 0.88, headDown: r.graze * 0.8 + toss, flip: s.dir < 0, harness: harnessed, rudolph: s.rudolph, t: t });
        };
        return r;
      });
      if (harnessed) {
        // Tømmer fra sleden til reinsdyrene
        list.push({
          layer: 'top', z: 1013,
          draw: function (ctx) {
            ctx.strokeStyle = '#7a3a22'; ctx.lineWidth = 2;
            ctx.beginPath();
            spots.forEach(function (s) { ctx.moveTo(SLEIGH.x + 64, SLEIGH.y - 40); ctx.lineTo(s.x + 18, s.y - 50 * 0.88); });
            ctx.stroke();
          }
        });
      } else {
        // En nisse børster pelsen på et av reinsdyrene
        var b = spots[1];
        list.push({
          layer: 'top', z: b.y + 4,
          draw: function (ctx, t) {
            A.shadow(ctx, b.x + 44, b.y + 6, 13, 0.2);
            A.elf(ctx, { x: b.x + 44, y: b.y + 6, s: ELF_S, pose: 'brush', t: t, coat: '#8e5a9c', flip: true });
          }
        });
      }
      return list;
    }
  });

  // =================================================================
  // DAG 21 – ekstra stjerneklar himmel (stjernene er statiske – her: stjerneskudd)
  // =================================================================
  def('starryNight', {
    events: [{
      every: [12, 28], spot: [5, 10], big: false,
      start: function () {
        var x0 = U.rand(250, 1450), y0 = U.rand(30, 190), ang = U.rand(0.3, 0.6);
        var len = U.rand(220, 380), dur = 1.3;
        var vx = Math.cos(ang) * (U.chance(0.5) ? 1 : -1), vy = Math.sin(ang);
        var inst = {
          layer: 'mid', z: -250,
          draw: function (ctx, t) {
            var k = (t - inst.startedAt) / dur;
            var hx = x0 + vx * len * k, hy = y0 + vy * len * k;
            var a = U.bump(k);
            var g = ctx.createLinearGradient(hx, hy, hx - vx * 120, hy - vy * 120);
            g.addColorStop(0, 'rgba(255,255,240,' + a + ')'); g.addColorStop(1, 'rgba(255,255,240,0)');
            ctx.strokeStyle = g; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - vx * 120, hy - vy * 120); ctx.stroke();
            A.sparkle(ctx, hx, hy, 7, '#ffffff', a);
          }
        };
        inst.update = function (t) { return t - inst.startedAt < dur; };
        return inst;
      }
    }]
  });

  // =================================================================
  // DAG 22 – landsbyen fylles med julegaver
  // =================================================================
  def('giftPiles', {
    events: [{
      every: [40, 80], spot: [8, 14], big: false,
      start: function () {
        var a = U.pick(G.houses), b = U.pick(G.houses.filter(function (h) { return h !== a; }));
        var x = a.cx, tx = b.cx, y = U.rand(806, 824), phase = 0;
        var dir = tx > x ? 1 : -1, coat = U.pick(COATS);
        var g = { w: U.rand(20, 26), h: U.rand(16, 22), c: U.pick(A.GIFT_COLORS) };
        var inst = {
          layer: 'mid', z: y,
          update: function (t, dt) { x += dir * 50 * dt; phase += dt * 1.8; return dir > 0 ? x < tx : x > tx; },
          draw: function (ctx, t) {
            A.shadow(ctx, x, y, 13, 0.2);
            A.elf(ctx, { x: x, y: y, s: ELF_S, pose: 'carry', walk: true, phase: phase, t: t, coat: coat, flip: dir < 0 });
            A.gift(ctx, x + dir * 10, y - 36 - Math.abs(Math.cos(phase * TAU)) * 2, g.w, g.h, g.c);
          }
        };
        return inst;
      }
    }]
  });

  // =================================================================
  // DAG 23 – nissen gjør klar sleden
  // =================================================================
  def('sleighReady', {
    ambient: function (w) {
      var nextToss = 3, toss = null;
      var gifts = A.GIFT_COLORS;
      return [{
        layer: 'top', z: 1000,
        update: function (t) {
          if (t > nextToss && !toss) toss = { t0: t, c: U.pick(gifts) };
          if (toss && t - toss.t0 > 1.4) {
            w.burst(SLEIGH.x - 26, SLEIGH.y - 80, { n: 6, layer: 'top', speed: 50, life: 1, size: 5, colors: ['#fff3b0', '#ffffff'] });
            toss = null; nextToss = t + U.rand(2.5, 4.5);
          }
        },
        draw: function (ctx, t) {
          A.shadow(ctx, SLEIGH.x, SLEIGH.y, 80, 0.24);
          A.sleigh(ctx, { x: SLEIGH.x, y: SLEIGH.y, s: 1, sack: true });
          // Julenissen med ønskelisten
          var sx = SLEIGH.x - 110, sy = SLEIGH.y + 8;
          var waving = (t % 14) > 10;
          A.shadow(ctx, sx, sy, 24, 0.24);
          A.santa(ctx, { x: sx, y: sy, s: 1.1, pose: waving ? 'wave' : 'list', t: t });
          // Nisse som kaster gaver opp i sekken
          var ex = SLEIGH.x + 6, ey = SLEIGH.y + 28;
          var k = toss ? (t - toss.t0) / 1.4 : 0;
          A.shadow(ctx, ex, ey, 13, 0.2);
          A.elf(ctx, { x: ex, y: ey, s: ELF_S, pose: toss ? 'throw' : 'idle', k: Math.min(1, k * 2), t: t, coat: '#c46a2f', flip: true });
          if (toss) {
            var gk = U.clamp(k * 1.6 - 0.4, 0, 1);
            if (gk > 0) {
              var gx = U.lerp(ex - 10, SLEIGH.x - 26, gk), gy = U.lerp(ey - 50, SLEIGH.y - 76, gk) - Math.sin(gk * Math.PI) * 50;
              A.gift(ctx, gx, gy, 16, 14, toss.c);
            } else {
              A.gift(ctx, ex - 12, ey - 40, 16, 14, toss.c);
            }
          }
          A.sparkle(ctx, SLEIGH.x + 40, SLEIGH.y - 70, 6, '#fff3b0', 0.5 + 0.5 * Math.sin(t * 3));
        }
      }];
    }
  });

  // =================================================================
  // DAG 24 – julenissen flyr over landsbyen
  // =================================================================
  def('santaFlight', {
    events: [{
      every: [28, 45], spot: [14, 24], big: false,
      start: function (w) {
        var dir = U.chance(0.5) ? 1 : -1;
        var base = U.rand(170, 250), amp = U.rand(20, 40), speed = 210;
        var x = dir > 0 ? -420 : XV.W + 420, lastSpark = 0;
        var inst = {
          layer: 'top', z: -100,
          update: function (t, dt) {
            x += dir * speed * dt;
            var onScreen = x > -100 && x < XV.W + 100;
            w.flags.santaOverhead = onScreen;
            if (t - lastSpark > 0.06 && onScreen) {
              lastSpark = t;
              var y = base + Math.sin(x * 0.004) * amp;
              w.burst(x - dir * 40, y - 10, { n: 1, layer: 'top', speed: 14, up: 12, life: 2, size: 6, colors: ['#fff3b0', '#ffe08a', '#ffffff'] });
            }
            var alive = dir > 0 ? x < XV.W + 460 : x > -460;
            if (!alive) w.flags.santaOverhead = false;
            return alive;
          },
          draw: function (ctx, t) {
            var y = base + Math.sin(x * 0.004) * amp;
            var tilt = Math.cos(x * 0.004) * amp * 0.004 * dir * -1;
            ctx.save(); ctx.translate(x, y);
            if (dir < 0) ctx.scale(-1, 1);
            ctx.rotate(tilt);
            var rs = 0.62;
            var deer = [[125, -4], [182, -9], [239, -4], [296, -9]];
            ctx.strokeStyle = '#d9b46a'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(52, -38); ctx.lineTo(deer[3][0] + 8, deer[3][1] - 32); ctx.stroke();
            deer.forEach(function (d, i) {
              A.reindeer(ctx, { x: d[0], y: d[1] + Math.sin(t * 6 + i) * 3, s: rs, fly: true, phase: t * 1.4 + i * 0.25, rudolph: i === 3, harness: true, t: t });
            });
            A.sleigh(ctx, { x: 0, y: 0, s: 0.78, sack: true });
            A.santaSeated(ctx, -8, -30, 0.78, t, true);
            ctx.restore();
          }
        };
        return inst;
      }
    }]
  });

  def('christmasEve', {
    ambient: function (w) {
      var acc = 0, T = G.tree;
      return {
        layer: 'mid', z: 400,
        update: function (t, dt) {
          acc += dt;
          if (acc > 0.3 / w.Q.extras) {
            acc = 0;
            w.burst(U.rand(40, XV.W - 40), U.rand(650, 900), { n: 1, layer: 'mid', speed: 6, up: -22, life: 4, size: U.rand(4, 7), colors: ['#ffe08a', '#fff6d0', '#ffffff', '#ffb3c1'] });
          }
        },
        draw: function (ctx, t) {
          var p = 0.5 + 0.5 * Math.sin(t * 1.6);
          U.glow(ctx, T.x, T.top - 8, 130 + p * 40, '#ffe08a', 0.25 + p * 0.2);
          for (var i = 0; i < 6; i++) {
            var a = t * 0.6 + i * TAU / 6;
            A.sparkle(ctx, T.x + Math.cos(a) * 52, T.top - 8 + Math.sin(a) * 52, 6, '#fff8d8', 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i)));
          }
        }
      };
    }
  });
})(window.XV);
