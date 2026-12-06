# Export the data for the interactive D3/React visualisation (viz/) as JSON.
source("R/00_setup.R")
out_dir <- "viz/public/data"
dir.create(out_dir, recursive = TRUE, showWarnings = FALSE)

sy <- readRDS("data/processed/sector_year.rds")

# Measures available in the app: column prefix, Dutch label, first comparable year.
measures <- tibble::tribble(
  ~key,                 ~label,                                         ~group,
  "pct_ongeval",        "Werknemers met een arbeidsongeval",            "Ongevallen",
  "pct_ongeval_4dgn",   "Ongeval met 4+ dagen verzuim",                 "Ongevallen",
  "pct_gevaarlijk",     "Doet (soms/vaak) gevaarlijk werk",             "Fysieke belasting",
  "pct_veel_kracht",    "Regelmatig veel kracht zetten",                "Fysieke belasting",
  "pct_erg_snel_werken","Moet erg snel werken",                         "Werkdruk",
  "pct_veel_werk",      "Moet heel veel werk doen",                     "Werkdruk",
  "pct_psych_vermoeid", "Psychisch vermoeid door het werk",             "Werkdruk",
  "pct_tevreden_arbo",  "Tevreden met arbeidsomstandigheden",           "Tevredenheid"
)

sectors <- sy |>
  filter(niveau %in% c("totaal", "sectie"), !sbi %in% c("T", "U") | is.na(sbi)) |>
  mutate(sbi = if_else(niveau == "totaal", "Totaal", sbi),
         sector = if_else(niveau == "totaal", "Alle bedrijfstakken", sector),
         highlight = sbi %in% highlight_sectors) |>
  select(code, sbi, sector, niveau, highlight, jaar,
         starts_with(measures$key), -pct_gevaarlijk_tot2018,
         -starts_with("pct_gevaarlijk_tot2018"))

oorzaak <- load_table("verzuim_ongeval") |>
  tidy_nea("KenmerkenArbeidsongeval", "Arbeidsongeval4DagenVerzuimOfMeer_1") |>
  rename(n = Arbeidsongeval4DagenVerzuimOfMeer_1, n_lo = Arbeidsongeval4DagenVerzuimOfMeer_1_lo,
         n_hi = Arbeidsongeval4DagenVerzuimOfMeer_1_hi) |>
  filter(str_starts(label, "Oorzaak: ")) |>
  mutate(oorzaak = str_squish(str_remove(label, "^Oorzaak: "))) |>
  select(oorzaak, jaar, n, n_lo, n_hi)

meta <- list(
  measures = measures,
  nea_break_year = nea_break_year,
  gevaarlijk_break_year = 2018,
  bron = cbs_caption,
  gegenereerd = format(Sys.Date())
)

jsonlite::write_json(sectors, file.path(out_dir, "sectors.json"), na = "null", digits = NA)
jsonlite::write_json(oorzaak, file.path(out_dir, "oorzaken.json"), na = "null", digits = NA)
jsonlite::write_json(meta, file.path(out_dir, "meta.json"), auto_unbox = TRUE, digits = NA)
message("JSON written to ", out_dir)
