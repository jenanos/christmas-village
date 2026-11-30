/*
 * core.js – felles navnerom og små hjelpefunksjoner.
 * Alt ligger under window.XV slik at siden fungerer uten byggesteg
 * og uten ES-moduler (eldre Samsung/Tizen-nettlesere).
 */
(function (root) {
  'use strict';

  var XV = root.XV = root.XV || {};

  // Logisk "verdensstørrelse". Alt tegnes i disse koordinatene og skaleres.
  XV.W = 1920;
  XV.H = 1080;

  var U = XV.util = {};
  var TAU = U.TAU = Math.PI * 2;

  U.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  U.lerp = function (a, b, t) { return a + (b - a) * t; };
  U.rand = function (a, b) { return a + Math.random() * (b - a); };
  U.randInt = function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); };
  U.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  U.chance = function (p) { return Math.random() < p; };
  U.smooth = function (t) { t = U.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  U.easeOut = function (t) { t = U.clamp(t, 0, 1); return 1 - (1 - t) * (1 - t); };
  U.easeIn = function (t) { t = U.clamp(t, 0, 1); return t * t; };
  /** 0 → 1 → 0 over intervallet [0,1] */
  U.bump = function (t) { t = U.clamp(t, 0, 1); return Math.sin(t * Math.PI); };
  /** Myk inn/ut-kurve: 0 → 1 (holder) → 0. inn/ut angir andel av tiden. */
  U.envelope = function (t, inn, ut) {
    if (t <= 0 || t >= 1) return 0;
    if (t < inn) return U.smooth(t / inn);
    if (t > 1 - ut) return U.smooth((1 - t) / ut);
    return 1;
  };

  /** Deterministisk pseudo-tilfeldig generator (mulberry32). */
  U.seeded = function (seed) {
    var a = seed >>> 0;
    var fn = function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    fn.range = function (a1, b1) { return a1 + fn() * (b1 - a1); };
    return fn;
  };
  if (!Math.imul) {
    Math.imul = function (a, b) {
      var ah = (a >>> 16) & 0xffff, al = a & 0xffff, bh = (b >>> 16) & 0xffff, bl = b & 0xffff;
      return ((al * bl) + (((ah * bl + al * bh) << 16) >>> 0) | 0);
    };
  }

  U.hash = function (n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  /** Glatt 1D-støy i [0,1]. Brukes til flammer, vind osv. */
  U.noise = function (x) {
    var i = Math.floor(x), f = x - i;
    var u = f * f * (3 - 2 * f);
    return U.hash(i) * (1 - u) + U.hash(i + 1) * u;
  };

  // ---------- Farger ----------
  var shadeCache = {};
  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  U.hexToRgb = hexToRgb;
  /** Gjør en hex-farge lysere (amt > 0) eller mørkere (amt < 0). */
  U.shade = function (hex, amt) {
    var key = hex + amt;
    if (shadeCache[key]) return shadeCache[key];
    var c = hexToRgb(hex);
    var r, g, b;
    if (amt >= 0) {
      r = c[0] + (255 - c[0]) * amt; g = c[1] + (255 - c[1]) * amt; b = c[2] + (255 - c[2]) * amt;
    } else {
      r = c[0] * (1 + amt); g = c[1] * (1 + amt); b = c[2] * (1 + amt);
    }
    var out = 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
    shadeCache[key] = out;
    return out;
  };
  U.rgba = function (hex, a) {
    var c = hexToRgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  };

  // ---------- Canvas ----------
  U.makeCanvas = function (w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  };

  var glowCache = {};
  /**
   * Forhåndsrendret, myk lysglorie. Gradienter/shadowBlur hver frame er dyrt
   * på TV – derfor tegner vi én gang og gjenbruker som bilde.
   */
  U.glowSprite = function (hex) {
    if (glowCache[hex]) return glowCache[hex];
    var size = 128, c = U.makeCanvas(size, size), g = c.getContext('2d');
    var rgb = hexToRgb(hex);
    var grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    var base = rgb[0] + ',' + rgb[1] + ',' + rgb[2];
    grd.addColorStop(0, 'rgba(' + base + ',1)');
    grd.addColorStop(0.25, 'rgba(' + base + ',0.55)');
    grd.addColorStop(0.6, 'rgba(' + base + ',0.15)');
    grd.addColorStop(1, 'rgba(' + base + ',0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, size, size);
    glowCache[hex] = c;
    return c;
  };
  U.glow = function (ctx, x, y, r, hex, alpha) {
    if (alpha <= 0.002) return;
    var a0 = ctx.globalAlpha;
    ctx.globalAlpha = a0 * alpha;
    ctx.drawImage(U.glowSprite(hex), x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = a0;
  };

  // Liten hjelpefunksjon for "bevegelse langs en bane" med opphold.
  U.pingPong = function (t) { t = t % 2; return t < 1 ? t : 2 - t; };
})(window);
