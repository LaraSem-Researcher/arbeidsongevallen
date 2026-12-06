# Run the whole pipeline from a fresh clone.
source("R/01_download.R")
source("R/02_build_sector_year.R")
source("R/03_figures.R")
source("R/04_export_json.R")
