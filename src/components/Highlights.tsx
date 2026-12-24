import { AirQuality } from "../types/weather";
import { formatCityTime } from "../utils/cityTime";

interface HighlightsProps {
    rainChance: number | undefined; // 0 to 1
    sunrise: number | undefined;
    sunset: number | undefined;
    timezone: number;
    air: AirQuality | null;
}

// OpenWeather's air quality index runs from 1 (best) to 5 (worst)
const AIR_LEVELS = [
    { label: "Good", color: "text-green-400" },
    { label: "Fair", color: "text-lime-300" },
    { label: "Moderate", color: "text-yellow-300" },
    { label: "Poor", color: "text-orange-400" },
    { label: "Very Poor", color: "text-red-400" },
];

export function Highlights({ rainChance, sunrise, sunset, timezone, air }: HighlightsProps) {
    const time = (dt: number | undefined) =>
        dt ? formatCityTime(dt, timezone, { hour: "numeric", minute: "2-digit" }) : "--";
    const level = air ? AIR_LEVELS[air.aqi - 1] : undefined;

    const items = [
        { label: "Rain (3h)", value: rainChance !== undefined ? `${Math.round(rainChance * 100)}%` : "--" },
        { label: "Sunrise", value: time(sunrise) },
        { label: "Sunset", value: time(sunset) },
    ];

    return (
        <div className="w-full mt-4 flex flex-col gap-3 px-2 sm:px-4 py-4 bg-slate-900/30 rounded-2xl border border-slate-600/30 shadow-sm">
            <div className="grid grid-cols-3 gap-2 text-center">
                {items.map(({ label, value }) => (
                    <div key={label} className="flex flex-col">
                        <span className="text-slate-200 text-xs sm:text-sm font-medium uppercase tracking-wide sm:tracking-wider">{label}</span>
                        <span className="text-base sm:text-lg font-semibold">{value}</span>
                    </div>
                ))}
            </div>
            <div className="border-t border-slate-600/30 pt-3 text-center">
                <span className="text-slate-200 text-sm font-medium uppercase tracking-wider">Air Quality </span>
                <span className={`text-lg font-semibold ${level?.color ?? ""}`}>{level?.label ?? "--"}</span>
                {air && (
                    <p className="text-slate-200 text-xs">
                        PM2.5 {Math.round(air.pm2_5)} · PM10 {Math.round(air.pm10)} µg/m³
                    </p>
                )}
            </div>
        </div>
    )
}
