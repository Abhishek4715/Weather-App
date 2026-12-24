import { useState, useEffect } from "react";
import { CloudOff } from "lucide-react";
import { useGeoLocation } from "../hooks/useGeoLocation";
import { ForecastChart } from "./ForecastChart";
import { WeatherSkeleton } from "./WeatherSkeleton";
import { useWeatherData } from "../hooks/useWeatherData";
import { CitySuggestion } from "../types/weather";
import { useCityHistory } from "../hooks/useCityHistory";
import { SearchBar } from "./SearchBar";
import { SidePanel } from "./SidePanel";
import { WeatherCard } from "./WeatherCard";
import { MyLocation } from "./MyLocation";
import { useAirQuality } from "../hooks/useAirQuality";
import { Highlights } from "./Highlights";
import { DailyForecast } from "./DailyForecast";
import { ChatBot } from "./ChatBot";



export function Body() {
    const [unit, setUnit] = useState<"metric" | "imperial">(() =>
        localStorage.getItem("unit") === "imperial" ? "imperial" : "metric"
    );
    const [showPanel, setShowPanel] = useState<boolean>(false);
    const { coords, getLocation, locating, setCoords, geoError } = useGeoLocation();
    // The text in the search box; weather only changes when a place is picked
    const [city, setCity] = useState<string>(() => coords?.name ?? "");
    const { history, setHistory, pined, setPined, addToHistory } = useCityHistory()
    const { data, forecast, loading, error } = useWeatherData(coords, unit, addToHistory)
    const air = useAirQuality(coords);

    
    function getBackgroundGradient(condition?: string): string {
        switch (condition) {
            case "Clear":
                return "from-blue-700 via-sky-700 to-orange-700"
            case "Clouds":
                return "from-slate-700 via-slate-600 to-slate-500"
            case "Rain":
            case "Drizzle":
                return "from-slate-800 via-slate-700 to-blue-900"
            case "Thunderstorm":
                return "from-slate-900 via-purple-900 to-slate-800"
            case "Snow":
                return "from-slate-700 via-blue-900 to-slate-600"
            case "Mist":
            case "Fog":
            case "Haze":
                return "from-slate-600 via-slate-500 to-slate-500"
            default:
                return "from-slate-900 via-slate-800 to-slate-900" // your current default
        }
    }



    useEffect(() => {
        localStorage.setItem("history", JSON.stringify(history));
    }, [history]);

    useEffect(() => {
        localStorage.setItem("pined", JSON.stringify(pined));
    }, [pined]);

    useEffect(() => {
        localStorage.setItem("unit", unit);
    }, [unit]);

    useEffect(() => {
        if (coords) localStorage.setItem("lastPlace", JSON.stringify(coords));
    }, [coords])


    const selectPlace = (place: CitySuggestion) => {
        setCoords(place);
        setCity(place.name);
    };

    // A copy of the same place makes the weather and air quality load again
    const retry = () => setCoords((current) => current && { ...current });

    return (
        <div className={`min-h-dvh bg-linear-to-b ${getBackgroundGradient(data.weather?.[0]?.main)} flex justify-center items-center p-2 pb-20 sm:p-4 font-sans text-white transition-all duration-700`}>

            {/* Main Weather Card */}
            <div className="relative overflow-hidden w-full max-w-md bg-slate-800/40 backdrop-blur-xl border border-slate-600/50 p-4 sm:p-8 rounded-3xl shadow-2xl flex flex-col items-center gap-2">

                {/* Side Panel */}
                <SidePanel showPanel={showPanel} setShowPanel={setShowPanel} history={history} setHistory={setHistory} pined={pined} setPined={setPined} onSelect={selectPlace} />
                
                {/* My Location */}
                <MyLocation unit={unit} setUnit={setUnit} setShowPanel={setShowPanel} getLocation={() => { setCity(""); getLocation(); }} locating={locating} />
                
                {/* Location error */}
                {geoError && (
                    <p role="alert" className="text-red-200 text-sm mb-2 text-center">{geoError}</p>
                )}

                {/* Search Bar */}
                <SearchBar city={city} setCity={setCity} onSelect={selectPlace} />

                {/* Loading state */}
                {loading && (<WeatherSkeleton />)}

                {/* Error state */}
                {error && (
                    <div role="alert" className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                        <CloudOff size={48} className="text-slate-300" />
                        <p className="text-lg font-medium">{error}</p>
                        <p className="text-slate-200 text-sm">Check your connection and try again.</p>
                        <button onClick={retry} className="mt-2 px-6 py-3 rounded-full bg-blue-700 hover:bg-blue-600 cursor-pointer transition-colors">
                            Retry
                        </button>
                    </div>
                )}

                {/* WeatherCard */}
                <WeatherCard data={data} loading={loading} error={error} unit={unit} />

                {/* Rain, sun times and air quality */}
                {!loading && !error && forecast && (
                    <Highlights rainChance={forecast.list[0]?.pop} sunrise={data.sys?.sunrise} sunset={data.sys?.sunset} timezone={forecast.city.timezone} air={air} />
                )}

                {/* Forecast */}
                {!loading && forecast && <DailyForecast list={forecast.list} timezone={forecast.city.timezone} now={data.dt !== undefined && data.main ? { dt: data.dt, temp: data.main.temp } : undefined} />}
                {!loading && forecast && <ForecastChart list={forecast.list} timezone={forecast.city.timezone} unit={unit} />}
            </div>

            {/* Chatbot */}
            <ChatBot unit={unit} place={[data.name, coords?.country].filter(Boolean).join(", ")} />
        </div>
    )
}