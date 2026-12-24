import { useState, useEffect } from "react";
import { WeatherData, ForecastData, CitySuggestion, Coords, Unit } from "../types/weather";

export function useWeatherData(coords: Coords | null, unit: Unit, addToHistory: (item: CitySuggestion) => void) {
    const [data, setData] = useState<WeatherData>({});
    const [forecast, setForecast] = useState<ForecastData | null>(null);
    const [loading, setLoading] = useState<boolean>(coords !== null);
    const [error, setError] = useState<string | null>(null);



    useEffect(() => {
        // Aborted when the place or unit changes, so a late reply can't replace newer weather
        const controller = new AbortController();
        const { signal } = controller;
        const fetchDataFun = async (coords: Coords) => {
            setLoading(true);
            setError(null);

            try {
                const query = `lat=${coords.lat}&lon=${coords.lon}&units=${unit}`;
                const weatherUrl = `/api/weather?type=weather&${query}`;
                const forecastUrl = `/api/weather?type=forecast&${query}`;
                const [weatherRes, forecastRes] = await Promise.all([
                    fetch(weatherUrl, { cache: "no-store", signal }),
                    fetch(forecastUrl, { cache: "no-store", signal })
                ])

                if (!weatherRes.ok || !forecastRes.ok) {
                    throw new Error("Weather request failed");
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
                console.error(error);
                setError("Couldn't load the weather");
            }
            finally {
                // A cancelled request leaves the spinner to the one that replaced it
                if (!signal.aborted) setLoading(false);
            }
        }

        if (coords) fetchDataFun(coords)
        return () => controller.abort();
    }, [coords, unit, addToHistory]);
    return { data, forecast, loading, error };
}