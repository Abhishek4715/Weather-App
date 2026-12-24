import type { CitySuggestion } from "../types/weather";

type Place = Pick<CitySuggestion, "name" | "country" | "lat" | "lon">;

// Many cities share a name, so they must also be close together (about 50 km).
// An exact match would fail for "Use my location", which moves a little every time.
export function isSamePlace(a: Place, b: Place): boolean {
    return a.name === b.name
        && a.country === b.country
        && Math.abs(a.lat - b.lat) < 0.5
        && Math.abs(a.lon - b.lon) < 0.5;
}

// Photon tolerates spelling mistakes, unlike OpenWeather's geocoding
export async function searchCities(query: string, signal: AbortSignal): Promise<CitySuggestion[]> {
    const response = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=5&layer=city`, { signal });
    if (!response.ok) throw new Error("Suggestion search failed");
    const json: {
        features: {
            properties: { name: string; state?: string; countrycode: string };
            geometry: { coordinates: [number, number] };
        }[];
    } = await response.json();

    return json.features.map(({ properties, geometry }) => ({
        name: properties.name,
        state: properties.state ?? "",
        country: properties.countrycode,
        lon: geometry.coordinates[0], // Photon gives longitude first
        lat: geometry.coordinates[1],
    }));
}
