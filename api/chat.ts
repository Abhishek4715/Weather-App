// The weather chatbot. Runs on the server, so the NVIDIA key never reaches the browser.
import { getCityWeather } from "../server/cityWeather.js";

const API_URL = "https://integrate.api.nvidia.com/v1/chat/completions";
const DEFAULT_MODEL = "nvidia/nemotron-3.5-super-vl-120b-a12b";

const MAX_HISTORY = 10; // messages sent to the model
const MAX_LENGTH = 500; // characters in one question
const MAX_CITIES = 6;
const MAX_ROUNDS = 4; // model calls for one question
const REQUESTS_PER_MINUTE = 8; // for one visitor

interface ToolCall {
    id: string;
    type: "function";
    function: { name: string; arguments: string };
}

type Message =
    | { role: "system" | "user"; content: string }
    | { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }
    | { role: "tool"; tool_call_id: string; content: string };

const TOOLS = [{
    type: "function",
    function: {
        name: "get_weather",
        description: "Live weather, a 5-day forecast and air quality. Pass every city you need in one call.",
        parameters: {
            type: "object",
            properties: {
                cities: {
                    type: "array",
                    items: { type: "string" },
                    description: `Up to ${MAX_CITIES} correctly spelled English names with a two-letter country code, such as "Delhi,IN". For a state, region or island, use its main city: "Panaji,IN" for Goa`,
                },
            },
            required: ["cities"],
        },
    },
}];

function reply(status: number, body: { reply: string } | { message: string }): Response {
    return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

// Best effort: each server instance keeps its own count
const recentRequests = new Map<string, number[]>();
function isRateLimited(visitor: string): boolean {
    const now = Date.now();
    if (recentRequests.size > 1000) recentRequests.clear();
    const recent = (recentRequests.get(visitor) ?? []).filter((time) => now - time < 60_000);
    if (recent.length >= REQUESTS_PER_MINUTE) return true;
    recentRequests.set(visitor, [...recent, now]);
    return false;
}

function parseHistory(value: unknown): Message[] | null {
    if (!Array.isArray(value) || value.length === 0) return null;
    const messages: Message[] = [];
    for (const item of value.slice(-MAX_HISTORY)) {
        const { role, content } = (item ?? {}) as { role?: unknown; content?: unknown };
        if ((role !== "user" && role !== "assistant") || typeof content !== "string" || !content.trim()) return null;
        if (role === "user" && content.length > MAX_LENGTH) return null;
        messages.push({ role, content: content.slice(0, 4000) });
    }
    while (messages[0]?.role === "assistant") messages.shift();
    return messages.at(-1)?.role === "user" ? messages : null;
}

function systemPrompt(units: string, place: string): string {
    const [degree, speed] = units === "imperial" ? ["°F", "mph"] : ["°C", "m/s"];
    return [
        "You are the assistant inside a weather app. Help with weather, and with travel or plans that depend on it.",
        "Questions about how hot, cold, wet, windy or pleasant a place is are weather questions, however casually they are worded or spelled.",
        "Whenever the user names a place, call get_weather straight away. Work out the city and country code yourself: fix spelling, and use the main city of a state, region or country (Hyderabad for Telangana).",
        "Never ask the user for a country code, a city name format or permission to look something up. If a place is ambiguous, pick the best-known one and say which you used.",
        "Only if a question has nothing to do with weather, travel or plans, say briefly that you can only help with weather.",
        `Today is ${new Date().toISOString().slice(0, 10)}. Temperatures are in ${degree} and wind is in ${speed}.`,
        place ? `The app is showing ${place}, which is what "here" means.` : "",
        "Get every weather number from get_weather, never from memory. Check that the returned state and country are the ones the user meant; if not, look up a better-known city there.",
        "The forecast covers only the next 5 days. If asked about later dates, say so, and call anything you add general climate knowledge.",
        "When comparing places, answer first, then give the numbers that decide it. For a vacation, weigh comfortable temperatures, low rain and good air quality, then name one best pick and why, even when it is close.",
        "Keep it under 120 words, in plain text. For lists, start lines with a hyphen. Don't use Markdown, tables or asterisks.",
    ].filter(Boolean).join("\n");
}

// The free service sometimes stalls, so stop waiting and try once more
async function askModel(messages: Message[], allowTools: boolean, key: string) {
    try {
        return await requestModel(messages, allowTools, key);
    } catch (error) {
        if (error instanceof ModelError && error.status < 500) throw error;
        return requestModel(messages, allowTools, key);
    }
}

async function requestModel(messages: Message[], allowTools: boolean, key: string) {
    const response = await fetch(API_URL, {
        method: "POST",
        signal: AbortSignal.timeout(20_000),
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
            model: process.env.NVIDIA_MODEL || DEFAULT_MODEL,
            messages,
            tools: TOOLS,
            tool_choice: allowTools ? "auto" : "none",
            max_tokens: 4000,
            temperature: 0.3,
            // Answers in about 5 seconds instead of 15 or more
            chat_template_kwargs: { enable_thinking: false },
        }),
    });
    if (!response.ok) throw new ModelError(response.status);
    const data = (await response.json()) as { choices: { message: { content: string | null; tool_calls?: ToolCall[] } }[] };
    return data.choices[0]?.message;
}

