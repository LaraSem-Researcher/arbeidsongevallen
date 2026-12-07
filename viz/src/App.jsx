import { useCallback, useEffect, useMemo, useState } from "react";
import Scatter from "./charts/Scatter.jsx";
import TrendChart from "./charts/TrendChart.jsx";
import CausesChart from "./charts/CausesChart.jsx";
import MeasureSelect from "./Select.jsx";
import { SERIES } from "./format.js";

const load = (f) => fetch(`./data/${f}`).then((r) => r.json());

export default function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([load("sectors.json"), load("oorzaken.json"), load("meta.json")])
      .then(([sectors, oorzaken, meta]) => setData({ sectors, oorzaken, meta }))
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="status">Kon de data niet laden ({error}). Draai eerst <code>R/04_export_json.R</code>.</p>;
  if (!data) return <p className="status">Data laden…</p>;
  return <Dashboard {...data} />;
}

function Dashboard({ sectors, oorzaken, meta }) {
  const { measures } = meta;
  const years = useMemo(() => [...new Set(sectors.map((d) => d.jaar))].sort((a, b) => a - b), [sectors]);
  const avgYears = useMemo(() => years.filter((y) => y >= meta.nea_break_year), [years, meta]);
  const causeYears = useMemo(
    () => [...new Set(oorzaken.filter((d) => d.n != null).map((d) => d.jaar))].sort((a, b) => a - b),
    [oorzaken]
  );
  const sectorList = useMemo(() => {
    const seen = new Map();
    sectors.filter((d) => d.niveau === "sectie").forEach((d) => seen.set(d.sbi, d));
    return [...seen.values()].sort((a, b) => a.sbi.localeCompare(b.sbi));
  }, [sectors]);

  const [xKey, setXKey] = useState("pct_gevaarlijk");
  const [yKey, setYKey] = useState("pct_ongeval");
  const [sizeKey, setSizeKey] = useState("pct_veel_werk");
  const [year, setYear] = useState("avg");
  const [showCI, setShowCI] = useState(false);
  const [selected, setSelected] = useState(["F", "H", "D"]);
  const [trendKey, setTrendKey] = useState("pct_ongeval");
  const [causeYear, setCauseYear] = useState(causeYears.at(-1));

  // Stable colour per selected sector, in order of selection.
  const colorOf = useCallback(
    (sbi) => {
      const i = selected.indexOf(sbi);
      return i === -1 ? null : SERIES[i % SERIES.length];
    },
    [selected]
  );
  const toggle = useCallback(
    (sbi) => setSelected((s) => (s.includes(sbi) ? s.filter((x) => x !== sbi) : [...s, sbi])),
    []
  );

  const label = (k) => measures.find((m) => m.key === k)?.label;
  // Memoised so the chart does not redraw when only its tooltip changes.
  const trendBreaks = useMemo(() => [{ year: meta.nea_break_year, label: "Methodewijziging NEA" }], [meta]);
  const usesGevaarlijk = [xKey, yKey, sizeKey].includes("pct_gevaarlijk");
  const missingYear = year !== "avg" && year < meta.gevaarlijk_break_year && usesGevaarlijk;

  return (
    <main>
      <header>
        <p className="kicker">CBS/TNO · Nationale Enquête Arbeidsomstandigheden</p>
        <h1>Waar komen gevaarlijk werk, werkdruk en arbeidsongevallen samen?</h1>
        <p className="lede">
          Per bedrijfstak: het aandeel werknemers met een arbeidsongeval naast hun fysieke en psychische
          werkbelasting. De geselecteerde bedrijfstakken volg je ook in de trendgrafiek; standaard zijn dat energie,
          bouw en vervoer en opslag. Klik op een stip of een knop om bedrijfstakken toe te voegen of weg te halen.
        </p>
      </header>

      <section className="card">
        <h2>Bedrijfstakken vergeleken</h2>
        <div className="controls">
          <MeasureSelect label="Horizontaal" value={xKey} onChange={setXKey} measures={measures} />
          <MeasureSelect label="Verticaal" value={yKey} onChange={setYKey} measures={measures} />
          <MeasureSelect label="Grootte" value={sizeKey} onChange={setSizeKey} measures={measures} allowNone />
          <label className="control">
            <span>Jaar</span>
            <select value={year} onChange={(e) => setYear(e.target.value === "avg" ? "avg" : +e.target.value)}>
              <option value="avg">Gemiddelde {avgYears[0]}–{avgYears.at(-1)}</option>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
          <label className="control check">
            <input type="checkbox" checked={showCI} onChange={(e) => setShowCI(e.target.checked)} />
            <span>Toon 95%-intervallen</span>
          </label>
        </div>
        {missingYear && (
          <p className="warn">“Gevaarlijk werk” is vóór {meta.gevaarlijk_break_year} anders gevraagd en is daarom pas vanaf {meta.gevaarlijk_break_year} beschikbaar.</p>
        )}
        <Scatter
          rows={sectors} measures={measures} xKey={xKey} yKey={yKey} sizeKey={sizeKey}
          year={year} avgYears={avgYears} showCI={showCI} selected={selected} colorOf={colorOf} onToggle={toggle}
        />
      </section>

      <section className="card">
        <h2>Ontwikkeling door de tijd</h2>
        <div className="controls">
          <MeasureSelect label="Maat" value={trendKey} onChange={setTrendKey} measures={measures} />
        </div>
        <div className="chips" role="group" aria-label="Bedrijfstakken">
          {sectorList.map((s) => {
            const c = colorOf(s.sbi);
            return (
              <button
                key={s.sbi}
                className={`chip ${c ? "on" : ""}`}
                style={c ? { background: c, borderColor: c } : undefined}
                onClick={() => toggle(s.sbi)}
                aria-pressed={!!c}
                title={s.sector}
              >
                {s.sbi} {s.sector}
              </button>
            );
          })}
        </div>
        <TrendChart
          rows={sectors} measureKey={trendKey} measureLabel={label(trendKey)}
          selected={selected} colorOf={colorOf} breaks={trendBreaks}
        />
        <p className="note">
          Gestippeld: alle bedrijfstakken. Banden: 95%-betrouwbaarheidsinterval. Vanaf {meta.nea_break_year} is de NEA
          anders verzameld en verwerkt; vergelijk waarden over die grens met voorzichtigheid.
          {trendKey === "pct_gevaarlijk" && ` “Gevaarlijk werk” is pas vanaf ${meta.gevaarlijk_break_year} in deze vorm gevraagd.`}
        </p>
      </section>

      <section className="card">
        <h2>Wat voor ongevallen leiden tot verzuim?</h2>
        <p className="sub">Arbeidsongevallen met 4 of meer dagen verzuim naar oorzaak, alle werknemers.</p>
        <div className="years" role="group" aria-label="Jaar">
          {causeYears.map((y) => (
            <button key={y} className={y === causeYear ? "on" : ""} onClick={() => setCauseYear(y)}>{y}</button>
          ))}
        </div>
        <CausesChart rows={oorzaken} year={causeYear} />
        <p className="note">Paars: overbelasting (psychisch of fysiek), geen plotseling ongeval in de gewone zin. Aantallen zijn afgeronde schattingen op basis van een steekproef; de streepjes tonen het 95%-interval.</p>
      </section>

      <footer>{meta.bron} · Data bijgewerkt {meta.gegenereerd}</footer>
    </main>
  );
}
