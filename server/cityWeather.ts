import { fetchOpenWeather, fetchWithRetry, type OpenWeatherEndpoint } from "./openweather.js";
import { summariseDays } from "../src/utils/dailyForecast.js";
import type { ForecastData, WeatherData } from "../src/types/weather.js";

const AIR_LEVELS = ["Good", "Fair", "Moderate", "Poor", "Very Poor"];

interface Place {
    name: string;
    state?: string;
    country: string;
    lat: number;
    lon: number;
}

// Everything the chatbot needs to know about one city, kept short to save tokens
export async function getCityWeather(city: string, units: string, key: string) {
    // The model has already fixed any spelling, so OpenWeather's exact search is enough here
    const search = await fetchWithRetry(`https://api.openweathermap.org/geo/1.0/direct?${new URLSearchParams({ q: city, limit: "1", appid: key })}`);
    if (!search.ok) throw new Error("City search failed");
    const place = ((await search.json()) as Place[])[0];
    if (!place) return { city, error: "City not found" };

    const { lat, lon } = place;
    const load = async <T>(type: OpenWeatherEndpoint): Promise<T> => {
        const response = await fetchOpenWeather(type, lat, lon, units, key);
        if (!response.ok) throw new Error(`OpenWeather ${type} failed with status ${response.status}`);
        return (await response.json()) as T;
    };
    const [now, forecast, air] = await Promise.all([
        load<WeatherData>("weather"),
        load<ForecastData>("forecast"),
        // Air quality is a bonus, so carry on without it
        load<{ list: { main: { aqi: number } }[] }>("air_pollution").catch(() => null),
    ]);

    const current = now.dt !== undefined && now.main ? { dt: now.dt, temp: now.main.temp } : undefined;
    return {
        place: [place.name, place.state, place.country].filter(Boolean).join(", "),
        now: {
            temperature: now.main?.temp,
            feelsLike: now.main?.feels_like,
            humidityPercent: now.main?.humidity,
            windSpeed: now.wind?.speed,
            condition: now.weather?.[0]?.description,
            airQuality: AIR_LEVELS[(air?.list[0]?.main.aqi ?? 0) - 1] ?? "unknown",
        },
        days: summariseDays(forecast.list, forecast.city.timezone, current).map((day) => ({
            date: day.date,
            high: day.high,
            low: day.low,
            rainChancePercent: day.rainChance,
            condition: day.description,
        })),
    };
}
