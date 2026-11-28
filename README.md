# Verjaardagsescape 🎂🔐

Een kleine online escape room, klaar voor GitHub Pages.

**Het parcours:**
1. **De kaart** (fysiek): het nonogram op de verjaardagskaart wordt een QR-code die naar de startpagina van de site leidt.
2. **Kamer 1 · Het schaakbord**: wit zet mat in 3 (tik of sleep, werkt op gsm/tablet). Opgelost → knop naar kamer 2.
3. **Kamer 2 · Het cijferslot**: voorlopig een cijferslot; de code komt uit een fysieke puzzel (nog te bedenken).
4. **Kamer 3 · De bakkerij**: koekjes bakken. De kluis heeft 7 sloten, er kan maar één slot per dag open. Na 7 speeldagen verschijnt het cadeau.

## Wat zit erin

| Bestand / map | Wat |
|---|---|
| `index.html` | Startpagina met de deuren (kamers ontgrendelen zodra ze bereikt zijn) |
| `assets/config.js` | **Hier pas je de naam van je zus en jouw naam aan** |
| `kamer-1/` | De schaakpuzzel (`assets/schaak.js` is de kleine schaakmotor die zwart laat verdedigen) |
| `kamer-2-vuurvlieg/` | Cijferslot. De code staat er niet in, alleen een versleuteld `SLOT`. Na 3 foute pogingen: 1 uur wachten per poging |
| `gereedschap/codeslot.html` | Maakt een nieuw `SLOT` als je de code van kamer 2 wilt veranderen |
| `kamer-3-kaneelster/` | De bakkerij. **Zet de cadeaubon erin als `cadeau.jpg`** |
| `gereedschap/puzzelmaker.html` | Maakt een QR-nonogram voor een adres (voor de kaart) |
| `gereedschap/nonogram/` | Speelbare testversie van het nonogram (telt niet mee als kamer) |
| `assets/` | Opmaak, schaakmotor, nonogram-logica, QR-bibliotheek (qrcode-generator, MIT) |

## De bakkerij (kamer 3)

- Elke dag moet ze ongeveer 70 à 80 keer tikken om het slot van die dag te openen. Daarna koelt de oven af tot middernacht.
- Elke dag komt er één raadseltje bij. Wie het oplost, krijgt nieuw gerei: twee keer zoveel koekjes per tik. Zo blijft het aantal tikken per dag ongeveer gelijk, ook al stijgt het doel.
- Na 3 foute pogingen verschijnt **Toon antwoord**, zodat ze nooit vastloopt.
- Raadsels, doelen en de tekst bij het cadeau staan bovenaan het script in `kamer-3-kaneelster/index.html`.
- **Testen:** open `kamer-3-kaneelster/?test`. Daar kun je een dag vooruitspoelen, de balk vullen en alles wissen.
  Wis daarna je test-voortgang, of test in een privévenster.

## Online zetten met GitHub Pages

1. Maak op github.com een **nieuwe repository** aan, bv. `feest` (moet *Public* zijn voor gratis Pages).
2. Klik **Add file → Upload files** en sleep de *inhoud* van deze map erin (dus `index.html`, `assets`, `kamer-1`, …). Klik **Commit changes**.
3. Ga naar **Settings → Pages**. Kies bij *Source*: **Deploy from a branch**, branch **main**, map **/ (root)**, en klik **Save**.
4. Na een minuutje staat je site op `https://GEBRUIKERSNAAM.github.io/feest/`.

## De QR-code naar het juiste adres laten wijzen (belangrijk!)

Gebruik de puzzelmaker om het nonogram voor de kaart te maken. Laat het naar de **startpagina** van de site wijzen:

1. Open `https://GEBRUIKERSNAAM.github.io/feest/gereedschap/puzzelmaker.html` (of open het bestand gewoon lokaal in je browser).
2. Vul het adres van de startpagina in, bv. `https://GEBRUIKERSNAAM.github.io/feest/`
3. Klik **Maak puzzel** en scan de test-QR met je gsm om te controleren.
4. Wil je het online testen? Vervang `gereedschap/nonogram/puzzel.js` door het gedownloade bestand.

Tips:
- **Korter adres = kleiner raster.** Een korte repo-naam en mapnaam (bv. `/feest/k2/`) geeft een 25×25-puzzel in plaats van 29×29 of 33×33.
- Het vinkje *hoekvierkanten cadeau* maakt de puzzel makkelijker (en verraadt dat het een QR-code is).
- Wil je een kamermap hernoemen? Pas dan ook de link in de vorige kamer aan (kamer 1 → kamer 2 → kamer 3).
- De QR mag ook naar iets anders wijzen: een video, een foto, een cadeaubon…

## Goed om te weten

- Elke puzzel heeft precies één oplossing en is op te lossen met logica, zonder gokken. Dat wordt automatisch gecontroleerd.
- Voortgang wordt bewaard in de browser van het toestel waarop je zus speelt.
- Op een laptop speelt het het fijnst; op een gsm kan ze in- en uitzoomen met − / +.
- Een publieke repository kan iedereen bekijken. Je zus zou dus in theorie op GitHub kunnen spieken. Geef de link naar de site, niet naar de repository.
- Ook `cadeau.jpg` staat publiek in de repository. Wie het exacte adres kent, kan de bon zien. Upload hem dus pas kort voor dag 7 als je zeker wilt zijn.
- De voortgang van de bakkerij staat in de browser. Laat haar dus elke dag **hetzelfde toestel en dezelfde browser** gebruiken (geen privévenster).
