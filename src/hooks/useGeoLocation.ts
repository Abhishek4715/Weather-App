import { useState } from "react";
import { Coords } from "../types/weather";

const DEFAULT_PLACE: Coords = { lat: 51.5074, lon: -0.1278, name: "London", country: "GB" };

function loadLastPlace(): Coords {
    try {
        const saved = JSON.parse(localStorage.getItem("lastPlace") ?? "null");
        return typeof saved?.lat === "number" && typeof saved?.lon === "number" ? saved : DEFAULT_PLACE;
    } catch {
        return DEFAULT_PLACE;
    }
}

export function useGeoLocation() {
    const [coords, setCoords] = useState<Coords | null>(loadLastPlace);
    const [geoError, setGeoError] = useState<string | null>(null);

    const getLocation = () => {
        if (!navigator.geolocation) {
            setGeoError("GeoLocation not found");
            return;
        }

        navigator.geolocation.getCurrentPosition((position) => {
            setGeoError(null);
            setCoords({
                lat: position.coords.latitude,
                lon: position.coords.longitude,
            })
        },
            () => setGeoError("Permission denied or location unavailable")
        )
    }

    return { coords, geoError, getLocation, setCoords }
}