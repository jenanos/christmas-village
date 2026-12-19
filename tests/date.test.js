// Kjør med: node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const D = require('../public/js/date.js');

const dt = (s) => D.parseDate(s);

test('adventssøndager beregnes riktig for flere år', () => {
  const fmt = (arr) => arr.map((d) => D.key(d));
  assert.deepStrictEqual(fmt(D.adventSundays(2026)), ['2026-11-29', '2026-12-06', '2026-12-13', '2026-12-20']);
  assert.deepStrictEqual(fmt(D.adventSundays(2025)), ['2025-11-30', '2025-12-07', '2025-12-14', '2025-12-21']);
  // 2023: julaften er en søndag – da er julaften også fjerde advent
  assert.deepStrictEqual(fmt(D.adventSundays(2023)), ['2023-12-03', '2023-12-10', '2023-12-17', '2023-12-24']);
  assert.deepStrictEqual(fmt(D.adventSundays(2027)), ['2027-11-28', '2027-12-05', '2027-12-12', '2027-12-19']);
});

test('antall åpne luker følger datoen', () => {
  assert.strictEqual(D.calendarState(dt('2026-11-30')).openCount, 0);
  assert.strictEqual(D.calendarState(dt('2026-12-01')).openCount, 1);
  assert.strictEqual(D.calendarState(dt('2026-12-02')).openCount, 2);
  assert.strictEqual(D.calendarState(dt('2026-12-13')).openCount, 13);
  assert.strictEqual(D.calendarState(dt('2026-12-24')).openCount, 24);
  assert.strictEqual(D.calendarState(dt('2026-12-31')).openCount, 24);
  assert.strictEqual(D.calendarState(dt('2026-06-15')).openCount, 0);
});

test('adventslys tennes på søndagene og blir stående', () => {
  const s = (d) => D.calendarState(dt(d));
  assert.strictEqual(s('2026-11-28').advent, 0);
  assert.strictEqual(s('2026-11-29').advent, 1);
  assert.strictEqual(s('2026-11-29').adventSunday, 1);
  assert.strictEqual(s('2026-12-05').advent, 1);
  assert.strictEqual(s('2026-12-06').advent, 2);
  assert.strictEqual(s('2026-12-06').adventSunday, 2);
  assert.strictEqual(s('2026-12-07').adventSunday, 0);
  assert.strictEqual(s('2026-12-13').advent, 3);
  assert.strictEqual(s('2026-12-20').advent, 4);
  assert.strictEqual(s('2026-12-24').advent, 4);
  assert.strictEqual(s('2027-01-02').advent, 0);
});

test('spesialdager', () => {
  assert.ok(D.calendarState(dt('2026-12-13')).isLucia);
  assert.ok(D.calendarState(dt('2026-12-24')).isChristmasEve);
  assert.ok(D.calendarState(dt('2026-12-27')).afterChristmas);
});

test('Oslo-tid: midnatt UTC+1 om vinteren og UTC+2 om sommeren', () => {
  // 30. nov 23:30 UTC = 1. des 00:30 i Oslo
  assert.deepStrictEqual(D.osloToday(new Date(Date.UTC(2026, 10, 30, 23, 30))), { y: 2026, m: 12, d: 1 });
  assert.deepStrictEqual(D.osloManual(new Date(Date.UTC(2026, 10, 30, 23, 30))), { y: 2026, m: 12, d: 1 });
  // 30. nov 22:59 UTC = 30. nov 23:59 i Oslo
  assert.deepStrictEqual(D.osloToday(new Date(Date.UTC(2026, 10, 30, 22, 59))), { y: 2026, m: 11, d: 30 });
  assert.deepStrictEqual(D.osloManual(new Date(Date.UTC(2026, 10, 30, 22, 59))), { y: 2026, m: 11, d: 30 });
  // Sommertid: 30. juni 22:30 UTC = 1. juli 00:30 i Oslo
  assert.deepStrictEqual(D.osloManual(new Date(Date.UTC(2026, 5, 30, 22, 30))), { y: 2026, m: 7, d: 1 });
});

test('URL-parametere', () => {
  const p = D.readParams('?date=2026-12-13&quality=low&debug=1');
  assert.deepStrictEqual(p.date, { y: 2026, m: 12, d: 13 });
  assert.strictEqual(p.quality, 'low');
  assert.strictEqual(p.debug, true);
  assert.strictEqual(D.readParams('?date=2026-02-30').date, null);
  assert.strictEqual(D.readParams('?quality=ultra').quality, 'auto');
  assert.strictEqual(D.readParams('').quality, 'auto');
});

// Lukeplanen i config.js (lastes med en enkel window-stubb)
global.window = { XV: {} };
require('../public/js/config.js');
const DAYS = global.window.XV.DAYS;
const prog = (s) => D.villageProgress(dt(s), DAYS);

test('lukeplanen: alle 24 luker er åpne og finalen skjer 22. desember', () => {
  assert.strictEqual(DAYS.length, 24);
  DAYS.forEach((d, i) => assert.strictEqual(d.day, i + 1));
  // Ingen luke åpnes før en luke med lavere nummer
  for (let i = 1; i < DAYS.length; i++) {
    assert.ok((DAYS[i].open || DAYS[i].day) >= (DAYS[i - 1].open || DAYS[i - 1].day), 'luke ' + DAYS[i].day);
  }
  const p = prog('2026-12-22');
  assert.strictEqual(p.finalDay, 22);
  assert.strictEqual(p.stage, 24);
  assert.deepStrictEqual(p.newToday, [22, 23, 24]);
});

test('lukeplanen: én luke om dagen til og med 21. desember', () => {
  assert.deepStrictEqual(prog('2026-11-30'), { stage: 0, newToday: [], effectiveDay: 0, finalDay: 22 });
  for (let d = 1; d <= 21; d++) {
    const p = prog('2026-12-' + String(d).padStart(2, '0'));
    assert.strictEqual(p.stage, d);
    assert.deepStrictEqual(p.newToday, [d]);
  }
});

test('lukeplanen: etter 22. desember står landsbyen fullt pyntet', () => {
  ['2026-12-23', '2026-12-24', '2026-12-31'].forEach((s) => {
    assert.deepStrictEqual(prog(s), { stage: 24, newToday: [22, 23, 24], effectiveDay: 22, finalDay: 22 });
  });
  assert.strictEqual(prog('2027-01-02').stage, 0);
});

test('lukeplanen: Kardemomme by på lørdager og Mario Kart på søndager', () => {
  const photoOn = (d) => DAYS.filter((x) => (x.open || x.day) === d).map((x) => x.photo);
  for (let d = 1; d <= 22; d++) {
    const wd = new Date(Date.UTC(2026, 11, d)).getUTCDay();
    if (wd === 6) assert.ok(photoOn(d).includes('img/luker/kardemomme-by.jpg'), d + '. des');
    if (wd === 0 && d >= 13) assert.ok(photoOn(d).includes('img/luker/mario-kart.jpg'), d + '. des');
  }
});

test('villageProgress uten open-datoer er en vanlig kalender', () => {
  const plain = DAYS.map((d) => ({ day: d.day }));
  const p = D.villageProgress(dt('2026-12-22'), plain);
  assert.deepStrictEqual(p, { stage: 22, newToday: [22], effectiveDay: 22, finalDay: 24 });
});
