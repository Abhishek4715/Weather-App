import { useState, useEffect } from "react";
import { WeatherData, ForecastData, CitySuggestion, Coords, Unit } from "../types/weather";

export function useWeatherData(coords: Coords | null, unit: Unit, API_KEY: string, addToHistory: (item: CitySuggestion) => void) {
    const [data, setData] = useState<WeatherData>({});
    const [forecast, setForecast] = useState<ForecastData | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);



    useEffect(() => {
        const fetchDataFun = async (coords: Coords) => {
            setLoading(true);
            setError(null);

            try {
                const query = `lat=${coords.lat}&lon=${coords.lon}&appid=${API_KEY}&units=${unit}`;
                const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?${query}`;
                const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?${query}`;
                const [weatherRes, forecastRes] = await Promise.all([
                    fetch(weatherUrl, { cache: "no-store" }),
                    fetch(forecastUrl, { cache: "no-store" })
                ])

                if (!weatherRes.ok || !forecastRes.ok) {
                    throw new Error("Failed to fetch weather");
                }

                const weatherJson = await weatherRes.json();
                const forecastJson = await forecastRes.json();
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
                setData({});
                setForecast(null);
                setError(error instanceof Error ? error.message : "City not found");
            }
            finally {
                setLoading(false);
            }
        }

        if (coords) fetchDataFun(coords)
    }, [coords, unit, API_KEY, addToHistory]);
    return { data, forecast, loading, error };
}