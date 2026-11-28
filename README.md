# Verjaardagsescape 🎂🔐

Een kleine online escape room, klaar voor GitHub Pages.
Kamer 1 is een nonogram: wie het oplost, ziet een QR-code verschijnen die naar kamer 2 leidt.

## Wat zit erin

| Bestand / map | Wat |
|---|---|
| `index.html` | Startpagina met de deuren (kamers ontgrendelen zodra ze bereikt zijn) |
| `assets/config.js` | **Hier pas je de naam van je zus en jouw naam aan** |
| `kamer-1/` | Het nonogram (`puzzel.js` bevat enkel de getallen, geen adres) |
| `kamer-2-vuurvlieg/` | Plek voor de volgende puzzel (nu een tijdelijke pagina) |
| `gereedschap/puzzelmaker.html` | Maakt een nieuw `puzzel.js` voor een ander adres |
| `assets/` | Opmaak, nonogram-logica, QR-bibliotheek (qrcode-generator, MIT) |

## Online zetten met GitHub Pages

1. Maak op github.com een **nieuwe repository** aan, bv. `feest` (moet *Public* zijn voor gratis Pages).
2. Klik **Add file → Upload files** en sleep de *inhoud* van deze map erin (dus `index.html`, `assets`, `kamer-1`, …). Klik **Commit changes**.
3. Ga naar **Settings → Pages**. Kies bij *Source*: **Deploy from a branch**, branch **main**, map **/ (root)**, en klik **Save**.
4. Na een minuutje staat je site op `https://GEBRUIKERSNAAM.github.io/feest/`.

## De QR-code naar het juiste adres laten wijzen (belangrijk!)

Het meegeleverde `kamer-1/puzzel.js` wijst naar een voorbeeldadres. Zo maak je de echte:

1. Open `https://GEBRUIKERSNAAM.github.io/feest/gereedschap/puzzelmaker.html` (of open het bestand gewoon lokaal in je browser).
2. Vul het adres van kamer 2 in, bv. `https://GEBRUIKERSNAAM.github.io/feest/kamer-2-vuurvlieg/`
3. Klik **Maak puzzel**, scan de test-QR met je gsm om te controleren, en klik **Download puzzel.js**.
4. Upload dat bestand in de map `kamer-1/` op GitHub (het vervangt het oude).

Tips:
- **Korter adres = kleiner raster.** Een korte repo-naam en mapnaam (bv. `/feest/k2/`) geeft een 25×25-puzzel in plaats van 29×29 of 33×33.
- Het vinkje *hoekvierkanten cadeau* maakt de puzzel makkelijker (en verraadt dat het een QR-code is).
- Wil je de map van kamer 2 een andere naam geven? Hernoem de map en maak daarna een nieuw `puzzel.js`.
- De QR mag ook naar iets anders wijzen: een video, een foto, een cadeaubon…

## Goed om te weten

- Elke puzzel heeft precies één oplossing en is op te lossen met logica, zonder gokken. Dat wordt automatisch gecontroleerd.
- Voortgang wordt bewaard in de browser van het toestel waarop je zus speelt.
- Op een laptop speelt het het fijnst; op een gsm kan ze in- en uitzoomen met − / +.
- Een publieke repository kan iedereen bekijken. Je zus zou dus in theorie op GitHub kunnen spieken. Geef de link naar de site, niet naar de repository.
