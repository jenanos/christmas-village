# Julekalender – en levende julelandsby

En magisk julekalender for små barn, laget for å stå på en stor TV (16:9) gjennom hele desember.
Seks fargerike hus i en snødekt nordisk landsby har til sammen 24 nummererte luker. Lukene åpner seg
automatisk etter dagens dato, og hver dag kommer det noe nytt til i landsbyen: en hare, en snømann,
nordlys, et luciatog, et juletog … helt til julenissen flyr over landsbyen.

**I år når landsbyen toppen søndag 20. desember** (fjerde advent), fordi familien reiser bort den 21.
Til og med Lucia åpnes én luke om dagen. Den siste uka åpnes noen dager to luker samtidig:

| Dato | Luker | Nytt i landsbyen |
|---|---|---|
| 14. des | 14 + 15 | Nissene pynter juletreet · en rev løper forbi |
| 15. des | 16 | Julegaver fraktes på en slede |
| 16. des | 17 + 18 | Dans rundt juletreet · juletoget |
| 17. des | 19 | Reinsdyrene gjør seg klare |
| 18. des | 20 + 21 | Verkstedet i full aktivitet · stjerneklar himmel |
| 19. des | 22 + 23 | Julegaver overalt · sleden gjøres klar |
| 20. des | 24 | Julenissen flyr over landsbyen (finalen) |

Etter den 20. står landsbyen fullt pyntet med julenissen på himmelen. Planen styres av `open` i
`public/js/config.js` – fjern `open` for å gå tilbake til en vanlig kalender med finale på julaften.

Siden er helt statisk: ingen server, ingen database, ingen eksterne API-er, ingen byggesteg og
ingen avhengigheter. Den kan hostes direkte på GitHub Pages.

## Kom i gang

Åpne `public/index.html` direkte i en nettleser – det fungerer uten webserver.

Eller kjør en enkel lokal server:

```bash
npm start          # = python3 -m http.server 8080 --directory public
# åpne http://localhost:8080
```

## Forhåndsvisning og testing med URL-parametere

| Parameter | Eksempel | Hva den gjør |
|---|---|---|
| `date` | `?date=2026-12-13` | Viser kalenderen som om det var denne datoen (Lucia). |
| `quality` | `?quality=low` / `medium` / `high` | Tvinger et kvalitetsnivå. Standard er `auto`. |
| `debug` | `?debug=1` | Viser dato, dag, antall adventslys, kvalitet og faktisk bildefrekvens nede i hjørnet. |

Parametrene kan kombineres: `?date=2026-12-24&quality=low&debug=1`.

Nyttige datoer å sjekke:

- `?date=2026-11-30` – før desember: alle luker stengt, første adventslys tent
- `?date=2026-12-01` – de første snøfnuggene
- `?date=2026-12-06` – andre advent (det nye lyset får ekstra glans)
- `?date=2026-12-13` – Lucia
- `?date=2026-12-14` – første dag med to nye luker (14 og 15)
- `?date=2026-12-19` – sleden gjøres klar (luke 22 og 23)
- `?date=2026-12-20` – finalen: julenissen flyr, alle luker er åpne
- `?date=2026-12-24` – julaften (landsbyen står fullt pyntet)

Uten `date` brukes dagens dato i tidssonen **Europe/Oslo**. Siden sjekker datoen hvert 15. sekund,
så hvis TV-en står på over midnatt toner landsbyen sakte ut og inn igjen med neste dags luke åpen.

### Automatiske tester

Datologikken (åpne luker, lukeplanen, adventssøndager, Oslo-tid rundt midnatt og sommertid, URL-parametere)
testes med Nodes innebygde testløper – ingen installasjon nødvendig:

```bash
npm test           # = node --test tests/date.test.js
```

## Publisering på GitHub Pages

1. Push repoet til GitHub.
2. Gå til **Settings → Pages** og velg **Source: GitHub Actions**.
3. Hver push til `main` kjører `.github/workflows/pages.yml`, som tester datologikken,
   sjekker at alle skript kan tolkes og publiserer innholdet i `public/`.

Adressen blir `https://<brukernavn>.github.io/<repo>/`.

## Slik er den bygget

**Teknologivalg.** Spesifikasjonen åpnet for Three.js, men jeg valgte en stilisert **2,5D-verden
tegnet med Canvas 2D**. På en Samsung-TV med svak prosessor og begrenset GPU gir det jevnere
animasjon, ingen WebGL-avhengighet (dermed ingen egen reserveløsning å vedlikeholde) og null
eksterne biblioteker. Low-poly-uttrykket kommer fra flate, fasetterte polygoner: hver fjelltopp,
hvert tre og hvert hus har en lys og en mørk side.

**Fire lag.** Scenen består av fire canvas-elementer oppå hverandre:

| Lag | Innhold | Tegnes |
|---|---|---|
| `bg` | himmel, fjell, husene med lukene, juletreet, veien | én gang per dag |
| `mid` | røyk, nordlys, nisser på veien, luciatog, dans rundt treet | hver frame |
| `fg` | akebakke, snømann, pepperkakehus, fabrikk, hytte med peis | én gang per dag |
| `top` | snøfall, aking, tog, rev, hare, julenissen på himmelen | hver frame |

Bare de to levende lagene tegnes på nytt i animasjonsløkken, og figurer som går bak forgrunnsobjektene
blir automatisk skjult av `fg`-laget. Glorier og røyk er forhåndsrendrede bilder som gjenbrukes, slik at
det ikke brukes dyre gradienter eller `shadowBlur` per frame.

