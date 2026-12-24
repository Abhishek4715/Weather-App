// Tests api/weather.ts. Kept out of api/, where Vercel would publish it as a function.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { GET } from "../api/weather.js";

const upstream = vi.fn<(url: string) => Promise<Response>>();

beforeEach(() => {
    vi.stubEnv("WEATHER_API_KEY", "test-key");
    vi.stubGlobal("fetch", upstream);
    vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
    upstream.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

const get = (query: string) => GET(new Request(`http://localhost/api/weather?${query}`));

test.each([
    "type=secrets&lat=1&lon=1",
    "type=weather&lat=91&lon=1",
    "type=weather&lat=&lon=1",
    "type=weather&lat=1&lon=1&units=kelvin",
])("rejects %s without calling OpenWeather", async (query) => {
    expect((await get(query)).status).toBe(400);
    expect(upstream).not.toHaveBeenCalled();
});

test("adds the key on the server and returns the weather", async () => {
    upstream.mockResolvedValue(Response.json({ name: "Delhi" }));
    const response = await get("type=weather&lat=28.6&lon=77.2");
    expect(await response.json()).toEqual({ name: "Delhi" });
    expect(upstream.mock.calls[0]?.[0]).toContain("appid=test-key");
});

test("an OpenWeather error never exposes the key", async () => {
    upstream.mockResolvedValue(new Response("bad test-key", { status: 401 }));
    const response = await get("type=weather&lat=1&lon=1");
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain("test-key");
});
