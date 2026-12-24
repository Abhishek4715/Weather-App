import { useState, useEffect } from "react";
import { AirQuality, Coords } from "../types/weather";

// Kept separate from the weather fetch, so a failure here doesn't hide the weather
export function useAirQuality(coords: Coords | null, API_KEY: string): AirQuality | null {
    const [result, setResult] = useState<{ coords: Coords; air: AirQuality } | null>(null);

    useEffect(() => {
        if (!coords) return;
        const controller = new AbortController();

        const fetchAir = async () => {
            try {
                const response = await fetch(
                    `https://api.openweathermap.org/data/2.5/air_pollution?lat=${coords.lat}&lon=${coords.lon}&appid=${API_KEY}`,
                    { signal: controller.signal }
                );
                if (!response.ok) throw new Error("Failed to fetch air quality");
                const json: { list: { main: { aqi: number }; components: { pm2_5: number; pm10: number } }[] } =
                    await response.json();
                const current = json.list[0];
                if (current && !controller.signal.aborted) {
                    setResult({
                        coords,
                        air: { aqi: current.main.aqi, pm2_5: current.components.pm2_5, pm10: current.components.pm10 },
                    });
                }
            } catch (error) {
                if (!controller.signal.aborted) console.error(error);
            }
        }
        fetchAir();
        return () => controller.abort();
    }, [coords, API_KEY]);

    // Never show the previous city's reading for the current one
    return result && result.coords === coords ? result.air : null;
}
