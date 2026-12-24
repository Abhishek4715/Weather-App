import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { isSamePlace } from "./places";

// A fresh copy for every test, because the module remembers when Photon failed
let searchCities: typeof import("./places").searchCities;

beforeEach(async () => {
    vi.resetModules();
    ({ searchCities } = await import("./places"));
});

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

test("uses the backup when Photon refuses, then leaves Photon alone", async () => {
    const urls: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
        urls.push(new URL(url).hostname);
        if (url.includes("photon")) throw new TypeError("connection refused");
        return Response.json({
            results: [
                { name: "Delhi Airport", country_code: "IN", latitude: 28.5, longitude: 77.1, feature_code: "AIRP" },
                { name: "Delhi", admin1: "Delhi", country_code: "IN", latitude: 28.65, longitude: 77.23, feature_code: "PPLA" },
            ],
        });
    });
    const expected = [{ name: "Delhi", state: "Delhi", country: "IN", lat: 28.65, lon: 77.23 }];
    expect(await searchCities("Delhi", new AbortController().signal)).toEqual(expected);
    expect(await searchCities("Delhi", new AbortController().signal)).toEqual(expected);
    expect(urls).toEqual(["photon.komoot.io", "geocoding-api.open-meteo.com", "geocoding-api.open-meteo.com"]);
});

test("the backup finding nothing is an empty list", async () => {
    vi.stubGlobal("fetch", async (url: string) =>
        url.includes("photon") ? new Response("", { status: 503 }) : Response.json({}));
    expect(await searchCities("qqzzxxw", new AbortController().signal)).toEqual([]);
});

test("a cancelled search doesn't start the backup", async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn(async () => {
        controller.abort();
        throw new DOMException("cancelled", "AbortError");
    });
    vi.stubGlobal("fetch", fetchMock);
    await expect(searchCities("Delhi", controller.signal)).rejects.toThrow();
    expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("reports a failure when both services are down", async () => {
    vi.stubGlobal("fetch", async () => new Response("", { status: 503 }));
    await expect(searchCities("Delhi", new AbortController().signal)).rejects.toThrow();
});
