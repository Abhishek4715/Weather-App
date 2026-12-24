import { useState, useEffect } from "react";
import { WeatherData, ForecastData, CitySuggestion, Coords, Unit } from "../types/weather";

export function useWeatherData(coords: Coords | null, unit: Unit, API_KEY: string, addToHistory: (item: CitySuggestion) => void) {
    const [data, setData] = useState<WeatherData>({});
    const [forecast, setForecast] = useState<ForecastData | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);



    useEffect(() => {
        // Aborted when the place or unit changes, so a late reply can't replace newer weather
        const controller = new AbortController();
        const { signal } = controller;
        const fetchDataFun = async (coords: Coords) => {
            setLoading(true);
            setError(null);

            try {
                const query = `lat=${coords.lat}&lon=${coords.lon}&appid=${API_KEY}&units=${unit}`;
                const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?${query}`;
                const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?${query}`;
                const [weatherRes, forecastRes] = await Promise.all([
                    fetch(weatherUrl, { cache: "no-store", signal }),
                    fetch(forecastUrl, { cache: "no-store", signal })
                ])

                if (!weatherRes.ok || !forecastRes.ok) {
                    throw new Error("Failed to fetch weather");
                }

                const weatherJson = await weatherRes.json();
                const forecastJson = await forecastRes.json();
                if (signal.aborted) return;
                // OpenWeather names the nearest station, so prefer the picked name
                const name: string = coords.name ?? weatherJson.name;
                const country: string = coords.country ?? weatherJson.sys?.country ?? "";
                setData({ ...weatherJson, name });
                setForecast(forecastJson);

                const newHistoryItem: CitySuggestion = {
                    name,
                    country,
                    state: coords.state ?? "",
                    lat: coords.lat,
                    lon: coords.lon,
                };

                addToHistory(newHistoryItem);
            } catch (error) {
                if (signal.aborted) return;
                setData({});
                setForecast(null);
                setError(error instanceof Error ? error.message : "City not found");
            }
            finally {
                // A cancelled request leaves the spinner to the one that replaced it
                if (!signal.aborted) setLoading(false);
            }
        }

        if (coords) fetchDataFun(coords)
        return () => controller.abort();
    }, [coords, unit, API_KEY, addToHistory]);
    return { data, forecast, loading, error };
}