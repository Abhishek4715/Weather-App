import { expect, test } from "vitest";
import type { ForecastEntry } from "../types/weather";
import { summariseDays } from "./dailyForecast";

const INDIA = 5.5 * 3600;

function entry(utc: string, temp: number, pop = 0, icon = "01d"): ForecastEntry {
    return {
        dt: Date.parse(utc) / 1000,
        dt_txt: "",
        main: { temp, feels_like: temp, temp_min: temp, temp_max: temp, humidity: 50, pressure: 1010 },
        weather: [{ main: "Clear", icon, description: icon }],
        wind: { speed: 1, deg: 0 },
        pop,
    };
}

test("groups by the city's date, not the UTC date", () => {
    // 21:00 UTC is already the next morning in India
    const days = summariseDays([entry("2026-01-01T12:00Z", 20), entry("2026-01-01T21:00Z", 10)], INDIA);
    expect(days.map((day) => day.date)).toEqual(["2026-01-01", "2026-01-02"]);
});

test("uses the day's high, low and highest rain chance, with the midday icon", () => {
    const [day] = summariseDays([
        entry("2026-01-01T03:00Z", 8, 0.1, "09n"),
        entry("2026-01-01T12:00Z", 15, 0.2, "10d"),
        entry("2026-01-01T21:00Z", 11, 0.65, "13n"),
    ], 0);
    expect(day).toMatchObject({ high: 15, low: 8, rainChance: 65, icon: "10d" });
});

test("today also counts the current temperature", () => {
    const now = { dt: Date.parse("2026-01-01T14:00Z") / 1000, temp: 25 };
    const [today, tomorrow] = summariseDays([entry("2026-01-01T15:00Z", 20), entry("2026-01-02T12:00Z", 18)], 0, now);
    expect(today).toMatchObject({ isToday: true, high: 25, low: 20 });
    expect(tomorrow).toMatchObject({ isToday: false, high: 18 });
});

test("returns at most five days", () => {
    const list = [1, 2, 3, 4, 5, 6].map((day) => entry(`2026-01-0${day}T12:00Z`, 20));
    expect(summariseDays(list, 0)).toHaveLength(5);
});
