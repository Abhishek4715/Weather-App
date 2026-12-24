import { useRef, useState } from "react";
import { CitySuggestion, SearchBarProps } from "@/types/weather";
import { useCitySearch } from "@/hooks/useCitySearch";
import { isTouchScreen } from "@/utils/device";

export function SearchBar({ city, setCity, onSelect }: SearchBarProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [open, setOpen] = useState(false);
    // Holding the item, not its index, clears the highlight when a new list arrives
    const [highlighted, setHighlighted] = useState<CitySuggestion | null>(null);

    const close = () => {
        setOpen(false);
        setHighlighted(null);
    };

    const { status, places, search, submit, reset, forgetSubmit } = useCitySearch((place) => pick(place));

    function pick(place: CitySuggestion) {
        reset();
        close();
        onSelect(place);
        if (isTouchScreen()) inputRef.current?.blur(); // hide the keyboard to show the weather
    }

    const activeIndex = highlighted ? places.indexOf(highlighted) : -1;
    const showList = open && places.length > 0;
    const message = {
        idle: "",
        searching: "Searching…",
        done: `No city found for "${city.trim()}". Check the spelling.`,
        failed: "City search isn't working right now. Press Enter to try again.",
    }[status];

    const moveHighlight = (step: 1 | -1) => {
        const count = places.length;
        const start = activeIndex === -1 && step === -1 ? count : activeIndex;
        setHighlighted(places[(start + step + count) % count] ?? null);
    };

    return (
        <div className="w-full mb-4 sm:mb-8 relative">
            <input
                ref={inputRef}
                type="search"
                enterKeyHint="search"
                spellCheck={false}
                role="combobox"
                aria-label="Search Places"
                aria-autocomplete="list"
                aria-expanded={showList}
                aria-controls="city-suggestions"
                aria-activedescendant={showList && activeIndex >= 0 ? `city-suggestion-${activeIndex}` : undefined}
                autoComplete="off"
                placeholder="Search Places"
                value={city}
                onChange={(event) => {
                    setCity(event.target.value);
                    setHighlighted(null);
                    setOpen(true);
                    search(event.target.value);
                }}
                onKeyDown={(event) => {
                    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                        if (places.length === 0) return;
                        event.preventDefault(); // keep the text cursor where it is
                        setOpen(true);
                        moveHighlight(event.key === "ArrowDown" ? 1 : -1);
                    } else if (event.key === "Enter" && open) {
                        const choice = places[activeIndex];
                        if (choice) pick(choice);
                        else submit(city);
                    } else if (event.key === "Escape" && open) {
                        event.preventDefault(); // close the list without clearing the text
                        forgetSubmit();
                        close();
                    }
                }}
                onBlur={() => {
                    forgetSubmit();
                    close();
                }}
                className="w-full px-6 py-3 bg-slate-900/50 border border-slate-500/50 rounded-full outline-none focus:ring-2 focus:ring-blue-400 focus:bg-slate-800 transition-all text-white placeholder-slate-300 shadow-inner"
            />

            {/* Search Suggestion */}
            {showList && (
                <ul
                    id="city-suggestions"
                    role="listbox"
                    // Keeps the focus in the input, so a slow click doesn't close the list first
                    onMouseDown={(event) => event.preventDefault()}
                    className="absolute top-full mt-1 w-full bg-slate-800/95 backdrop-blur-xl border border-slate-600/50 rounded-xl shadow-xl overflow-hidden z-10"
                >
                    {places.map((place, index) => (
                        <li
                            key={`${place.lat} - ${place.lon}`}
                            id={`city-suggestion-${index}`}
                            role="option"
                            aria-selected={index === activeIndex}
                            onClick={() => pick(place)}
                            className="aria-selected:bg-slate-600/70 px-4 py-3 text-slate-200 hover:bg-slate-700/50 cursor-pointer transition-colors border-b border-slate-700/50 last:border-b-0"
                        >
                            {place.name}
                            {place.state ? `, ${place.state}` : ""}, {place.country}
                        </li>
                    ))}
                </ul>
            )}

            {open && !showList && message && (
                <p role="status" className="absolute top-full mt-1 w-full px-4 py-3 bg-slate-800/95 text-slate-200 border border-slate-600/50 rounded-xl shadow-xl z-10">
                    {message}
                </p>
            )}
        </div>
    )
}
