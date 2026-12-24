import { useEffect, useRef } from "react";
import { Trash, Pin, PinOff } from 'lucide-react';
import { CitySuggestion, SidePanelProps } from "@/types/weather";
import { isSamePlace } from "@/utils/places";

interface CityRowProps {
    place: CitySuggestion;
    pinned: boolean;
    onOpen: () => void;
    onTogglePin: () => void;
}

function CityRow({ place, pinned, onOpen, onTogglePin }: CityRowProps) {
    const PinIcon = pinned ? PinOff : Pin;
    return (
        <li className="flex items-center text-slate-200 hover:bg-slate-700/50 transition-colors border-b border-slate-700/50 last:border-b-0">
            <button onClick={onOpen} className="flex-1 min-w-0 px-4 py-3 text-left wrap-anywhere cursor-pointer">
                {[place.name, place.state, place.country].filter(Boolean).join(", ")}
            </button>
            <button onClick={onTogglePin} aria-label={`${pinned ? "Unpin" : "Pin"} ${place.name}`} className="p-3 cursor-pointer">
                <PinIcon />
            </button>
        </li>
    )
}

export function SidePanel({ showPanel, setShowPanel, history, setHistory, pined, setPined, onSelect }: SidePanelProps) {
    const panelRef = useRef<HTMLDivElement>(null);

    // Moves the keyboard focus into the panel, and back to where it was on closing
    useEffect(() => {
        if (!showPanel) return;
        const opener = document.activeElement;
        panelRef.current?.focus({ preventScroll: true });
        return () => {
            if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
        };
    }, [showPanel]);

    const open = (place: CitySuggestion) => {
        onSelect(place);
        setShowPanel(false);
    };

    const pin = (place: CitySuggestion) => {
        setPined((prev) => [place, ...prev]);
        setHistory((prev) => prev.filter((other) => !isSamePlace(other, place)));
    };

    const unpin = (place: CitySuggestion) => {
        setHistory((prev) => [...prev, place]);
        setPined((prev) => prev.filter((other) => !isSamePlace(other, place)));
    };

    return (
        <>
            {/* Side Panel */}
            {showPanel && (
                <div onClick={() => setShowPanel(false)} className="absolute inset-0 bg-black/50 z-20 rounded-3xl" />
            )}

            <div
                ref={panelRef}
                role="dialog"
                aria-label="History"
                tabIndex={-1}
                inert={!showPanel} // while closed it is only off-screen, so keep the keyboard out
                onKeyDown={(event) => {
                    if (event.key === "Escape") setShowPanel(false);
                }}
                className={`absolute top-0 left-0 h-full w-2/3 flex flex-col p-6 outline-none bg-slate-800/95 backdrop-blur-xl border-r border-slate-600/50 shadow-2xl z-30 transform transition-transform duration-300 ease-in-out ${showPanel ? "translate-x-0" : "-translate-x-full"}`}
            >
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold text-white">History</h2>
                    <button onClick={() => setHistory([])} aria-label="Clear history" className="p-1 cursor-pointer">
                        <Trash />
                    </button>
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto">
                    <ul>
                        {pined.map((place) => (
                            <CityRow key={`${place.name} ${place.lat} ${place.lon}`} place={place} pinned onOpen={() => open(place)} onTogglePin={() => unpin(place)} />
                        ))}
                    </ul>
                    <ul>
                        {history.map((place) => (
                            <CityRow key={`${place.name} ${place.lat} ${place.lon}`} place={place} pinned={false} onOpen={() => open(place)} onTogglePin={() => pin(place)} />
                        ))}
                    </ul>
                </div>
            </div>
        </>
    )
}
