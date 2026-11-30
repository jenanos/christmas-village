/*
 * engine.js – kjører de levende elementene.
 *
 * Et element (feature) registreres med XV.defineFeature(id, def):
 *   def.ambient(world)  → objekt eller liste med { layer, z, update(t,dt), draw(ctx,t) }
 *                         Kontinuerlige animasjoner (snø, røyk, peis …).
 *   def.events          → liste med hendelser som gjentas med varierende mellomrom:
 *       { every: [min,max] sekunder mellom hver gang,
 *         spot:  [min,max] når elementet er dagens nyhet (gjentas oftere),
 *         big:   true = beveger seg gjennom landsbyen (maks to samtidig),
 *         start(world) → { layer, z, update(t,dt) → false når ferdig, draw(ctx,t) } }
 *
 * Motoren sørger for at ikke alt skjer samtidig: store hendelser begrenses,
 * og det er alltid et lite opphold mellom hver ny hendelse som starter.
 */
(function (XV) {
  'use strict';
  var U = XV.util, A = XV.art;

  XV.features = {};
  XV.featureOrder = [];
  XV.defineFeature = function (id, def) {
    def.id = id;
    XV.features[id] = def;
    XV.featureOrder.push(id);
  };

  var MAX_BIG = 2;
  var MIN_GAP = 2.5;

  function Engine(st, Q) {
    var self = this;
    this.st = st; this.Q = Q; this.t = 0;
    this.ambients = []; this.scheds = []; this.running = [];
    this.particles = [];
    this.flags = {};
    this.lastStart = -10;
    this.world = {
      st: st, Q: Q, flags: this.flags, engine: this,
      spot: function (id) { return st.isSpot(id); },
      burst: function (x, y, o) { self.burst(x, y, o); },
      now: function () { return self.t; }
    };

    XV.featureOrder.forEach(function (id) {
      if (!st.has(id)) return;
      var def = XV.features[id];
      if (def.ambient) {
        var a = def.ambient(self.world);
        if (a) [].concat(a).forEach(function (item) { if (item) self.ambients.push(item); });
      }
      (def.events || []).forEach(function (ev) {
        var spot = st.isSpot(id);
        var first = spot ? U.rand(2, 5) : U.rand(4, Math.max(6, ev.every[0] * 0.6));
        self.scheds.push({ id: id, ev: ev, spot: spot, nextAt: first, running: false });
      });
    });
  }

  Engine.prototype.interval = function (s) {
    var r = s.spot ? (s.ev.spot || [s.ev.every[0] * 0.35, s.ev.every[1] * 0.35]) : s.ev.every;
    return U.rand(r[0], r[1]);
  };

  Engine.prototype.update = function (t, dt) {
    var i;
    this.t = t;
    for (i = this.running.length - 1; i >= 0; i--) {
      var r = this.running[i];
      if (!r.inst.update(t, dt)) {
        this.running.splice(i, 1);
        r.sched.running = false;
        r.sched.nextAt = t + this.interval(r.sched);
      }
    }
    for (i = 0; i < this.ambients.length; i++) {
      if (this.ambients[i].update) this.ambients[i].update(t, dt);
    }
    if (t - this.lastStart >= MIN_GAP) {
      var bigCount = 0;
      for (i = 0; i < this.running.length; i++) if (this.running[i].sched.ev.big) bigCount++;
      var best = null;
      for (i = 0; i < this.scheds.length; i++) {
        var s = this.scheds[i];
        if (s.running || s.nextAt > t) continue;
        if (s.ev.big && bigCount >= MAX_BIG) continue;
        if (!best || (s.spot && !best.spot) || (s.spot === best.spot && s.nextAt < best.nextAt)) best = s;
      }
      if (best) {
        var inst = best.ev.start(this.world);
        if (inst) {
          inst.startedAt = t;
          best.running = true;
          this.running.push({ sched: best, inst: inst });
          this.lastStart = t;
        } else {
          best.nextAt = t + this.interval(best);
        }
      }
    }
    // Partikler (glitter, noter, snøsprut)
    for (i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) { this.particles.splice(i, 1); continue; }
      p.vy += p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
  };

  Engine.prototype.draw = function (layer, ctx) {
    var list = [], i;
    for (i = 0; i < this.ambients.length; i++) if (this.ambients[i].layer === layer) list.push(this.ambients[i]);
    for (i = 0; i < this.running.length; i++) if (this.running[i].inst.layer === layer) list.push(this.running[i].inst);
    list.sort(function (a, b) { return (a.z || 0) - (b.z || 0); });
    for (i = 0; i < list.length; i++) {
      list[i].draw(ctx, this.t);
      ctx.globalAlpha = 1;
    }
    this.drawParticles(layer, ctx);
  };

  /** Glitter/partikler: x, y, o = { n, layer, colors, speed, life, size, g, kind, up } */
  Engine.prototype.burst = function (x, y, o) {
    o = o || {};
    var n = Math.round((o.n || 10) * (this.Q.extras || 1));
    if (this.particles.length > 220) return;
    for (var i = 0; i < n; i++) {
      var a = o.angle !== undefined ? o.angle + U.rand(-0.5, 0.5) : U.rand(0, U.TAU);
      var sp = (o.speed || 60) * U.rand(0.4, 1);
      this.particles.push({
        x: x + U.rand(-(o.spread || 0), o.spread || 0), y: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + (o.up || 0),
        g: o.g || 0, age: 0, life: (o.life || 1.2) * U.rand(0.7, 1.1),
        size: (o.size || 5) * U.rand(0.6, 1.1),
        col: o.colors ? U.pick(o.colors) : '#fff3b0',
        kind: o.kind || 'sparkle', layer: o.layer || 'top', rot: U.rand(0, 6)
      });
    }
  };

  Engine.prototype.drawParticles = function (layer, ctx) {
    for (var i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      if (p.layer !== layer) continue;
      var k = p.age / p.life;
      var a = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85;
      if (p.kind === 'sparkle') {
        A.sparkle(ctx, p.x, p.y, p.size, p.col, a);
      } else if (p.kind === 'dot') {
        ctx.globalAlpha = a;
        A.circle(ctx, p.x, p.y, p.size, p.col);
        ctx.globalAlpha = 1;
      } else if (p.kind === 'note') {
        ctx.globalAlpha = a;
        drawNote(ctx, p.x + Math.sin(p.age * 3 + p.rot) * 6, p.y, p.size, p.col);
        ctx.globalAlpha = 1;
      }
    }
  };

  function drawNote(ctx, x, y, s, col) {
    A.ellipse(ctx, x, y, s * 0.9, s * 0.65, -0.4, col);
    ctx.fillStyle = col;
    ctx.fillRect(x + s * 0.6, y - s * 3, s * 0.3, s * 3);
    A.poly(ctx, [x + s * 0.6, y - s * 3, x + s * 1.8, y - s * 2.2, x + s * 0.9, y - s * 2.4], col);
  }

  XV.Engine = Engine;
})(window.XV);
