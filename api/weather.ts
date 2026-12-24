// Runs on the server, so the OpenWeather key never reaches the browser.
// Vercel serves this file at /api/weather; vite.config.ts does the same locally.

const ENDPOINTS = ["weather", "forecast", "air_pollution"];
const UNITS = ["metric", "imperial"];

function reply(status: number, body: unknown, cacheControl = "no-store"): Response {
    return Response.json(body, { status, headers: { "Cache-Control": cacheControl } });
}

function parseCoordinate(value: string | null, limit: number): number | null {
    const number = value?.trim() ? Number(value) : NaN;
    return Math.abs(number) <= limit ? number : null;
}

// A dropped connection hangs instead of failing, so give up quickly and try again
async function fetchWithRetry(url: string, attempts = 3): Promise<Response> {
    try {
        return await fetch(url, { signal: AbortSignal.timeout(2500) });
    } catch (error) {
        if (attempts <= 1) throw error;
        return fetchWithRetry(url, attempts - 1);
    }
}

export async function GET(request: Request): Promise<Response> {
    const key = process.env.WEATHER_API_KEY;
    if (!key) return reply(500, { message: "WEATHER_API_KEY is not set on the server" });

    // Accept only what the app needs, so this can't be used as an open door to OpenWeather
    const params = new URL(request.url).searchParams;
    const type = params.get("type") ?? "";
    const units = params.get("units") ?? "metric";
    const lat = parseCoordinate(params.get("lat"), 90);
    const lon = parseCoordinate(params.get("lon"), 180);
    if (!ENDPOINTS.includes(type) || !UNITS.includes(units) || lat === null || lon === null) {
        return reply(400, { message: "Invalid request" });
    }

    const query = new URLSearchParams({ lat: String(lat), lon: String(lon), units, appid: key });
    try {
        const response = await fetchWithRetry(`https://api.openweathermap.org/data/2.5/${type}?${query}`);
        if (!response.ok) {
            console.error(`OpenWeather ${type} request failed with status ${response.status}`);
            return reply(502, { message: "Weather service error" });
        }
        // Vercel reuses a reply for 5 minutes, which saves on the request limit
        return reply(200, await response.json(), "public, max-age=0, s-maxage=300");
    } catch {
        return reply(502, { message: "Weather service unavailable" });
    }
}
