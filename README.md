# Arbeidsongevallen en veiligheidscultuur per bedrijfstak

**Live dashboard:** https://larasem-researcher.github.io/arbeidsongevallen/

**Central question:** In which sectors do dangerous work, work pressure and work accidents come
together, and what does that say about where safety culture matters most?

<!-- TODO: short motivation and who this is for -->

## Data

All tables are CBS StatLine open data (CC BY 4.0). Source: CBS/TNO, Nationale Enquête
Arbeidsomstandigheden (NEA). They break down by sector (SBI 2008) and year and join on both.

| Table | Contents | Period |
|---|---|---|
| [83158NED](https://opendata.cbs.nl/#/CBS/nl/dataset/83158NED) | Arbeidsongevallen werknemers; bedrijfstak | 2014-2025 |
| [84031NED](https://opendata.cbs.nl/#/CBS/nl/dataset/84031NED) | Arbeidsongevallen 4+ dagen verzuim; bedrijfskenmerken (sector, establishment size) | 2014-2024 |
| [84030NED](https://opendata.cbs.nl/#/CBS/nl/dataset/84030NED) | Arbeidsongevallen 4+ dagen verzuim; kenmerken ongeval | 2014-2024 |
| [83157NED](https://opendata.cbs.nl/#/CBS/nl/dataset/83157NED) | Psychosociale arbeidsbelasting werknemers; bedrijfstak | 2014-2025 |
| [83159NED](https://opendata.cbs.nl/#/CBS/nl/dataset/83159NED) | Fysieke arbeidsbelasting werknemers; bedrijfstak | 2014-2025 |
| [83156NED](https://opendata.cbs.nl/#/CBS/nl/dataset/83156NED) | Duurzame inzetbaarheid werknemers; bedrijfstak (optional) | 2014-2025 |

Variable descriptions and units for every table are in `data/codebook.csv`.

### Things to know

- **Confidence intervals.** NEA figures are survey estimates. Each value comes with a 95%
  interval (the `Marges` dimension), kept as `_lo` / `_hi` columns and shown as error bars.
- **Series break in 2022.** From report year 2022 the NEA data are collected and processed
  differently. Some items, such as victimisation at work, only compare from 2022 onward.
  Charts mark the break with a dashed line.
- **Series break in 2018 for "gevaarlijk werk".** The question changed; the table has separate
  columns before and from 2018.
- 84031NED and 84030NED report numbers of accidents (x 1,000), not percentages.

## How to run

Requires R (>= 4.1). Missing packages are installed on first run.

```r
source("run_all.R")
```

or step by step:

1. `R/01_download.R` - downloads the tables to `data/raw/`, writes labelled `.rds` files and the codebook
2. `R/02_build_sector_year.R` - joins accidents, physical and psychosocial load and job satisfaction into `data/processed/sector_year.csv` (one row per sector per year)
3. `R/03_figures.R` - writes the charts to `output/figures/`
4. `R/04_export_json.R` - exports the data for the interactive visualisation to `viz/public/data/`

## Interactive visualisation (React + D3)

`viz/` is a small React app that uses D3 for scales, axes and animated transitions:

- **Bedrijfstakken vergeleken** - scatter plot per sector with selectable measures on both axes and
  dot size, a year selector (or the 2022-2025 average), optional 95% intervals, the correlation (r)
  and a trend line. Hover for values, click to follow a sector.
- **Ontwikkeling door de tijd** - trend lines with confidence bands for the followed sectors
  against all sectors, with the 2022 NEA break marked.
- **Wat voor ongevallen leiden tot verzuim?** - causes of accidents with 4+ days absence per year (2017-2024).

Requires Node.js (>= 20). After running the R pipeline:

```bash
cd viz
npm install
npm run dev      # open http://localhost:5173
npm run build    # static site in viz/dist/
```

Every push to `main` that changes `viz/` rebuilds and republishes the dashboard on GitHub Pages
(`.github/workflows/pages.yml`).

Note: for the 2022-2025 average the 95% interval shown is the mean of the yearly bounds, a rough
indication rather than a proper interval for the average.

## Structure

```
R/                 analysis scripts (00_setup.R is sourced by all)
data/raw/          CBS downloads (not in git)
data/processed/    cleaned and joined data
data/codebook.csv  variable descriptions per table
output/figures/    charts
viz/               interactive React + D3 visualisation
```

## Findings

<!-- TODO -->

## License

Code: <!-- TODO: e.g. MIT -->. Data: CC BY 4.0, CBS/TNO.
