# Arbeidsongevallen en veiligheidscultuur per bedrijfstak

**Live dashboard:** https://larasem-researcher.github.io/arbeidsongevallen/

**Centrale vraag:** In welke bedrijfstakken komen gevaarlijk werk, werkdruk en arbeidsongevallen
samen, en wat zegt dat over waar veiligheidscultuur het meest telt?

<!-- TODO: korte motivatie en voor wie dit is -->

## Data

Alle tabellen zijn open data van CBS StatLine (CC BY 4.0). Bron: CBS/TNO, Nationale Enquête
Arbeidsomstandigheden (NEA). Ze zijn uitgesplitst naar bedrijfstak (SBI 2008) en jaar, en worden
op die twee gekoppeld.

| Tabel | Inhoud | Periode |
|---|---|---|
| [83158NED](https://opendata.cbs.nl/#/CBS/nl/dataset/83158NED) | Arbeidsongevallen werknemers; bedrijfstak | 2014-2025 |
| [84031NED](https://opendata.cbs.nl/#/CBS/nl/dataset/84031NED) | Arbeidsongevallen 4+ dagen verzuim; bedrijfskenmerken (bedrijfstak, bedrijfsgrootte) | 2014-2024 |
| [84030NED](https://opendata.cbs.nl/#/CBS/nl/dataset/84030NED) | Arbeidsongevallen 4+ dagen verzuim; kenmerken ongeval | 2014-2024 |
| [83157NED](https://opendata.cbs.nl/#/CBS/nl/dataset/83157NED) | Psychosociale arbeidsbelasting werknemers; bedrijfstak | 2014-2025 |
| [83159NED](https://opendata.cbs.nl/#/CBS/nl/dataset/83159NED) | Fysieke arbeidsbelasting werknemers; bedrijfstak | 2014-2025 |
| [83156NED](https://opendata.cbs.nl/#/CBS/nl/dataset/83156NED) | Duurzame inzetbaarheid werknemers; bedrijfstak (optioneel) | 2014-2025 |

Beschrijvingen en eenheden van alle variabelen staan in `data/codebook.csv`.

### Goed om te weten

- **Betrouwbaarheidsintervallen.** De NEA-cijfers zijn schattingen op basis van een enquête. Bij
  elke waarde hoort een 95%-interval (de dimensie `Marges`). Die blijven bewaard als kolommen
  `_lo` / `_hi` en worden in de grafieken getoond als foutbalken of banden.
- **Trendbreuk in 2022.** Vanaf verslagjaar 2022 zijn de NEA-gegevens op enkele punten anders
  verzameld en verwerkt. Sommige onderwerpen, zoals slachtofferschap op het werk, zijn pas vanaf
  2022 onderling vergelijkbaar. De grafieken markeren de breuk met een stippellijn.
- **Trendbreuk in 2018 voor "gevaarlijk werk".** De vraag is toen veranderd; de tabel heeft aparte
  kolommen voor de jaren tot en vanaf 2018.
- 84031NED en 84030NED geven aantallen ongevallen (x 1.000), geen percentages.

## Zo draai je de analyse

Nodig: R (versie 4.1 of hoger). Ontbrekende pakketten worden bij de eerste keer automatisch
geïnstalleerd.

```r
source("run_all.R")
```

of stap voor stap:

1. `R/01_download.R` - downloadt de tabellen naar `data/raw/` en schrijft gelabelde `.rds`-bestanden en het codeboek
2. `R/02_build_sector_year.R` - koppelt ongevallen, fysieke en psychosociale belasting en tevredenheid tot `data/processed/sector_year.csv` (één rij per bedrijfstak per jaar)
3. `R/03_figures.R` - maakt de grafieken in `output/figures/`
4. `R/04_export_json.R` - exporteert de data voor het interactieve dashboard naar `viz/public/data/`

## Interactief dashboard (React + D3)

`viz/` is een kleine React-app die D3 gebruikt voor schalen, assen en animaties:

- **Bedrijfstakken vergeleken** - spreidingsdiagram per bedrijfstak. Je kiest zelf de maten op
  beide assen en voor de grootte van de stippen, een jaar (of het gemiddelde van 2022-2025) en of
  je de 95%-intervallen wilt zien. De correlatie (r) en een trendlijn staan erbij. Beweeg over een
  stip voor de waarden, klik om een bedrijfstak te volgen.
- **Ontwikkeling door de tijd** - trendlijnen met betrouwbaarheidsbanden voor de gevolgde
  bedrijfstakken, naast het totaal van alle bedrijfstakken, met de trendbreuk van 2022 gemarkeerd.
- **Wat voor ongevallen leiden tot verzuim?** - oorzaken van ongevallen met 4 of meer dagen
  verzuim, per jaar (2017-2024).

Nodig: Node.js (versie 20 of hoger). Na het draaien van de R-analyse:

```bash
cd viz
npm install
npm run dev      # open http://localhost:5173
npm run build    # statische site in viz/dist/
```

Elke push naar `main` die iets in `viz/` verandert, bouwt het dashboard opnieuw en publiceert het
op GitHub Pages (`.github/workflows/pages.yml`).

Let op: bij het gemiddelde van 2022-2025 is het getoonde 95%-interval het gemiddelde van de
jaarlijkse grenzen. Dat is een ruwe indicatie, geen echt interval voor het gemiddelde.

## Mappen

```
R/                 analysescripts (00_setup.R wordt door alle scripts geladen)
data/raw/          CBS-downloads (niet in git)
data/processed/    opgeschoonde en gekoppelde data
data/codebook.csv  beschrijving van de variabelen per tabel
output/figures/    grafieken
viz/               interactief dashboard (React + D3)
```

## Bevindingen

<!-- TODO -->

## Licentie

Code: <!-- TODO: bijvoorbeeld MIT -->. Data: CC BY 4.0, CBS/TNO.
