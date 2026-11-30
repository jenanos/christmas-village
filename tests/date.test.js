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
