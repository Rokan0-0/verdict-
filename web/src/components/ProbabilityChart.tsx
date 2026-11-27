import { useState } from "react";
import type { PricePointView } from "../types/verdict";
import { formatGnot, formatProb } from "../lib/fpmmMath";

interface ProbabilityChartProps {
  points: PricePointView[];
  currentYesProbBps: number;
}

export function ProbabilityChart({
  points,
  currentYesProbBps,
}: ProbabilityChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 680;
  const height = 248;
  const x0 = 46;
  const x1 = 660;
  const y0 = 24;
  const y1 = 212;
  const plotW = x1 - x0;
  const plotH = y1 - y0;

  const series: PricePointView[] =
    points.length > 0
      ? points
      : [{ timestamp: Math.floor(Date.now() / 1000), yesProbBps: currentYesProbBps, volume: 0 }];

  const coords = series.map((pt, i) => {
    const x =
      series.length === 1
        ? i === 0
          ? x0
          : x1
        : x0 + (i * plotW) / (series.length - 1);
    const y = y0 + ((10_000 - pt.yesProbBps) * plotH) / 10_000;
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, pt };
  });

  if (coords.length === 1) {
    coords.push({ x: x1, y: coords[0].y, pt: coords[0].pt });
  }

  const linePoints = coords.map((c) => `${c.x},${c.y}`).join(" ");
  const areaPoints = `${x0},${y1} ${linePoints} ${coords[coords.length - 1].x},${y1}`;

  const active =
    hoverIdx !== null && coords[hoverIdx]
      ? coords[hoverIdx]
      : coords[coords.length - 1];

  const gridLevels = [7500, 5000, 2500];

  return (
    <div className="chart-shell">
      <div className="chart-header">
        <div>
          <span className="chart-prob">{formatProb(active.pt.yesProbBps)} YES</span>
          <span className="chart-subprob">
            {" "}
            / {formatProb(10_000 - active.pt.yesProbBps)} NO
          </span>
        </div>
        <div className="chart-meta mono">
          {new Date(active.pt.timestamp * 1000).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}{" "}
          · Vol {formatGnot(active.pt.volume, 1)}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="chart-svg"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="verdictYesGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00C896" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#00C896" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {gridLevels.map((bps) => {
          const y = y0 + ((10_000 - bps) * plotH) / 10_000;
          return (
            <g key={bps}>
              <line
                x1={x0}
                y1={y}
                x2={x1}
                y2={y}
                stroke={bps === 5000 ? "#303B4A" : "#1F2733"}
                strokeDasharray="4 4"
              />
              <text
                x={x0 - 8}
                y={y + 4}
                textAnchor="end"
                fill="#6E7A8A"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
              >
                {bps / 100}%
              </text>
            </g>
          );
        })}

        <line x1={x0} y1={y1} x2={x1} y2={y1} stroke="#242D38" />

        <polygon points={areaPoints} fill="url(#verdictYesGrad)" />
        <polyline
          points={linePoints}
          fill="none"
          stroke="#00C896"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {hoverIdx !== null && (
          <line
            x1={active.x}
            y1={y0}
            x2={active.x}
            y2={y1}
            stroke="#4B596B"
            strokeDasharray="3 3"
          />
        )}

        <circle
          cx={active.x}
          cy={active.y}
          r="7"
          fill="#00C896"
          fillOpacity="0.22"
        />
        <circle
          cx={active.x}
          cy={active.y}
          r="3.8"
          fill="#00C896"
          stroke="#0D1117"
          strokeWidth="1.5"
        />

        {coords.map((c, idx) => (
          <rect
            key={idx}
            x={Math.max(x0, c.x - plotW / Math.max(coords.length * 2, 2))}
            y={y0}
            width={Math.max(12, plotW / Math.max(coords.length, 1))}
            height={plotH}
            fill="transparent"
            onMouseEnter={() => setHoverIdx(idx)}
          />
        ))}
      </svg>
    </div>
  );
}
