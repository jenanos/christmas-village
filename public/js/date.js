/*
 * date.js – datologikk for kalenderen.
 *  - "Nå" beregnes alltid i tidssonen Europe/Oslo.
 *  - Adventssøndager beregnes dynamisk for året.
 *  - ?date=ÅÅÅÅ-MM-DD overstyrer datoen for testing.
 * Filen kan også lastes i Node (se tests/date.test.js).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.XV = root.XV || {}; root.XV.date = api; }
})(this, function () {
  'use strict';

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /** Siste søndag i en måned (UTC-basert, month 0-11). */
  function lastSunday(year, month) {
    var last = new Date(Date.UTC(year, month + 1, 0));
    return last.getUTCDate() - last.getUTCDay();
  }

  /** Reserve når Intl/tidssoner mangler: EU-regler for sommertid (CET/CEST). */
  function osloManual(now) {
    var y = now.getUTCFullYear();
    var start = Date.UTC(y, 2, lastSunday(y, 2), 1);
    var end = Date.UTC(y, 9, lastSunday(y, 9), 1);
    var t = now.getTime();
    var offset = (t >= start && t < end) ? 2 : 1;
    var o = new Date(t + offset * 3600000);
    return { y: o.getUTCFullYear(), m: o.getUTCMonth() + 1, d: o.getUTCDate() };
  }

  var fmt = null;
  try {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Europe/Oslo', year: 'numeric', month: 'numeric', day: 'numeric'
    });
  } catch (e) { fmt = null; }

  /** Dagens dato i Oslo som {y, m, d}. */
  function osloToday(now) {
    now = now || new Date();
    if (fmt) {
      try {
        // "12/24/2026" – formatToParts finnes ikke i alle eldre motorer.
        var m = /(\d+)\/(\d+)\/(\d+)/.exec(fmt.format(now));
        if (m) {
          var r = { y: +m[3], m: +m[1], d: +m[2] };
          if (r.y > 1970 && r.m >= 1 && r.m <= 12 && r.d >= 1 && r.d <= 31) return r;
        }
      } catch (e) { /* fall gjennom */ }
    }
    return osloManual(now);
  }

  /** Tolker "2026-12-13". Returnerer null hvis ugyldig. */
  function parseDate(str) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(str || '').trim());
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    var test = new Date(Date.UTC(y, mo - 1, d));
    if (test.getUTCMonth() !== mo - 1 || test.getUTCDate() !== d) return null;
    return { y: y, m: mo, d: d };
  }

  function key(dt) { return dt.y + '-' + pad(dt.m) + '-' + pad(dt.d); }
  function ordinal(dt) { return Date.UTC(dt.y, dt.m - 1, dt.d) / 86400000; }

  /**
   * Adventssøndagene for et år: fjerde advent er søndagen på eller før
   * 24. desember, de andre ligger 7, 14 og 21 dager før.
   */
  function adventSundays(year) {
    var eve = new Date(Date.UTC(year, 11, 24));
    var fourth = 24 - eve.getUTCDay();
    var out = [];
    for (var i = 3; i >= 0; i--) {
      var dt = new Date(Date.UTC(year, 11, fourth - i * 7));
      out.push({ y: year, m: dt.getUTCMonth() + 1, d: dt.getUTCDate() });
    }
    return out;
  }

  /**
   * Alt kalenderen trenger å vite om en dato.
   *  day:        0 før desember, 1–24 i adventstiden, 24 for romjulen
   *  advent:     antall tente adventslys (0–4)
   *  adventSunday: 1–4 hvis datoen er en adventssøndag, ellers 0
   */
  function calendarState(dt) {
    var day = 0;
    if (dt.m === 12) day = Math.min(dt.d, 24);

    var sundays = adventSundays(dt.y);
    var advent = 0, adventSunday = 0;
    var cur = ordinal(dt);
    var inSeason = cur >= ordinal(sundays[0]) && dt.m >= 11;
    if (inSeason) {
      for (var i = 0; i < 4; i++) {
        var o = ordinal(sundays[i]);
        if (cur >= o) advent = i + 1;
        if (cur === o) adventSunday = i + 1;
      }
    }
    return {
      date: dt,
      key: key(dt),
      year: dt.y,
      day: day,
      openCount: day,
      advent: advent,
      adventSunday: adventSunday,
      adventSundays: sundays,
      isLucia: dt.m === 12 && dt.d === 13,
      isChristmasEve: dt.m === 12 && dt.d === 24,
      afterChristmas: dt.m === 12 && dt.d > 24
    };
  }

  /**
   * Hvor langt landsbyen har kommet på en dato, ut fra lukeplanen.
   * Hver luke i `days` har `day` (lukenummeret) og eventuelt `open`
   * (datoen i desember den åpnes; standard er samme som lukenummeret).
   * Flere luker kan åpnes samme dag, slik at landsbyen kan nå toppen før julaften.
   *
   *  stage:     høyeste åpne lukenummer (0–24) – styrer all utvikling i landsbyen
   *  newToday:  lukene som åpnes i dag (etter siste åpningsdag: de siste lukene)
   *  effectiveDay: datoen planen gjelder for (datoer etter siste åpningsdag = siste åpningsdag)
   *  finalDay:  datoen den siste luken åpnes
   */
  function villageProgress(dt, days) {
    var finalDay = 0, i, o;
    for (i = 0; i < days.length; i++) {
      o = days[i].open || days[i].day;
      if (o > finalDay) finalDay = o;
    }
    var eff = dt.m === 12 ? Math.min(dt.d, finalDay) : 0;
    var stage = 0, newToday = [];
    for (i = 0; i < days.length; i++) {
      o = days[i].open || days[i].day;
      if (o > eff) continue;
      if (days[i].day > stage) stage = days[i].day;
      if (o === eff) newToday.push(days[i].day);
    }
    return { stage: stage, newToday: newToday, effectiveDay: eff, finalDay: finalDay };
  }

  /** Leser URL-parametere: ?date=…&quality=…&debug=1 */
  function readParams(search) {
    var out = {};
    String(search || '').replace(/^\?/, '').split('&').forEach(function (pair) {
      if (!pair) return;
      var i = pair.indexOf('=');
      var k = decodeURIComponent(i < 0 ? pair : pair.slice(0, i));
      var v = i < 0 ? '' : decodeURIComponent(pair.slice(i + 1).replace(/\+/g, ' '));
      out[k] = v;
    });
    return {
      date: parseDate(out.date),
      quality: /^(low|medium|high|auto)$/.test(out.quality || '') ? out.quality : 'auto',
      debug: out.debug === '1' || out.debug === 'true'
    };
  }

  return {
    osloToday: osloToday,
    osloManual: osloManual,
    parseDate: parseDate,
    adventSundays: adventSundays,
    calendarState: calendarState,
    villageProgress: villageProgress,
    readParams: readParams,
    key: key
  };
});