**Ytelse på TV.** Hvert kvalitetsnivå bestemmer oppløsning, maks bildefrekvens og mengde partikler
(`XV.QUALITY` i `config.js`):

| Nivå | Statiske lag | Levende lag | FPS | Snøfnugg |
|---|---|---|---|---|
| `low` | 67 % | 50 % | 24 | 70 |
| `medium` | 100 % | 75 % | 30 | 140 |
| `high` | opptil 150 % | 100 % | 60 | 220 |

`auto` starter på `medium`, måler faktisk bildefrekvens og går ned til `low` (og deretter 18 fps) hvis
TV-en ikke henger med.

**Rolig, men levende.** Animasjonene er ikke avhengige av at noen ser på når siden lastes:
snø, røyk, peis, lysslynger og nisser går hele tiden, mens hendelser (haren, toget, reven …) gjentas
med tilfeldige mellomrom. Motoren (`engine.js`) tillater maks to «store» hendelser samtidig og
venter litt mellom hver ny hendelse, så det aldri blir kaotisk. **Dagens nyhet gjentas oftere**
(«rampelys»), slik at det alltid er noe nytt å se uansett når familien kommer inn i rommet.

## Filstruktur

```
public/
  index.html              Siden (fire canvas-lag)
  css/style.css           Fullskjerm 16:9, ingen synlige kontroller
  js/core.js              Hjelpefunksjoner (tilfeldighet, støy, farger, glorier)
  js/date.js              Oslo-tid, adventssøndager, URL-parametere (testes i Node)
  js/config.js            ★ Dagene, progresjon, kvalitetsnivåer, farger og plassering
  js/art.js               Figurbibliotek: nisse, julenisse, rein, hare, rev, fugler, slede, tog …
  js/icons.js             Illustrasjonene i de 24 lukene (tegnet i 88×88, skaleres til lukestørrelsen)
  img/luker/              Bilder i lukene (bøker og film), 256×256 JPEG
  js/scene.js             Statiske lag: himmel, fjell, hus, luker, juletre, forgrunn
  js/engine.js            Planlegger og kjører levende elementer
  js/features-base.js     Grunnstemning + dag 1–8
  js/features-advent.js   Dag 9–24
  js/main.js              Oppstart, skalering, hovedløkke, midnattssjekk
tests/date.test.js        Tester for datologikken
tools/lag-lukebilder.py   Beskjærer og stiliserer nye lukebilder (Pillow + numpy)
.github/workflows/pages.yml  Automatisk publisering
```

## Endre eller legge til hendelser

Alt som styrer *hva som skjer når* ligger i `public/js/config.js`:

```js
{ day: 13, icon: 'lucia', title: 'Luciatog med lys og stjerner',
  features: [{ id: 'lucia', keep: false }] },
```

- `day` – lukenummeret. `open: 16` – datoen luken åpnes (standard: samme som lukenummeret).
  Flere luker kan ha samme `open`; da kommer begge nyhetene samme dag og begge lukene gløder.
- `features: ['fox']` – reven kommer denne dagen og blir værende resten av desember.
- `{ id: 'lucia', keep: false }` – bare den dagen luken åpnes.
- `{ id: 'reindeerTeam', until: 23 }` – blir værende til og med luke 23.
- `icon` – illustrasjonen i luken (funksjon i `icons.js`). `iconSky: true` gir nattehimmel bak.
- `photo: 'img/luker/navn.jpg'` – et bilde (f.eks. dagens bok eller film) fyller luken i stedet for
  illustrasjonen. Bildene lastes bare når luken er åpnet, og det statiske laget tegnes én gang til
  når de er klare. Lag nye bilder med `python3 tools/lag-lukebilder.py foto.jpg public/img/luker/navn.jpg --hjorner …`,
  som retter ut perspektivet, beskjærer kvadratisk og gir bildet en lun, litt malt stil (256×256, ~20 KB).

Selve elementet registreres i en av `features-*.js` med samme id:

```js
XV.defineFeature('fox', {
  events: [{
    every: [60, 120],   // sekunder mellom hver gang
    spot:  [9, 15],     // oftere den dagen reven er nyheten
    big: true,          // beveger seg gjennom landsbyen (maks to samtidig)
    start: function (world) {
      var x = -70;
      var inst = {
        layer: 'top', z: 1036,
        update: function (t, dt) { x += 120 * dt; return x < XV.W + 100; }, // false = ferdig
        draw: function (ctx, t) { XV.art.fox(ctx, { x: x, y: 1036, run: true, phase: t * 2 }); }
      };
      return inst;
    }
  }]
});
```

Kontinuerlige elementer (som snøfall og peis) bruker `ambient: function (world) { return { layer, z, update, draw }; }`
i stedet for `events`. Statiske deler (som snømannen eller fabrikken) tegnes i `scene.js` med
`st.has('id')`. Den gradvise utviklingen (snømengde, lysslynger, kranser, antall nisser og stjerner)
justeres i `XV.PROGRESSION`, og følger antall åpne luker – ikke datoen.

## Tips for Samsung-TV-en

- Åpne siden i TV-ens nettleser («Internett») og bruk fullskjerm.
- Slå av skjermsparer / «Auto Protection Time» under *Innstillinger → Generelt → Systembehandling*
  hvis TV-en dimmer bildet etter en stund. Siden ber også om Wake Lock der det støttes.
- Hele scenen flytter seg langsomt noen få piksler («pixel shift») for å skåne OLED-paneler.
- Bruk `?debug=1` for å se faktisk bildefrekvens på TV-en, og eventuelt `?quality=low` som bokmerke.
