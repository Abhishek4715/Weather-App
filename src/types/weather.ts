import type { Dispatch, SetStateAction } from "react";

export interface WeatherData {
    dt?: number; // when the reading was taken
    name?: string;
    weather?: {
        main: string;
        icon: string;
        description: string;
    }[];
    main?:
    {
        temp: number;
        feels_like: number;
        temp_min: number;
        temp_max: number;
        humidity: number;
        pressure: number;
    };
    wind?: {
        speed: number;
        deg: number;
    }
    sys?: {
        sunrise: number;
        sunset: number;
        country?: string;
    };
    coord?: { lat: number; lon: number };
}

export interface ForecastEntry {
    dt: number;
    dt_txt: string;
    main: {
        temp: number;
        feels_like: number;
        temp_min: number;
        temp_max: number;
        humidity: number;
        pressure: number;
    };
    weather: {
        main: string;
        icon: string;
        description: string;
    }[];
    wind: {
        speed: number;
        deg: number;
    };
    pop: number;
}

export interface ForecastData {
    list: ForecastEntry[];
    city: {
        name: string;
        country: string;
        timezone: number; // seconds from UTC
        sunrise: number;
        sunset: number;
    };
}

export interface CitySuggestion {
    name: string;
    country: string;
    state?: string;
    lat: number;
    lon: number;
}

export interface AirQuality {
    aqi: number;
    pm2_5: number;
    pm10: number;
}

export interface Coords {
    lat: number;
    lon: number;
    // Set when the user picks a place, so the card shows the name they chose
    name?: string;
    state?: string;
    country?: string;
}

export interface SearchBarProps {
    city: string;
    setCity: (city: string) => void;
    suggestion: CitySuggestion[];
    showSuggestion: boolean;
    setShowSuggestion: (show: boolean) => void;
    setCoords: (coords: Coords | null) => void;
}

export interface SidePanelProps {
    showPanel: boolean;
    setShowPanel: Dispatch<SetStateAction<boolean>>;
    history: CitySuggestion[];
    setHistory: Dispatch<SetStateAction<CitySuggestion[]>>;
    pined: CitySuggestion[];
    setPined: Dispatch<SetStateAction<CitySuggestion[]>>;
    setCoords: Dispatch<SetStateAction<Coords | null>>;
    weatherSearchCity: string;
}

export interface WeatherCardProps {
    data: WeatherData;
    loading: boolean;
    error: string | null; 
    unit: "metric" | "imperial";
}

export interface MyLocationProps {
    unit: "metric" | "imperial";
    setUnit: Dispatch<SetStateAction<"metric" | "imperial">>;
    setShowPanel: Dispatch<SetStateAction<boolean>>;
    getLocation: () => void;
}

export type Unit = "metric" | "imperial";
