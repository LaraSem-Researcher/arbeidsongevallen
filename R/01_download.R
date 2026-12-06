# Download the CBS tables, save the raw CSVs, labelled .rds files and a codebook.
source("R/00_setup.R")
dir.create("data/processed", recursive = TRUE, showWarnings = FALSE)

codebook <- list()
for (name in names(tables)) {
  id <- tables[[name]]
  message("Downloading ", id, " (", name, ")")
  d <- cbs_get_data(id, dir = file.path("data/raw", id)) |> cbs_add_label_columns()
  saveRDS(d, file.path("data/processed", paste0(name, ".rds")))

  meta <- cbs_get_meta(id)
  codebook[[name]] <- meta$DataProperties |>
    filter(Key != "") |>
    transmute(table = id, table_name = name, variable = Key, type = Type,
              title = Title, unit = Unit, description = str_squish(Description))
}

bind_rows(codebook) |> write_csv("data/codebook.csv")
message("Done. Codebook written to data/codebook.csv")
