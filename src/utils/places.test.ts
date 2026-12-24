import { afterEach, expect, test, vi } from "vitest";
import { isSamePlace, searchCities } from "./places";

afterEach(() => vi.unstubAllGlobals());

const illinois = { name: "Springfield", country: "US", lat: 39.8, lon: -89.64 };

test("same-named cities far apart are different places", () => {
    expect(isSamePlace(illinois, { ...illinois, lat: 37.2, lon: -93.29 })).toBe(false);
});

test("a slightly different position is still the same place", () => {
    expect(isSamePlace(illinois, { ...illinois, lat: 39.81, lon: -89.6 })).toBe(true);
});

test("search results keep latitude and longitude the right way round", async () => {
    vi.stubGlobal("fetch", async () => Response.json({
        features: [{ properties: { name: "Delhi", countrycode: "IN" }, geometry: { coordinates: [77.2, 28.6] } }],
    }));
    expect(await searchCities("Dehli", new AbortController().signal))
        .toEqual([{ name: "Delhi", state: "", country: "IN", lat: 28.6, lon: 77.2 }]);
});

test("a failed search is reported, not treated as no results", async () => {
    vi.stubGlobal("fetch", async () => new Response("", { status: 503 }));
    await expect(searchCities("Delhi", new AbortController().signal)).rejects.toThrow();
});
