# Figures for the central question: where do dangerous work, work pressure and
# accidents come together?
source("R/00_setup.R")
dir.create("output/figures", recursive = TRUE, showWarnings = FALSE)

sy <- readRDS("data/processed/sector_year.rds")
secties <- filter(sy, niveau == "sectie", !sbi %in% c("T", "U")) # T/U: too few respondents

# 1. Trend in accidents, all employees, with 95% interval and the NEA break -----------
p1 <- sy |>
  filter(niveau == "totaal") |>
  ggplot(aes(jaar, pct_ongeval)) +
  geom_vline(xintercept = nea_break_year - 0.5, linetype = "dashed", colour = "grey50") +
  annotate("text", x = nea_break_year - 0.4, y = Inf, vjust = 1.5, hjust = 0, size = 3.2,
           colour = "grey40", label = "Methodewijziging NEA") +
  geom_ribbon(aes(ymin = pct_ongeval_lo, ymax = pct_ongeval_hi), fill = "steelblue", alpha = 0.2) +
  geom_line(colour = "steelblue", linewidth = 1) +
  geom_point(colour = "steelblue") +
  scale_x_continuous(breaks = seq(2014, 2026, 2)) +
  expand_limits(y = 0) +
  labs(title = "Werknemers met een arbeidsongeval",
       subtitle = "% van alle werknemers, met 95%-betrouwbaarheidsinterval",
       x = NULL, y = NULL, caption = cbs_caption)
ggsave("output/figures/01_trend_ongevallen.png", p1, width = 8, height = 5, dpi = 150)

# 2. Dangerous work vs accidents by sector ---------------------------------------------
# Average over the years since the NEA break (more stable than a single year).
scatter <- secties |>
  filter(na_nea_breuk) |>
  group_by(sbi, sector) |>
  summarise(across(c(pct_gevaarlijk, pct_ongeval, pct_veel_werk), \(x) mean(x, na.rm = TRUE)),
            jaren = paste(range(jaar), collapse = "-"), .groups = "drop") |>
  mutate(highlight = sbi %in% highlight_sectors)

p2 <- ggplot(scatter, aes(pct_gevaarlijk, pct_ongeval)) +
  geom_smooth(method = "lm", formula = y ~ x, se = FALSE, colour = "grey70", linewidth = 0.6) +
  geom_point(aes(size = pct_veel_werk, colour = highlight), alpha = 0.85) +
  ggrepel::geom_text_repel(aes(label = sector, colour = highlight), size = 3, seed = 1,
                           min.segment.length = 0.3, box.padding = 0.4) +
  scale_colour_manual(values = c(`TRUE` = "#c0392b", `FALSE` = "grey45"), guide = "none") +
  scale_size_continuous(range = c(2, 7), name = "% heel veel werk") +
  labs(title = "Gevaarlijk werk en arbeidsongevallen per bedrijfstak",
       subtitle = paste0("Gemiddelde ", unique(scatter$jaren),
                         "; rood = energie, bouw, vervoer en opslag"),
       x = "% werknemers dat (soms/vaak) gevaarlijk werk doet",
       y = "% werknemers met een arbeidsongeval", caption = cbs_caption) +
  theme(legend.position = "bottom")
ggsave("output/figures/02_scatter_gevaarlijk_ongeval.png", p2, width = 9, height = 6.5, dpi = 150)

# 3. Accident rate by sector, latest year, with error bars -------------------------------
laatste <- max(secties$jaar[!is.na(secties$pct_ongeval)])
p3 <- secties |>
  filter(jaar == laatste) |>
  mutate(sector = reorder(sector, pct_ongeval), highlight = sbi %in% highlight_sectors) |>
  ggplot(aes(pct_ongeval, sector, colour = highlight)) +
  geom_errorbar(aes(xmin = pct_ongeval_lo, xmax = pct_ongeval_hi), width = 0.3, orientation = "y") +
  geom_point(size = 2.5) +
  scale_colour_manual(values = c(`TRUE` = "#c0392b", `FALSE` = "grey40"), guide = "none") +
  labs(title = paste("Werknemers met een arbeidsongeval per bedrijfstak,", laatste),
       subtitle = "% van werknemers, met 95%-betrouwbaarheidsinterval",
       x = NULL, y = NULL, caption = cbs_caption)
ggsave("output/figures/03_ongevallen_per_sector.png", p3, width = 9, height = 7, dpi = 150)

# 4. What kind of accident: causes of accidents with 4+ days absence ---------------------
oorzaak <- load_table("verzuim_ongeval") |>
  tidy_nea("KenmerkenArbeidsongeval", "Arbeidsongeval4DagenVerzuimOfMeer_1") |>
  rename(n = Arbeidsongeval4DagenVerzuimOfMeer_1, n_lo = Arbeidsongeval4DagenVerzuimOfMeer_1_lo,
         n_hi = Arbeidsongeval4DagenVerzuimOfMeer_1_hi) |>
  filter(str_starts(label, "Oorzaak: "), !is.na(n))
laatste_o <- max(oorzaak$jaar)
eenheid <- read_csv("data/codebook.csv", show_col_types = FALSE) |>
  filter(table == tables[["verzuim_ongeval"]], variable == "Arbeidsongeval4DagenVerzuimOfMeer_1") |>
  pull(unit)

p4 <- oorzaak |>
  filter(jaar == laatste_o) |>
  mutate(label = reorder(str_squish(str_remove(label, "^Oorzaak: ")), n)) |>
  ggplot(aes(n, label)) +
  geom_col(fill = "steelblue", alpha = 0.8) +
  geom_errorbar(aes(xmin = n_lo, xmax = n_hi), width = 0.3, orientation = "y", colour = "grey30") +
  labs(title = paste("Oorzaak van arbeidsongevallen met 4+ dagen verzuim,", laatste_o),
       subtitle = paste("Aantal ongevallen,", sub("x 1 000", "x 1.000", eenheid)), x = NULL, y = NULL, caption = cbs_caption)
ggsave("output/figures/04_oorzaak_ongevallen.png", p4, width = 9, height = 5.5, dpi = 150)

message("Figures written to output/figures/")
