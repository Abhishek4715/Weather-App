import { ForecastEntry, Unit } from "../types/weather";
import { formatCityTime } from "../utils/cityTime";
import { summariseDays } from "../utils/dailyForecast";

interface DailyForecastProps {
    list: ForecastEntry[];
    timezone: number;
    unit: Unit;
    now: { dt: number; temp: number } | undefined;
}

export function DailyForecast({ list, timezone, unit, now }: DailyForecastProps) {
    const degree = unit === "metric" ? "°" : "°F";

    return (
        <div className="w-full mt-4">
            <h3 className="text-slate-400 text-sm font-medium mb-3 uppercase tracking-wider">Daily Forecast</h3>
            <ul className="grid grid-cols-5 gap-2">
                {summariseDays(list, timezone, now).map((day) => (
                    <li key={day.date} className="flex flex-col items-center py-3 bg-slate-900/30 rounded-2xl border border-slate-600/30 shadow-sm">
                        <span className="text-sm font-medium">
                            {day.isToday ? "Today" : formatCityTime(day.dt, timezone, { weekday: "short" })}
                        </span>
                        <img className="w-10 h-10" src={`https://openweathermap.org/img/wn/${day.icon}.png`} alt={day.description} />
                        <span className="font-semibold">{day.high}{degree}</span>
                        <span className="text-slate-400 text-sm">{day.low}{degree}</span>
                        <span className="text-blue-300 text-xs mt-1" title="Chance of rain">💧 {day.rainChance}%</span>
                    </li>
                ))}
            </ul>
        </div>
    )
}
