import { useRef, useState } from "react";
import { CitySuggestion } from "../types/weather";
import { searchCities } from "../utils/places";

const DEBOUNCE_MS = 300;
const MIN_LENGTH = 2;

interface SearchState {
    status: "idle" | "searching" | "done" | "failed";
    places: CitySuggestion[];
}

const IDLE: SearchState = { status: "idle", places: [] };

export function useCitySearch(onPick: (place: CitySuggestion) => void) {
    const [state, setState] = useState<SearchState>(IDLE);
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const request = useRef<AbortController | null>(null);
    // Enter was pressed before the results arrived, so open the first one when they do
    const pickFirst = useRef(false);

    // Stops the current search, so a late reply can't replace newer results
    const cancel = () => {
        clearTimeout(timer.current);
        request.current?.abort();
        pickFirst.current = false;
    };

    const search = (text: string) => {
        cancel();
        const query = text.trim();
        if (query.length < MIN_LENGTH) {
            setState(IDLE);
            return;
        }
        // The old list stays visible while searching, so it doesn't flicker on every key
        setState((previous) => ({ status: "searching", places: previous.places }));

        const controller = new AbortController();
        request.current = controller;
        timer.current = setTimeout(async () => {
            try {
                const places = await searchCities(query, controller.signal);
                if (controller.signal.aborted) return;
                const first = places[0];
                if (pickFirst.current && first) onPick(first);
                else setState({ status: "done", places });
            } catch (error) {
                if (controller.signal.aborted) return;
                console.error(error);
                setState({ status: "failed", places: [] });
            }
        }, DEBOUNCE_MS);
    };

    const submit = (text: string) => {
        if (state.status === "done") {
            if (state.places[0]) onPick(state.places[0]);
            return;
        }
        if (state.status === "failed") search(text);
        pickFirst.current = true;
    };

    const reset = () => {
        cancel();
        setState(IDLE);
    };

    const forgetSubmit = () => {
        pickFirst.current = false;
    };

    return { ...state, search, submit, reset, forgetSubmit };
}
