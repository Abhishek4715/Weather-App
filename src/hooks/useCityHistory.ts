import { useState, useCallback, useEffect, useRef } from "react";
import { CitySuggestion } from "@/types/weather";

export function useCityHistory() {
    const [history, setHistory] = useState<Array<CitySuggestion>>(() => {
        const his = localStorage.getItem("history");
        if (his) {
            try {
                const parsed = JSON.parse(his);
                return Array.isArray(parsed) ? parsed : [];
            }
            catch (error) {
                console.error("Error parsing history", error);
                return [];
            }
        }
        return [];
    });

    const [pined, setPined] = useState<Array<CitySuggestion>>(() => {
        const his = localStorage.getItem("pined");
        if (his) {
            try {
                const parsed = JSON.parse(his);
                return Array.isArray(parsed) ? parsed : [];
            }
            catch (error) {
                console.error("Error parsing pined", error);
                return [];
            }
        }
        return [];
    });

    // A ref keeps addToHistory stable, so pinning a city doesn't refetch the weather
    const pinedRef = useRef(pined);
    useEffect(() => {
        pinedRef.current = pined;
    }, [pined]);

    const addToHistory = useCallback((item: CitySuggestion) => {
        const isPined = pinedRef.current.some(
            (p) => p.name === item.name && p.country === item.country
        )
        if (isPined) return;

        setHistory((prev) => {
            const safePrev = Array.isArray(prev) ? prev : []
            const alreadyExists = safePrev.some(
                (h) => h.name === item.name && h.country === item.country
            )
            return alreadyExists ? safePrev : [item, ...safePrev]
        })
    },[]);

    

    return { history, setHistory, pined, setPined, addToHistory }
}