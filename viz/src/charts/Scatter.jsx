import { useEffect, useMemo, useRef, useState } from "react";
import * as d3 from "d3";
import { useWidth } from "../hooks.js";
import Tooltip from "../Tooltip.jsx";
import { fmt2, fmtPct, fmtCI, MUTED, mean } from "../format.js";

const HEIGHT = 520;
const M = { top: 20, right: 30, bottom: 56, left: 64 };

// One point per sector: the value in `year`, or the mean over `avgYears`.
function pointsFor(rows, year, avgYears, keys) {
  const bySector = d3.group(rows, (d) => d.sbi);
  return [...bySector.values()].map((sRows) => {
    const use = year === "avg" ? sRows.filter((d) => avgYears.includes(d.jaar)) : sRows.filter((d) => d.jaar === year);
    const p = { ...sRows[0] };
    for (const k of keys) {
      if (!k) continue;
      for (const suf of ["", "_lo", "_hi"]) p[k + suf] = mean(use.map((d) => d[k + suf]));
    }
    return p;
  });
}

function pearson(pts, x, y) {
  const v = pts.filter((d) => d[x] != null && d[y] != null);
  if (v.length < 3) return null;
  const mx = d3.mean(v, (d) => d[x]), my = d3.mean(v, (d) => d[y]);
  const num = d3.sum(v, (d) => (d[x] - mx) * (d[y] - my));
  const den = Math.sqrt(d3.sum(v, (d) => (d[x] - mx) ** 2) * d3.sum(v, (d) => (d[y] - my) ** 2));
  return num / den;
}

