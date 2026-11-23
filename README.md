# DC-Kompassen Sverige

Klickbar konceptprototyp för KTH-kursen AL1504, grupp I1. Jämför exempelplatser med ett viktat lämplighetsindex och prova ett datacenterscenario med olika effektbehov och val för kylning, spillvärme och flexibilitet.

## Öppna prototypen

Öppna [DC-Kompassen på GitHub Pages](https://musaamir.github.io/dc-kompassen-sverige/) eller öppna `index.html` lokalt med mappen `assets/` bredvid. Prototypen har inga byggsteg. Baskartan, Leaflet och exempeldata läses från projektfilerna.

Kartan visar alla 21 län. Platsindex och simuleringar bygger på exempelvärden för prototypens platser. Knappen **Dela vy** sparar vald flik, plats, viktning och inställningar för simuleringen i länken.

## Kartdata och licenser

- Översiktligt förenklade länsgränser från [SCB:s digitala gränser](https://www.scb.se/hitta-statistik/regional-statistik-och-kartor/regionala-indelningar/digitala-granser/) (CC0), omprojicerade från SWEREF 99 TM till WGS 84.
- Leaflet 1.9.4 finns i `assets/leaflet/` med [sin licens](assets/leaflet/LICENSE).
