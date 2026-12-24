import { useState } from "react";
import { CitySuggestion, SearchBarProps } from "@/types/weather";

export function SearchBar( {city, setCity, suggestion, showSuggestion, setShowSuggestion, setCoords}: SearchBarProps ) {
    // Holding the item, not its index, clears the highlight when a new list arrives
    const [highlighted, setHighlighted] = useState<CitySuggestion | null>(null);
    const activeIndex = highlighted ? suggestion.indexOf(highlighted) : -1;
    const isOpen = showSuggestion && suggestion.length > 0;

    const pick = (place: CitySuggestion) => {
        setCoords(place);
        setCity(place.name);
        setHighlighted(null);
        setShowSuggestion(false);
    };

    const moveHighlight = (step: 1 | -1) => {
        const count = suggestion.length;
        const start = activeIndex === -1 && step === -1 ? count : activeIndex;
        setHighlighted(suggestion[(start + step + count) % count] ?? null);
    };

    return (
        <>
            {/* Search Bar */}
            < div className="w-full mb-8 relative" >
                <input
                    type="search"
                    role="combobox"
                    aria-label="Search Places"
                    aria-autocomplete="list"
                    aria-expanded={isOpen}
                    aria-controls="city-suggestions"
                    aria-activedescendant={isOpen && activeIndex >= 0 ? `city-suggestion-${activeIndex}` : undefined}
                    autoComplete="off"
                    placeholder="Search Places"
                    value={city}
                    onChange={
                        (event) => {
                            setCity(event.target.value);
                            setShowSuggestion(true);
                        }
                    }
                    onKeyDown={(event) => {
                        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                            if (suggestion.length === 0) return;
                            event.preventDefault(); // keep the text cursor where it is
                            setShowSuggestion(true);
                            moveHighlight(event.key === "ArrowDown" ? 1 : -1);
                        } else if (event.key === "Enter" && showSuggestion) {
                            const choice = suggestion[activeIndex] ?? suggestion[0];
                            if (choice) pick(choice);
                            else setShowSuggestion(false);
                        } else if (event.key === "Escape" && isOpen) {
                            event.preventDefault(); // close the list without clearing the text
                            setHighlighted(null);
                            setShowSuggestion(false);
                        }
                    }}
                    onBlur={() => {
                        setTimeout(() => setShowSuggestion(false), 150);
                    }}
                    className="w-full px-6 py-3 bg-slate-900/50 border border-slate-500/50 rounded-full outline-none focus:ring-2 focus:ring-blue-400 focus:bg-slate-800 transition-all text-white placeholder-slate-400 shadow-inner"
                />
            </div >

            {/* Search Suggestion */}
            {
                isOpen && (
                    <div className="w-full relative">
                        <ul id="city-suggestions" role="listbox" className="absolute top-1 w-full bg-slate-800/90 backdrop-blur-xl border border-slate-600/50 rounded-xl shadow-xl overflow-hidden z-10">
                            {suggestion.map((suggest, index) => (
                                <li
                                    key={`${suggest.lat} - ${suggest.lon}`}
                                    id={`city-suggestion-${index}`}
                                    role="option"
                                    aria-selected={index === activeIndex}
                                    onClick={() => pick(suggest)}
                                    className="aria-selected:bg-slate-600/70 px-4 py-3 text-slate-200 hover:bg-slate-700/50 cursor-pointer transition-colors first:rounded-t-xl last:rounded-b-xl border-b border-slate-700/50 last:border-b-0"
                                >
                                    {suggest.name}
                                    {suggest.state ? `, ${suggest.state}` : ""}, {suggest.country}
                                </li>
                            ))}
                        </ul>
                    </div>
                )
            }
        </>)
}