export default function Scatter({ rows, measures, xKey, yKey, sizeKey, year, avgYears, showCI, selected, colorOf, onToggle }) {
  const [wrapRef, width] = useWidth();
  const svgRef = useRef(null);
  const [tip, setTip] = useState(null);
  const label = (k) => measures.find((m) => m.key === k)?.label ?? k;

  const sectorRows = useMemo(() => rows.filter((d) => d.niveau === "sectie"), [rows]);
  const points = useMemo(
    () => pointsFor(sectorRows, year, avgYears, [xKey, yKey, sizeKey]).filter((d) => d[xKey] != null && d[yKey] != null),
    [sectorRows, year, avgYears, xKey, yKey, sizeKey]
  );
  const r = pearson(points, xKey, yKey);

  // Axes fit the points on screen and animate along when the year or measure changes.
  // Interval bounds only count when they are shown (small sectors have very wide ones).
  const domain = (k) => [0, d3.max(points, (d) => (showCI ? d[k + "_hi"] ?? d[k] : d[k])) * 1.08];

  useEffect(() => {
    if (!width) return;
    const svg = d3.select(svgRef.current);
    const w = width - M.left - M.right;
    const h = HEIGHT - M.top - M.bottom;
    const x = d3.scaleLinear(domain(xKey), [0, w]).nice();
    const y = d3.scaleLinear(domain(yKey), [h, 0]).nice();
    const size = sizeKey
      ? d3.scaleSqrt(d3.extent(sectorRows, (d) => d[sizeKey]), [4, 18])
      : () => 7;
    const t = svg.transition().duration(700).ease(d3.easeCubicInOut);

    const g = svg.selectAll("g.plot").data([null]).join("g").attr("class", "plot")
      .attr("transform", `translate(${M.left},${M.top})`);

    // Axes and grid
    g.selectAll("g.x-axis").data([null]).join("g").attr("class", "axis x-axis")
      .attr("transform", `translate(0,${h})`)
      .transition(t).call(d3.axisBottom(x).ticks(6).tickSize(-h).tickFormat((v) => `${v}%`));
    g.selectAll("g.y-axis").data([null]).join("g").attr("class", "axis y-axis")
      .transition(t).call(d3.axisLeft(y).ticks(6).tickSize(-w).tickFormat((v) => `${v}%`));
    g.selectAll("text.x-title").data([label(xKey)]).join("text").attr("class", "axis-title x-title")
      .attr("x", w / 2).attr("y", h + 44).attr("text-anchor", "middle").text((d) => d);
    g.selectAll("text.y-title").data([label(yKey)]).join("text").attr("class", "axis-title y-title")
      .attr("transform", `translate(-48,${h / 2}) rotate(-90)`).attr("text-anchor", "middle").text((d) => d);

    // Least-squares trend line
    const valid = points.filter((d) => d[xKey] != null && d[yKey] != null);
    const reg = (() => {
      if (valid.length < 3) return null;
      const mx = d3.mean(valid, (d) => d[xKey]), my = d3.mean(valid, (d) => d[yKey]);
      const b = d3.sum(valid, (d) => (d[xKey] - mx) * (d[yKey] - my)) / d3.sum(valid, (d) => (d[xKey] - mx) ** 2);
      const [x0, x1] = d3.extent(valid, (d) => d[xKey]);
      return [[x0, my + b * (x0 - mx)], [x1, my + b * (x1 - mx)]];
    })();
    g.selectAll("line.reg").data(reg ? [reg] : []).join(
      (enter) => enter.append("line").attr("class", "reg")
        .attr("x1", (d) => x(d[0][0])).attr("y1", (d) => y(d[0][1]))
        .attr("x2", (d) => x(d[1][0])).attr("y2", (d) => y(d[1][1])),
      (update) => update,
      (exit) => exit.remove()
    ).transition(t)
      .attr("x1", (d) => x(d[0][0])).attr("y1", (d) => y(d[0][1]))
      .attr("x2", (d) => x(d[1][0])).attr("y2", (d) => y(d[1][1]));

    const fill = (d) => colorOf(d.sbi) ?? MUTED;
    const isEmph = (d) => selected.includes(d.sbi);

    // Confidence intervals (cross-hairs)
    const ci = g.selectAll("g.ci").data(showCI ? points : [], (d) => d.sbi).join(
      (enter) => {
        const e = enter.append("g").attr("class", "ci").attr("opacity", 0);
        e.append("line").attr("class", "ci-x");
        e.append("line").attr("class", "ci-y");
        return e;
      },
      (update) => update,
      (exit) => exit.transition(t).attr("opacity", 0).remove()
    );
    ci.transition(t).attr("opacity", 1).attr("stroke", fill);
    ci.select(".ci-x").transition(t)
      .attr("x1", (d) => x(d[xKey + "_lo"] ?? d[xKey])).attr("x2", (d) => x(d[xKey + "_hi"] ?? d[xKey]))
      .attr("y1", (d) => y(d[yKey])).attr("y2", (d) => y(d[yKey]));
    ci.select(".ci-y").transition(t)
      .attr("y1", (d) => y(d[yKey + "_lo"] ?? d[yKey])).attr("y2", (d) => y(d[yKey + "_hi"] ?? d[yKey]))
      .attr("x1", (d) => x(d[xKey])).attr("x2", (d) => x(d[xKey]));

    // Points
    g.selectAll("circle.pt").data(points, (d) => d.sbi).join(
      (enter) => enter.append("circle").attr("class", "pt")
        .attr("cx", (d) => x(d[xKey])).attr("cy", (d) => y(d[yKey])).attr("r", 0),
      (update) => update,
      (exit) => exit.transition(t).attr("r", 0).remove()
    )
      .on("mouseenter", (event, d) => {
        const [px, py] = d3.pointer(event, wrapRef.current);
        setTip({
          x: px, y: py,
          content: (
            <>
              <strong>{d.sbi} {d.sector}</strong>
              {[xKey, yKey, sizeKey].filter(Boolean).map((k) => (
                <div key={k} className="tip-row">
                  <span>{label(k)}</span>
                  <b>{fmtPct(d[k])}</b>
                  <small>{fmtCI(d[k + "_lo"], d[k + "_hi"])}</small>
                </div>
              ))}
              <div className="tip-hint">{selected.includes(d.sbi) ? "Klik om niet meer te volgen" : "Klik om in de trendgrafiek te volgen"}</div>
            </>
          ),
        });
        d3.select(event.currentTarget).raise().attr("stroke-width", 2.5);
      })
      .on("mouseleave", (event) => {
        setTip(null);
        d3.select(event.currentTarget).attr("stroke-width", 1);
      })
      .on("click", (_, d) => onToggle(d.sbi))
      .classed("selected", (d) => selected.includes(d.sbi))
      .transition(t)
      .attr("cx", (d) => x(d[xKey])).attr("cy", (d) => y(d[yKey]))
      .attr("r", (d) => (sizeKey && d[sizeKey] != null ? size(d[sizeKey]) : 7))
      .attr("fill", fill)
      .attr("fill-opacity", (d) => (isEmph(d) ? 0.9 : 0.55));

    // Labels for highlighted and selected sectors
    g.selectAll("text.pt-label").data(points.filter(isEmph), (d) => d.sbi).join(
      (enter) => enter.append("text").attr("class", "pt-label").attr("opacity", 0)
        .attr("x", (d) => x(d[xKey])).attr("y", (d) => y(d[yKey])),
      (update) => update,
      (exit) => exit.transition(t).attr("opacity", 0).remove()
    )
      .text((d) => d.sector)
      .attr("fill", fill)
      .transition(t)
      .attr("opacity", 1)
      .attr("x", (d) => x(d[xKey]) + (sizeKey ? size(d[sizeKey] ?? 0) : 7) + 4)
      .attr("y", (d) => y(d[yKey]) + 4);
  }, [width, points, xKey, yKey, sizeKey, showCI, selected, colorOf]);

  return (
    <div className="chart-wrap" ref={wrapRef}>
      <div className="chart-note">
        {r != null && <>Correlatie tussen beide maten: <b>r = {fmt2(r)}</b> ({points.length} bedrijfstakken). </>}
        {sizeKey && <>Grootte van de stip: {label(sizeKey).toLowerCase()}.</>}
      </div>
      <svg ref={svgRef} width={width} height={HEIGHT} role="img" aria-label={`Spreidingsdiagram: ${label(xKey)} tegen ${label(yKey)}`} />
      <Tooltip tip={tip} width={width} />
    </div>
  );
}
