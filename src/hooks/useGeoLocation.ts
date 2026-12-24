import { useState, useCallback, useRef, SetStateAction } from "react";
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
    const [coords, setCoordsState] = useState<Coords | null>(loadLastPlace);
    const [geoError, setGeoError] = useState<string | null>(null);
    const [locating, setLocating] = useState(false);

    // Counts place choices, so a location that arrives late can't override a newer pick
    const requestRef = useRef(0);
    const setCoords = useCallback((value: SetStateAction<Coords | null>) => {
        requestRef.current += 1;
        setGeoError(null);
        setLocating(false);
        setCoordsState(value);
    }, []);

    const getLocation = () => {
        if (!navigator.geolocation) {
            setGeoError("GeoLocation not found");
            return;
        }

        const request = ++requestRef.current;
        setGeoError(null);
        setLocating(true);
        navigator.geolocation.getCurrentPosition((position) => {
            if (request !== requestRef.current) return;
            setCoords({
                lat: position.coords.latitude,
                lon: position.coords.longitude,
            })
        },
            (error) => {
                if (request !== requestRef.current) return;
                setLocating(false);
                setGeoError(error.code === error.PERMISSION_DENIED
                    ? "Location is blocked. Allow it in your browser, or search for a city."
                    : "Couldn't find your location. Try again, or search for a city.");
            },
            { timeout: 10000 }
        )
    }

    return { coords, geoError, locating, getLocation, setCoords }
}