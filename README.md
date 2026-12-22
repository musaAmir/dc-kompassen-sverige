# DC-Kompassen Sverige

Klickbar prototyp för KTH-kursen AL1504, grupp I1. Den hjälper kommunala handläggare med den första genomgången av en datacenterförfrågan.

- Version 2: [startsidan](https://musaamir.github.io/dc-kompassen-sverige/)
- Version 1: [v1/index.html](v1/index.html), sparad oförändrad så att båda versionerna kan visas i rapporten

Öppna `index.html` direkt i webbläsaren. Det behövs ingen installation och inga byggsteg.

## Vad som är nytt i version 2

| Version 1 | Version 2 |
|---|---|
| 12 platser | Alla 290 kommuner |
| Påhittade exempelvärden för nät och värme | Uppgifter från Svenska kraftnät, SCB och Energimyndigheten |
| Verktyget rekommenderar eller avråder | Verktyget visar hinder och frågor, kommunen beslutar |
| Inga källhänvisningar vid siffrorna | Klickbar källa vid uppgifterna och en källista med begränsningar |
| Ingen plats för svar som saknas | Beslutsunderlag med frågor, ansvarig, status och utskrift |
| Jämförelse av 12 platser | Upp till fyra kommuner sida vid sida, hela listan som CSV |

## Filer

- `assets/content.js`: källor, projekt, frågor och vikter samt den publika enkätlänken (`ENKAT_URL`).
- `assets/data.js`: statistik per kommun och kapacitet per län, hämtad 2026-12-22.
- `assets/kommuner.js`: förenklade kommungränser.
- `assets/app.js` och `assets/app.css`: funktioner och utseende.

## Begränsningar

Kapaciteten gäller stamnätet för hela länet, inte en enskild plats. Gränserna i indexet är gruppens egna val. Beräkningarna är storleksordningar. Hela metoden finns under Källor och metod i verktyget.

## Återkoppling

Knappen **Lämna återkoppling** öppnar ett inbäddat Google Formulär om användartestet och beslutsstödets faktorer, data och genomförbarhet. Mottagaren kan även öppna formuläret i en ny flik. Svar sparas av Google Formulär i ett privat, länkat kalkylark under projektgruppens formulärägares konto. Formuläret samlar inte in e-postadresser.

## Licenser

- Leaflet 1.9.4: [licens](assets/leaflet/LICENSE)
- Schibsted Grotesk: [SIL Open Font License](assets/fonts/LICENSE)
- Gränser från SCB: CC0
- Elområdesgränser: bearbetade från [entsoe-py](https://github.com/EnergieID/entsoe-py), MIT-licens
- Projektuppgifter: [DataCenterSweden](https://datacentersweden.se/), återanvänds med källangivelse
