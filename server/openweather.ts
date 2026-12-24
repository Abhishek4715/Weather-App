export type OpenWeatherEndpoint = "weather" | "forecast" | "air_pollution";

// A dropped connection hangs instead of failing, so give up quickly and try again.
// Servers also answer 5xx for a moment when several requests arrive together.
export async function fetchWithRetry(url: string, attempts = 3): Promise<Response> {
    try {
        const response = await fetch(url, { signal: AbortSignal.timeout(2500) });
        if (response.status < 500 || attempts <= 1) return response;
    } catch (error) {
        if (attempts <= 1) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
    return fetchWithRetry(url, attempts - 1);
}

export function fetchOpenWeather(type: OpenWeatherEndpoint, lat: number, lon: number, units: string, key: string): Promise<Response> {
    const query = new URLSearchParams({ lat: String(lat), lon: String(lon), units, appid: key });
    return fetchWithRetry(`https://api.openweathermap.org/data/2.5/${type}?${query}`);
}
