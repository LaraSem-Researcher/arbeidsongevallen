import { useEffect, useMemo, useRef, useState } from "react";
import * as d3 from "d3";
import { useWidth } from "../hooks.js";
import Tooltip from "../Tooltip.jsx";
import { fmtInt } from "../format.js";

const ROW = 30;
const M = { top: 8, right: 40, bottom: 30, left: 230 };

// Accidents with 4+ days absence by cause. Values are in thousands of accidents.
export default function CausesChart({ rows, year }) {
  const [wrapRef, width] = useWidth();
  const svgRef = useRef(null);
  const [tip, setTip] = useState(null);

  const data = useMemo(
    () => rows.filter((d) => d.jaar === year && d.n != null).sort((a, b) => b.n - a.n),
    [rows, year]
  );
  const prev = useMemo(() => new Map(rows.filter((d) => d.jaar === year - 1).map((d) => [d.oorzaak, d.n])), [rows, year]);
  const height = M.top + M.bottom + ROW * 12;

  useEffect(() => {
    if (!width) return;
    const svg = d3.select(svgRef.current);
    const w = width - M.left - M.right;
    const h = height - M.top - M.bottom;
    // Fixed x domain over all years so bar lengths compare across years.
    const x = d3.scaleLinear([0, d3.max(rows, (d) => d.n_hi ?? d.n)], [0, w]).nice();
    const y = d3.scaleBand(data.map((d) => d.oorzaak), [0, h]).padding(0.25);
    const t = svg.transition().duration(750).ease(d3.easeCubicInOut);

    const g = svg.selectAll("g.plot").data([null]).join("g").attr("class", "plot")
      .attr("transform", `translate(${M.left},${M.top})`);
    g.selectAll("g.x-axis").data([null]).join("g").attr("class", "axis x-axis")
      .attr("transform", `translate(0,${h})`)
      .call(d3.axisBottom(x).ticks(6).tickSize(-h).tickFormat((v) => `${fmtInt(v * 1000)}`));

    const row = g.selectAll("g.bar").data(data, (d) => d.oorzaak).join((enter) => {
      const e = enter.append("g").attr("class", "bar").attr("transform", (d) => `translate(0,${y(d.oorzaak)})`);
      e.append("rect").attr("height", y.bandwidth()).attr("width", 0);
      e.append("line").attr("class", "err");
      e.append("text").attr("class", "bar-label").attr("x", -10).attr("text-anchor", "end");
      return e;
    });
    row.transition(t).attr("transform", (d) => `translate(0,${y(d.oorzaak)})`);
    row.select("rect").attr("height", y.bandwidth())
      .attr("class", (d) => (d.oorzaak.includes("overbelasting") ? "psych" : null))
      .transition(t).attr("width", (d) => x(d.n));
    row.select("line.err")
      .attr("y1", y.bandwidth() / 2).attr("y2", y.bandwidth() / 2)
      .transition(t).attr("x1", (d) => x(d.n_lo ?? d.n)).attr("x2", (d) => x(d.n_hi ?? d.n));
    row.select("text.bar-label").attr("y", y.bandwidth() / 2).attr("dy", "0.35em").text((d) => d.oorzaak);

    row.on("mouseenter", (event, d) => {
      const [px, py] = d3.pointer(event, wrapRef.current);
      const p = prev.get(d.oorzaak);
      setTip({
        x: px, y: py,
        content: (
          <>
            <strong>{d.oorzaak}</strong>
            <div className="tip-row"><span>Ongevallen in {year}</span><b>± {fmtInt(d.n * 1000)}</b>
              <small>95%-interval {fmtInt(d.n_lo * 1000)}–{fmtInt(d.n_hi * 1000)}</small></div>
            {p != null && <div className="tip-row"><span>In {year - 1}</span><b>± {fmtInt(p * 1000)}</b></div>}
          </>
        ),
      });
    }).on("mouseleave", () => setTip(null));
  }, [width, data, rows, prev, year, height]);

  return (
    <div className="chart-wrap" ref={wrapRef}>
      <svg ref={svgRef} width={width} height={height} role="img" aria-label={`Oorzaken van arbeidsongevallen, ${year}`} />
      <Tooltip tip={tip} width={width} />
    </div>
  );
}
