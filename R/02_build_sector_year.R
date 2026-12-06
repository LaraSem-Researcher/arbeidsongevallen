# Join accidents and working conditions into one table: one row per sector per year.
source("R/00_setup.R")

sector_dim <- "BedrijfstakkenBranchesSBI2008"

ongevallen <- load_table("ongevallen") |>
  tidy_nea(sector_dim, c("TotaalWerknemersMetEenOngeval_1",
                         "WerknemersOngeval4DgnOfMeerVerzuim_4")) |>
  rename_with(~ str_replace(.x, "TotaalWerknemersMetEenOngeval_1", "pct_ongeval") |>
                str_replace("WerknemersOngeval4DgnOfMeerVerzuim_4", "pct_ongeval_4dgn"))

fysiek <- load_table("fysiek") |>
  tidy_nea(sector_dim, c("GevaarlijkWerkTot2018_4", "GevaarlijkWerkVanaf2018_5",
                         "RegelmatigVeelKrachtZetten_1")) |>
  rename_with(~ str_replace(.x, "GevaarlijkWerkTot2018_4", "pct_gevaarlijk_tot2018") |>
                str_replace("GevaarlijkWerkVanaf2018_5", "pct_gevaarlijk") |>
                str_replace("RegelmatigVeelKrachtZetten_1", "pct_veel_kracht"))

psa <- load_table("psa") |>
  tidy_nea(sector_dim, c("ErgSnelWerken_1", "HeelVeelWerkDoen_2",
                         "PsychischeVermoeidheidDoorHetWerk_48")) |>
  rename_with(~ str_replace(.x, "ErgSnelWerken_1", "pct_erg_snel_werken") |>
                str_replace("HeelVeelWerkDoen_2", "pct_veel_werk") |>
                str_replace("PsychischeVermoeidheidDoorHetWerk_48", "pct_psych_vermoeid"))

inzet <- load_table("inzetbaarheid") |>
  tidy_nea(sector_dim, c("TevredenMetArbeidsomstandigheden_1")) |>
  rename_with(~ str_replace(.x, "TevredenMetArbeidsomstandigheden_1", "pct_tevreden_arbo"))

# The accident table has 30 sectors, the others have 52 (more detail in industry).
# A left join on code + jaar keeps the 30 sectors that have accident figures.
sector_year <- ongevallen |>
  left_join(select(fysiek, -label), by = c("code", "jaar")) |>
  left_join(select(psa, -label), by = c("code", "jaar")) |>
  left_join(select(inzet, -label), by = c("code", "jaar")) |>
  mutate(
    sbi = sbi_section(label),
    sector = str_remove(label, "^[A-U](-[A-U])? "),
    niveau = case_when(code == "T001081" ~ "totaal",
                       str_detect(sbi, "-") ~ "groep",
                       TRUE ~ "sectie"),
    na_nea_breuk = jaar >= nea_break_year
  ) |>
  relocate(code, sbi, sector, niveau, jaar, na_nea_breuk)

write_csv(sector_year, "data/processed/sector_year.csv")
saveRDS(sector_year, "data/processed/sector_year.rds")
message("sector_year: ", nrow(sector_year), " rows, ",
        n_distinct(sector_year$code), " sectors, years ",
        paste(range(sector_year$jaar), collapse = "-"))
