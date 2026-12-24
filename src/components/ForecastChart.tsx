import { useRef, PointerEvent } from "react"
import { AreaChart, Area, XAxis, YAxis, Tooltip, ReferenceLine, LabelList } from "recharts"
import { ForecastEntry, Unit } from "../types/weather"
import { formatCityTime } from "../utils/cityTime"

interface ForecastChartProps {
  list: ForecastEntry[];
  timezone: number; // the city's offset from UTC, in seconds
  unit: Unit;
}

interface Point {
  dt: number;
  time: string;
  day: string;
  startsDay: boolean;
  temp: number;
  feelsLike: number;
  description: string;
  rainChance: number;
  label?: string; // set only on each day's high and low
}

const POINT_WIDTH = 56;
const HEIGHT = 220;

function toPoints(list: ForecastEntry[], timezone: number, degree: string): Point[] {
  const points: Point[] = list.map((entry, index) => {
    const day = formatCityTime(entry.dt, timezone, { weekday: "short" });
    const previous = list[index - 1];
    return {
      dt: entry.dt,
      time: formatCityTime(entry.dt, timezone, { hour: "numeric" }),
      day,
      startsDay: !previous || formatCityTime(previous.dt, timezone, { weekday: "short" }) !== day,
      temp: Math.round(entry.main.temp),
      feelsLike: Math.round(entry.main.feels_like),
      description: entry.weather[0]?.description ?? "",
      rainChance: Math.round(entry.pop * 100),
    };
  });

  for (const day of new Set(points.map((p) => p.day))) {
    const sameDay = points.filter((p) => p.day === day);
    const high = sameDay.reduce((best, p) => (p.temp > best.temp ? p : best));
    const low = sameDay.reduce((best, p) => (p.temp < best.temp ? p : best));
    high.label = `${high.temp}${degree}`;
    low.label = `${low.temp}${degree}`;
  }

  return points;
}

export function ForecastChart({ list, timezone, unit }: ForecastChartProps) {
  const degree = unit === "metric" ? "°" : "°F";
  const points = toPoints(list, timezone, degree);
  const byTime = new Map(points.map((p) => [p.dt, p]));
  const chartWidth = Math.max(points.length * POINT_WIDTH, 300)

  // Mouse drag scrolls the chart; touch screens and trackpads already scroll on their own
  const drag = useRef<{ x: number; scrollLeft: number } | null>(null);
  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    drag.current = { x: event.clientX, scrollLeft: event.currentTarget.scrollLeft };
    event.currentTarget.setPointerCapture(event.pointerId); // keep dragging outside the chart
  };
  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    event.currentTarget.scrollLeft = drag.current.scrollLeft - (event.clientX - drag.current.x);
  };
  const endDrag = () => {
    drag.current = null;
  };

  // Two-line axis label: the time, with the day name under the first time of each day
  const renderTick = ({ x, y, payload }: { x: number | string; y: number | string; payload: { value: number } }) => {
    const point = byTime.get(payload.value);
    return (
      <g transform={`translate(${x},${y})`}>
        <text dy={10} textAnchor="middle" fill="#94a3b8" fontSize={12}>{point?.time}</text>
        {point?.startsDay && (
          <text dy={28} textAnchor="middle" fill="#fff" fontSize={12} fontWeight={600}>{point.day}</text>
        )}
      </g>
    );
  };

  return (
    <div className="w-full bg-slate-900/30 rounded-2xl border border-slate-600/30 shadow-sm p-4 mt-4">
      <h3 className="text-slate-400 text-sm font-medium mb-3 uppercase tracking-wider">
        Temperature Every 3 Hours
      </h3>

      {/* Scroll container */}
      <div
        className="w-full overflow-x-auto select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&_.recharts-wrapper]:cursor-grab! active:[&_.recharts-wrapper]:cursor-grabbing!"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onLostPointerCapture={endDrag}
      >
        <div style={{ width: chartWidth, height: HEIGHT }}>
          <AreaChart
            width={chartWidth}
            height={HEIGHT}
            data={points}
            margin={{ top: 24, right: 24, left: 24, bottom: 0 }}
          >
            <defs>
              <linearGradient id="temperatureFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#60a5fa" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#60a5fa" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="dt" tick={renderTick} interval={0} height={40} tickLine={false} axisLine={false} />
            {/* Hidden: it would scroll out of view, so the highs and lows are labelled instead */}
            <YAxis hide domain={["dataMin - 3", "dataMax + 1"]} />
            {points.slice(1).filter((p) => p.startsDay).map((p) => (
              <ReferenceLine key={p.dt} x={p.dt} stroke="#64748b" strokeDasharray="3 3" />
            ))}
            <Tooltip
              cursor={{ stroke: "#94a3b8" }}
              content={({ active, payload }) => {
                const point = payload?.[0]?.payload as Point | undefined;
                if (!active || !point) return null;
                return (
                  <div className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-xs text-slate-300 shadow-xl">
                    <p>{formatCityTime(point.dt, timezone, { weekday: "short", day: "numeric", month: "short", hour: "numeric" })}</p>
                    <p className="text-lg font-semibold text-white">{point.temp}{degree}</p>
                    <p>Feels like {point.feelsLike}{degree}</p>
                    <p className="capitalize">{point.description}</p>
                    <p>Rain chance {point.rainChance}%</p>
                  </div>
                );
              }}
            />
            <Area type="monotone" dataKey="temp" stroke="#60a5fa" strokeWidth={2} fill="url(#temperatureFill)" activeDot={{ r: 5, stroke: "#1e293b", strokeWidth: 2 }}>
              <LabelList dataKey="label" position="top" offset={8} fill="#e2e8f0" fontSize={12} />
            </Area>
          </AreaChart>
        </div>
      </div>
    </div>
  )
}