class ModelError extends Error {
    readonly status: number;
    constructor(status: number) {
        super(`NVIDIA request failed with status ${status}`);
        this.status = status;
    }
}

async function runTool(call: ToolCall, units: string, weatherKey: string): Promise<string> {
    let cities: string[] = [];
    try {
        const input = JSON.parse(call.function.arguments) as { cities?: unknown };
        if (Array.isArray(input.cities)) {
            cities = input.cities.filter((city): city is string => typeof city === "string" && city.trim() !== "" && city.length <= 80);
        }
    } catch {
        // Falls through to the error below, so the model can correct itself
    }
    if (call.function.name !== "get_weather" || cities.length === 0) {
        return JSON.stringify({ error: 'Call get_weather with {"cities": ["Delhi,IN"]}' });
    }
    const results = await Promise.all(cities.slice(0, MAX_CITIES).map((city) =>
        getCityWeather(city, units, weatherKey).catch(() => ({ city, error: "Weather is unavailable right now" }))
    ));
    return JSON.stringify(results);
}

export async function POST(request: Request): Promise<Response> {
    const key = process.env.NVIDIA_API_KEY;
    const weatherKey = process.env.WEATHER_API_KEY;
    if (!key || !weatherKey) return reply(500, { message: "The chatbot isn't set up on the server" });

    const body = (await request.json().catch(() => null)) as { messages?: unknown; unit?: unknown; place?: unknown } | null;
    const history = parseHistory(body?.messages);
    if (!history) return reply(400, { message: `Send a question of up to ${MAX_LENGTH} characters` });

    const visitor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (isRateLimited(visitor)) return reply(429, { message: "Too many questions. Please wait a minute." });

    const units = body?.unit === "imperial" ? "imperial" : "metric";
    const place = typeof body?.place === "string" ? body.place.slice(0, 80).replace(/\s+/g, " ") : "";
    const messages: Message[] = [{ role: "system", content: systemPrompt(units, place) }, ...history];

    try {
        for (let round = 1; round <= MAX_ROUNDS; round++) {
            // The last round must produce an answer
            const message = await askModel(messages, round < MAX_ROUNDS, key);
            if (!message?.tool_calls?.length) {
                const text = message?.content?.trim();
                if (!text) break;
                return reply(200, { reply: text });
            }
            messages.push({ role: "assistant", content: message.content, tool_calls: message.tool_calls });
            messages.push(...await Promise.all(message.tool_calls.map(async (call): Promise<Message> => ({
                role: "tool",
                tool_call_id: call.id,
                content: await runTool(call, units, weatherKey),
            }))));
        }
        return reply(502, { message: "I couldn't come up with an answer. Please try rephrasing." });
    } catch (error) {
        console.error(error instanceof Error ? error.message : "Chat failed");
        if (error instanceof ModelError && error.status === 429) {
            return reply(429, { message: "The chatbot is busy. Please try again in a minute." });
        }
        return reply(502, { message: "The chatbot is unavailable right now. Please try again." });
    }
}
