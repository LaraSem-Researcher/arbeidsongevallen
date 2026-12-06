# Packages, table list and helpers. Sourced by every other script.

pkgs <- c("cbsodataR", "dplyr", "tidyr", "readr", "ggplot2", "stringr", "ggrepel", "jsonlite")
missing <- pkgs[!vapply(pkgs, requireNamespace, logical(1), quietly = TRUE)]
if (length(missing)) install.packages(missing, repos = "https://cloud.r-project.org")
suppressPackageStartupMessages(invisible(lapply(pkgs, library, character.only = TRUE)))

# CBS StatLine tables (CC BY 4.0; source: CBS/TNO, Nationale Enquête Arbeidsomstandigheden).
tables <- c(
  ongevallen      = "83158NED", # Arbeidsongevallen werknemers; bedrijfstak (2014-)
  verzuim_bedrijf = "84031NED", # Arbeidsongevallen 4+ dagen verzuim; bedrijfskenmerken (2014-)
  verzuim_ongeval = "84030NED", # Arbeidsongevallen 4+ dagen verzuim; kenmerken ongeval (2014-)
  psa             = "83157NED", # Psychosociale arbeidsbelasting werknemers; bedrijfstak
  fysiek          = "83159NED", # Fysieke arbeidsbelasting werknemers; bedrijfstak
  inzetbaarheid   = "83156NED"  # Duurzame inzetbaarheid werknemers; bedrijfstak (optional)
)

# NEA method change: from report year 2022 the data are collected and processed
# differently. Some items (e.g. slachtofferschap op werk) only compare from 2022.
nea_break_year <- 2022

# Sectors to highlight in charts (SBI 2008 section codes).
highlight_sectors <- c("D", "F", "H") # Energie, Bouw, Vervoer en opslag

# Load a processed table.
load_table <- function(name) readRDS(file.path("data/processed", paste0(name, ".rds")))

# Turn the Marges dimension (Waarde / ondergrens / bovengrens) into three columns per
# measure: <measure>, <measure>_lo, <measure>_hi. `dim` is the breakdown dimension.
tidy_nea <- function(d, dim, measures) {
  d |>
    mutate(
      jaar = as.integer(as.character(Perioden_label)),
      marge = recode(Marges, "MW00000" = "", "MOG0095" = "_lo", "MBG0095" = "_hi")
    ) |>
    select(code = all_of(dim), label = all_of(paste0(dim, "_label")), jaar, marge,
           all_of(measures)) |>
    mutate(code = str_trim(code), label = str_trim(as.character(label))) |>
    pivot_longer(all_of(measures), names_to = "measure") |>
    mutate(measure = paste0(measure, marge)) |>
    select(-marge) |>
    pivot_wider(names_from = measure, values_from = value)
}

# Section letter(s) from a sector label, e.g. "F Bouwnijverheid" -> "F".
sbi_section <- function(label) str_extract(label, "^[A-U](-[A-U])?(?= )")

theme_set(theme_minimal(base_size = 12) +
            theme(plot.title.position = "plot", plot.caption = element_text(colour = "grey40")))
# \u00ea = ê, written as an escape so the script works in any locale.
cbs_caption <- "Bron: CBS/TNO, Nationale Enqu\u00eate Arbeidsomstandigheden (CC BY 4.0)"
