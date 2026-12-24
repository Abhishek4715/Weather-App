import { History } from "lucide-react";
import { MyLocationProps } from "@/types/weather"

export function MyLocation({ unit, setUnit, setShowPanel, getLocation, locating }: MyLocationProps) {
    return (
        <div className="w-full mb-2 flex justify-between items-center gap-2">
            <button
                onClick={() => setShowPanel(true)}
                aria-label="Open history"
                className="border border-slate-600/50 rounded-2xl shadow-2xl size-11 shrink-0 flex justify-center items-center hover:scale-103 active:bg-slate-700/60 cursor-pointer transition-all"
            >
                <History size={20} />
            </button>

            {/* Stays clickable while locating: a dismissed permission prompt may never answer */}
            <button onClick={getLocation} aria-busy={locating} className="border border-slate-600/50 rounded-2xl shadow-2xl min-h-11 px-4 py-2 hover:scale-101 active:bg-slate-700/60 cursor-pointer transition-all">
                <span className={locating ? "animate-pulse" : ""}>{locating ? "Finding you…" : "Use my location"}</span>
            </button>

            <button
                onClick={() => setUnit((e) => e === "metric" ? "imperial" : "metric")}
                aria-label={unit === "metric" ? "°C, switch to Fahrenheit" : "°F, switch to Celsius"}
                className="border border-slate-600/50 rounded-2xl shadow-2xl size-11 shrink-0 hover:scale-103 active:bg-slate-700/60 cursor-pointer transition-all"
            >
                {unit === "metric" ? "°C" : "°F"}
            </button>
        </div>
    )
}
