import { History } from "lucide-react";
import { MyLocationProps } from "@/types/weather"

export function MyLocation({ unit, setUnit, setShowPanel, getLocation, locating }: MyLocationProps) {
    return (
        <div className="w-full mb-2 flex justify-center relative">
            <button
                onClick={() => setShowPanel(true)}
                aria-label="Open history"
                className="border border-slate-600/50 rounded-2xl shadow-2xl py-2 px-3 absolute top-0 left-1 hover:scale-103 transition-all"
            >
                <History size={20} />
            </button>

            {/* Stays clickable while locating: a dismissed permission prompt may never answer */}
            <button onClick={getLocation} aria-busy={locating} className="border border-slate-600/50 rounded-2xl shadow-2xl px-4 py-2 hover:scale-101 transition-all">
                <span className={locating ? "animate-pulse" : ""}>{locating ? "Finding you…" : "Use my location"}</span>
            </button>

            <button
                onClick={() => setUnit((e) => e === "metric" ? "imperial" : "metric")}
                aria-label={unit === "metric" ? "°C, switch to Fahrenheit" : "°F, switch to Celsius"}
                className="border border-slate-600/50 rounded-2xl shadow-2xl p-2 absolute top-0 right-1 hover:scale-103 transition-all"
            >
                {unit === "metric" ? "°C" : "°F"}
            </button>
        </div>
    )
}
