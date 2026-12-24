import type { ForecastEntry } from "../types/weather.js";

export interface DaySummary {
    date: string; // YYYY-MM-DD in the city
    isToday: boolean;
    dt: number;
    high: number;
    low: number;
    rainChance: number; // percent
    icon: string;
    description: string;
}

// Groups the 3-hour forecast entries into days, using the city's calendar
export function summariseDays(list: ForecastEntry[], timezone: number, now?: { dt: number; temp: number }): DaySummary[] {
    const dateOf = (dt: number) => new Date((dt + timezone) * 1000).toISOString().slice(0, 10);
    const today = now ? dateOf(now.dt) : undefined;
    const days = new Map<string, ForecastEntry[]>();
    for (const entry of list) {
        const date = dateOf(entry.dt);
        days.set(date, [...(days.get(date) ?? []), entry]);
    }

    const hourOf = (entry: ForecastEntry) => new Date((entry.dt + timezone) * 1000).getUTCHours();

    return [...days].slice(0, 5).map(([date, entries]) => {
        // The entry closest to midday best represents the day's weather
        const midday = entries.reduce((best, entry) =>
            Math.abs(hourOf(entry) - 12) < Math.abs(hourOf(best) - 12) ? entry : best
        );
        // The forecast only covers hours still to come, so today also counts the current temperature
        const isToday = date === today;
        const current = isToday && now ? [now.temp] : [];
        return {
            date,
            isToday,
            dt: midday.dt,
            high: Math.round(Math.max(...current, ...entries.map((e) => e.main.temp_max))),
            low: Math.round(Math.min(...current, ...entries.map((e) => e.main.temp_min))),
            rainChance: Math.round(Math.max(...entries.map((e) => e.pop)) * 100),
            icon: midday.weather[0]?.icon.replace("n", "d") ?? "01d",
            description: midday.weather[0]?.description ?? "",
        };
    });
}
