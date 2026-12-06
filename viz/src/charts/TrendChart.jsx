import { useEffect, useMemo, useRef, useState } from "react";
import * as d3 from "d3";
import { useWidth } from "../hooks.js";
import Tooltip from "../Tooltip.jsx";
import { fmtPct, fmtCI, TOTAL } from "../format.js";

const HEIGHT = 380;
const M = { top: 28, right: 24, bottom: 36, left: 56 };

export default function TrendChart({ rows, measureKey, measureLabel, selected, colorOf, breaks }) {
  const [wrapRef, width] = useWidth();
  const svgRef = useRef(null);
  const [tip, setTip] = useState(null);

  // Series: total first, then the selected sectors.
  const series = useMemo(() => {
    const by = d3.group(rows, (d) => d.sbi);
    return ["Totaal", ...selected]
      .filter((s) => by.has(s))
      .map((s) => ({
        sbi: s,
        name: by.get(s)[0].sector,
        color: s === "Totaal" ? TOTAL : colorOf(s),
        values: by.get(s).filter((d) => d[measureKey] != null).sort((a, b) => a.jaar - b.jaar),
      }));
  }, [rows, selected, measureKey, colorOf]);

  useEffect(() => {
    if (!width) return;
    const svg = d3.select(svgRef.current);
    const w = width - M.left - M.right;
    const h = HEIGHT - M.top - M.bottom;
    const years = d3.extent(rows, (d) => d.jaar);
    const x = d3.scaleLinear(years, [0, w]);
    const yMax = d3.max(series.flatMap((s) => s.values), (d) => d[measureKey + "_hi"] ?? d[measureKey]) ?? 1;
    const y = d3.scaleLinear([0, yMax * 1.08], [h, 0]).nice();
    const t = svg.transition().duration(650).ease(d3.easeCubicInOut);

    const g = svg.selectAll("g.plot").data([null]).join("g").attr("class", "plot")
      .attr("transform", `translate(${M.left},${M.top})`);

    g.selectAll("g.x-axis").data([null]).join("g").attr("class", "axis x-axis")
      .attr("transform", `translate(0,${h})`)
      .call(d3.axisBottom(x).ticks(years[1] - years[0]).tickFormat(d3.format("d")).tickSize(0).tickPadding(10));
    g.selectAll("g.y-axis").data([null]).join("g").attr("class", "axis y-axis")
      .transition(t).call(d3.axisLeft(y).ticks(5).tickSize(-w).tickFormat((v) => `${v}%`));

    // Series breaks, drawn between the last year before and the first year after.
    const brk = g.selectAll("g.break").data(breaks, (d) => d.year).join((enter) => {
      const e = enter.append("g").attr("class", "break");
      e.append("line");
      e.append("text");
      return e;
    });
    brk.select("line").attr("x1", (d) => x(d.year - 0.5)).attr("x2", (d) => x(d.year - 0.5)).attr("y1", -8).attr("y2", h);
    brk.select("text").attr("x", (d) => x(d.year - 0.5) + 5).attr("y", -12).text((d) => d.label);

    const area = d3.area()
      .defined((d) => d[measureKey + "_lo"] != null)
      .x((d) => x(d.jaar)).y0((d) => y(d[measureKey + "_lo"])).y1((d) => y(d[measureKey + "_hi"]));
    const line = d3.line().x((d) => x(d.jaar)).y((d) => y(d[measureKey]));

    g.selectAll("path.band").data(series, (d) => d.sbi).join("path").attr("class", "band")
      .attr("fill", (d) => d.color)
      .transition(t).attr("d", (d) => area(d.values));
    g.selectAll("path.line").data(series, (d) => d.sbi).join("path").attr("class", "line")
      .attr("stroke", (d) => d.color)
      .attr("stroke-dasharray", (d) => (d.sbi === "Totaal" ? "5 4" : null))
      .transition(t).attr("d", (d) => line(d.values));
    g.selectAll("g.dots").data(series, (d) => d.sbi).join("g").attr("class", "dots")
      .attr("fill", (d) => d.color)
      .selectAll("circle").data((d) => d.values, (d) => d.jaar).join("circle")
      .attr("r", 3)
      .transition(t).attr("cx", (d) => x(d.jaar)).attr("cy", (d) => y(d[measureKey]));

    // Hover: vertical rule + tooltip with all series in that year.
    const rule = g.selectAll("line.rule").data([null]).join("line").attr("class", "rule")
      .attr("y1", 0).attr("y2", h).attr("opacity", 0);
    g.selectAll("rect.overlay").data([null]).join("rect").attr("class", "overlay")
      .attr("width", w).attr("height", h).attr("fill", "transparent")
      .on("mousemove", (event) => {
        const [mx] = d3.pointer(event);
        const yr = Math.round(x.invert(mx));
        rule.attr("x1", x(yr)).attr("x2", x(yr)).attr("opacity", 1);
        const [px, py] = d3.pointer(event, wrapRef.current);
        setTip({
          x: px, y: py,
          content: (
            <>
              <strong>{yr}</strong>
              {series.map((s) => {
                const v = s.values.find((d) => d.jaar === yr);
                return (
                  <div key={s.sbi} className="tip-row">
                    <span><i className="swatch" style={{ background: s.color }} />{s.name}</span>
                    <b>{fmtPct(v?.[measureKey])}</b>
                    <small>{v ? fmtCI(v[measureKey + "_lo"], v[measureKey + "_hi"]) : "geen gegevens"}</small>
                  </div>
                );
              })}
            </>
          ),
        });
      })
      .on("mouseleave", () => {
        rule.attr("opacity", 0);
        setTip(null);
      });
  }, [width, series, measureKey, breaks]);

  return (
    <div className="chart-wrap" ref={wrapRef}>
      <svg ref={svgRef} width={width} height={HEIGHT} role="img" aria-label={`Trend: ${measureLabel}`} />
      <Tooltip tip={tip} width={width} />
    </div>
  );
}
