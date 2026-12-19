/*
 * config.js – ALT som styrer hva som skjer hvilken dag.
 *
 * Hver dag i DAYS har:
 *   day       – lukenummeret (1–24)
 *   open      – (valgfritt) datoen i desember luken åpnes. Standard er samme som
 *               lukenummeret. Flere luker kan åpnes samme dag – da kommer begge
 *               dagenes nyheter samtidig.
 *   title     – kort beskrivelse (vises ikke, brukes til skjermlesere/README)
 *   icon      – hvilken illustrasjon som vises i luken (se icons.js)
 *   iconSky   – true = luken har nattehimmel som bakgrunn i stedet for varmt lys
 *   photo     – (valgfritt) bilde som fyller luken i stedet for illustrasjonen,
 *               f.eks. dagens bok eller film. Lastes bare når luken er åpen.
 *               Lag nye med tools/lag-lukebilder.py (beskjærer og stiliserer).
 *   features  – nye elementer i landsbyen fra denne dagen.
 *               En streng = elementet blir værende ut desember.
 *               { id, keep: false } = gjelder bare denne dagen.
 *               { id, until: 23 }   = blir værende til og med luke 23.
 *
 * Landsbyens utvikling (snø, lysslynger, nisser …) følger hvor mange luker som
 * er åpne, ikke selve datoen. Etter siste åpningsdag står alt fullt pyntet.
 *
 * Selve elementene (tegning + animasjon) ligger i features.js under samme id.
 * Den dagen et element introduseres er det "i rampelyset" og gjentas oftere,
 * slik at det alltid er noe nytt å se uansett når familien kommer inn i rommet.
 *
 * 2026: Familien er hjemme til og med 22. desember, så landsbyen når toppen
 * (julenissen flyr) da. Til og med den 21. åpnes én luke om dagen, slik at antall
 * åpne luker er det samme som datoen. Den 22. åpnes de tre siste lukene (22, 23 og 24).
 * Sleden gjøres klar den 21. (sammen med luke 21), dagen før julenissen flyr.
 * Fjern `open` fra dagene for å gå tilbake til vanlig kalender med julaften den 24.
 *
 * Alle lukene har et bilde (bok, film eller spill). Lørdager er det Kardemomme by-filmen
 * (5., 12. og 19. des) og søndager Mario Kart (13. og 20. des). Noen bøker brukes to ganger.
 */
