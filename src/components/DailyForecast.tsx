import { ForecastEntry } from "../types/weather";
import { formatCityTime } from "../utils/cityTime";
import { summariseDays } from "../utils/dailyForecast";

interface DailyForecastProps {
    list: ForecastEntry[];
    timezone: number;
    now: { dt: number; temp: number } | undefined;
}

export function DailyForecast({ list, timezone, now }: DailyForecastProps) {
    return (
        <div className="w-full mt-4">
            <h3 className="text-slate-200 text-sm font-medium mb-3 uppercase tracking-wider">Daily Forecast</h3>
            <ul className="grid grid-cols-5 gap-1 sm:gap-2">
                {summariseDays(list, timezone, now).map((day) => (
                    <li key={day.date} className="flex flex-col items-center py-3 bg-slate-900/30 rounded-2xl border border-slate-600/30 shadow-sm">
                        <span className="text-sm font-medium">
                            {day.isToday ? "Today" : formatCityTime(day.dt, timezone, { weekday: "short" })}
                        </span>
                        <img className="w-10 h-10" src={`https://openweathermap.org/img/wn/${day.icon}.png`} alt={day.description} />
                        <span className="font-semibold">{day.high}°</span>
                        <span className="text-slate-200 text-sm">{day.low}°</span>
                        <span className="text-blue-200 text-xs mt-1 whitespace-nowrap" title="Chance of rain">💧{day.rainChance}%</span>
                    </li>
                ))}
            </ul>
        </div>
    )
}
