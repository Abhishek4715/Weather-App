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

// Tolerates spelling mistakes, but refuses connections that send it too many requests
async function searchPhoton(query: string, signal: AbortSignal): Promise<CitySuggestion[]> {
    const response = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=5&layer=city`, { signal });
    if (!response.ok) throw new Error("Photon search failed");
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

// The backup: finds a city from its first letters, but not from a misspelling
async function searchOpenMeteo(query: string, signal: AbortSignal): Promise<CitySuggestion[]> {
    const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=10`, { signal });
    if (!response.ok) throw new Error("Open-Meteo search failed");
    const json: {
        // Missing when nothing matches
        results?: { name: string; admin1?: string; country_code?: string; latitude: number; longitude: number; feature_code: string }[];
    } = await response.json();

    return (json.results ?? [])
        .filter((place) => place.feature_code.startsWith("P")) // towns and cities, not airports or hills
        .slice(0, 5)
        .map((place) => ({
            name: place.name,
            state: place.admin1 ?? "",
            country: place.country_code ?? "",
            lat: place.latitude,
            lon: place.longitude,
        }));
}

const PHOTON_TIMEOUT_MS = 2500;
const PHOTON_PAUSE_MS = 60_000;
let photonPausedUntil = 0;

export async function searchCities(query: string, signal: AbortSignal): Promise<CitySuggestion[]> {
    if (Date.now() >= photonPausedUntil) {
        try {
            return await searchPhoton(query, AbortSignal.any([signal, AbortSignal.timeout(PHOTON_TIMEOUT_MS)]));
        } catch (error) {
            if (signal.aborted) throw error;
            // Leave it alone for a minute, so typing stays fast and a block can end
            photonPausedUntil = Date.now() + PHOTON_PAUSE_MS;
        }
    }
    return searchOpenMeteo(query, signal);
}