(function (XV) {
  'use strict';

  XV.DAYS = [
    { day: 1,  icon: 'snowflake',    title: 'De første snøfnuggene faller',                            photo: 'img/luker/karsten-petra.jpg',           features: ['snowfall'] },
    { day: 2,  icon: 'elf',          title: 'En liten nisse dukker opp',                               photo: 'img/luker/alt-du-kan-bli.jpg',          features: ['elves', 'peekers'] },
    { day: 3,  icon: 'hare',         title: 'En hare hopper gjennom snøen',                            photo: 'img/luker/verdensrommet.jpg',           features: ['hare'] },
    { day: 4,  icon: 'lights',       title: 'Det tennes lys i husene',                                 photo: 'img/luker/brillebjorn-gronn.jpg',       features: ['houseLights'] },
    { day: 5,  icon: 'snowman',      title: 'En snømann bygges',                                       photo: 'img/luker/kardemomme-by.jpg',           features: ['snowman'] },
    { day: 6,  icon: 'sledding',     title: 'Nissene aker',                                            photo: 'img/luker/brillebjorn-storebror.jpg',   features: ['sledding'] },
    { day: 7,  icon: 'reindeer',     title: 'Et reinsdyr dukker opp',                                  photo: 'img/luker/karsten-petra.jpg',           features: ['reindeer'] },
    { day: 8,  icon: 'gingerbread',  title: 'Pepperkakehuset åpner',                                   photo: 'img/luker/alt-du-kan-bli.jpg',          features: ['gingerbread'] },
    { day: 9,  icon: 'birds',        title: 'Fugler samler seg rundt et fuglebrett',                   photo: 'img/luker/verdensrommet.jpg',           features: ['birdFeeder'] },
    { day: 10, icon: 'snowballs',    title: 'Nissene har snøballkrig',                                 photo: 'img/luker/brillebjorn-gronn.jpg',       features: ['snowballFight'] },
    { day: 11, icon: 'factory',      title: 'En liten julegavefabrikk åpner',                          photo: 'img/luker/brillebjorn-storebror.jpg',   features: ['giftFactory'] },
    { day: 12, icon: 'aurora',       title: 'Nordlys på himmelen',  iconSky: true,                     photo: 'img/luker/kardemomme-by.jpg',           features: ['aurora'] },
    { day: 13, icon: 'lucia',        title: 'Luciatog med lys og stjerner',                            photo: 'img/luker/mario-kart.jpg',              features: [{ id: 'lucia', keep: false }] },
    { day: 14, icon: 'tree',         title: 'Nissene pynter juletreet',                                photo: 'img/luker/majas-alfabet.jpg',           features: ['treeDecorations', { id: 'treeDecorating', keep: false }] },
    { day: 15, icon: 'fox',          title: 'En liten rev løper forbi',                                photo: 'img/luker/petter-kanin.jpg',            features: ['fox'] },
    { day: 16, icon: 'giftSled',     title: 'Julegaver fraktes på en slede',                           photo: 'img/luker/mummitrollet-overnatter.jpg', features: ['giftSled'] },
    { day: 17, icon: 'dance',        title: 'Nissene danser rundt juletreet',                          photo: 'img/luker/bamsefars-fodselsdag.jpg',    features: ['treeDance'] },
    { day: 18, icon: 'train',        title: 'Et lite juletog kjører gjennom landsbyen',                photo: 'img/luker/karius-baktus.jpg',           features: ['train'] },
    { day: 19, icon: 'reindeerTeam', title: 'Reinsdyrene gjør seg klare',                              photo: 'img/luker/kardemomme-by.jpg',           features: [{ id: 'reindeerTeam', until: 23 }] },
    { day: 20, icon: 'workshop',     title: 'Julenissens verksted er i full aktivitet',                photo: 'img/luker/mario-kart.jpg',              features: ['workshop'] },
    { day: 21, icon: 'stars',        title: 'Stjerneklar himmel, og nissen gjør klar sleden', iconSky: true,photo: 'img/luker/tryllefloyten.jpg',           features: ['starryNight', { id: 'sleighReady', keep: false }] },
    { day: 22, icon: 'gifts',        title: 'Landsbyen fylles med julegaver',                          photo: 'img/luker/kaptein-sabeltann.jpg',       features: ['giftPiles'] },
    { day: 23, icon: 'sleigh',       open: 22, title: 'Sleden står klar til å fly',                    photo: 'img/luker/fire-arstider.jpg',           features: [] },
    { day: 24, icon: 'santa',        open: 22, title: 'Julenissen flyr over landsbyen', iconSky: true, photo: 'img/luker/mummitrollet-overnatter.jpg', features: [{ id: 'santaFlight', keep: false }, { id: 'christmasEve', keep: false }] }
  ];

  /** Elementer som alltid er med – den rolige grunnstemningen. */
  XV.BASE_FEATURES = ['chimneySmoke', 'fireplace', 'adventCandles', 'stringLights', 'starTwinkle', 'skyBirds', 'calendarGlow'];

  /** Gradvis utvikling gjennom desember. `day` er antall åpne luker (0–24), ikke datoen. */
  XV.PROGRESSION = {
    /** Snø på bakken og takene, 0–1. */
    snowDepth: function (day) { return day <= 0 ? 0.15 : Math.min(1, 0.3 + day * 0.035); },
    /** Hvor tett det snør, 0–1. Dag 1 er "de første fnuggene". */
    snowfall: function (day) {
      if (day <= 0) return 0;
      if (day === 1) return 0.22;
      return Math.min(1, 0.4 + day * 0.03);
    },
    /** Luken som gir hvert hus (indeks 0–5) lysslynger på taket. */
    roofLightDays: [1, 9, 5, 13, 3, 17],
    /** Luken som gir hvert hus krans på døra. */
    wreathDays: [6, 2, 10, 4, 14, 8],
    /** Antall nisser som rusler rundt i landsbyen. */
    elves: function (day) { return day >= 17 ? 3 : day >= 8 ? 2 : day >= 2 ? 1 : 0; },
    /** Antall stjerner på himmelen. */
    stars: function (day) { return day >= 21 ? 260 : 90 + day * 3; }
  };

  /** Kvalitetsnivåer. "auto" starter på medium og går ned hvis TV-en sliter. */
  XV.QUALITY = {
    low:    { staticMax: 0.67, dynMax: 0.5,  fps: 24, snow: 70,  smoke: 0.55, extras: 0.5 },
    medium: { staticMax: 1,    dynMax: 0.75, fps: 30, snow: 140, smoke: 1,    extras: 1 },
    high:   { staticMax: 1.5,  dynMax: 1,    fps: 60, snow: 220, smoke: 1,    extras: 1 }
  };

  /** Farger – lun nordisk palett. */
  XV.PALETTE = {
    skyTop: '#081130', skyMid: '#14275a', skyLow: '#2f4a86',
    snow: '#f3f6ff', snowShade: '#d3ddf2', snowDeep: '#aebfe0', snowShadow: '#8ea3cf',
    road: '#dfe5f5',
    warm: '#ffd36b', warmDeep: '#f6a23c', glow: '#ffc75a',
    red: '#c8333a', redDark: '#8e1f2a',
    green: '#2f7a4f', greenDark: '#1d5538', greenLight: '#3f9563',
    wood: '#7a4a2c', woodDark: '#55311d',
    gold: '#f2c14e', cream: '#fff3d6',
    ink: '#2a1b1b'
  };

  /*
   * Plassering i verden (logiske piksler, 1920×1080).
   * Seks hus med fire luker hver = 24 luker, nummerert hus for hus.
   * Lukene er 104 px; husene er 256 px brede, slik at det blir 16 px mellom rammene.
   */
  XV.LAYOUT = {
    groundY: 770,
    roadY: 812,
    houseBase: 770,
    houseDepth: 24,
    roofH: 112,
    win: { size: 104, top: 22 },
    houses: [
      { x: 8,    w: 256, h: 340, side: 1,  wall: '#b8373b', shutter: '#2f6e4a', roof: '#5a2f2a', chimney: 0.45 },
      { x: 288,  w: 256, h: 340, side: 1,  wall: '#e0a945', shutter: '#b8373b', roof: '#5b3b25', chimney: 0.6 },
      { x: 568,  w: 256, h: 340, side: 1,  wall: '#3d6a8e', shutter: '#d9a441', roof: '#2c3550', chimney: 0.35 },
      { x: 1096, w: 256, h: 340, side: -1, wall: '#2f7756', shutter: '#c13c3c', roof: '#253b33', chimney: 0.4 },
      { x: 1376, w: 256, h: 340, side: -1, wall: '#c45a3f', shutter: '#2b5e8c', roof: '#4f2a22', chimney: 0.6 },
      { x: 1656, w: 256, h: 340, side: -1, wall: '#ebe2cf', shutter: '#b8373b', roof: '#5a3a30', chimney: 0.45 }
    ],
    tree: { x: 960, base: 772 },
    moon: { x: 1735, y: 120, r: 50 },
    // Forgrunn
    hill: { x0: 0, top: 862 },
    snowman: { x: 548, y: 1004 },
    feeder: { x: 700, y: 1014 },
    gingerbread: { x: 1252, y: 1010, w: 146 },
    factory: { x: 1372, y: 1022, w: 214, h: 140 },
    cabin: { x: 1632, y: 1048, w: 268, h: 176 },
    sleighSpot: { x: 960, y: 1000 },
    trackY: 1062
  };
})(window.XV);
