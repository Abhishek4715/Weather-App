# Weather App

**[Open the live app](https://weather-app-omega-gray-27.vercel.app/)**

A weather app built with React, TypeScript, and Tailwind CSS. Search any city, use your current location, view a 5-day forecast, and keep track of recently searched or pinned cities — all persisted locally so it remembers where you left off. An AI assistant answers weather questions and compares cities, and the layout works on phones as well as desktops.

| Weather | History | AI assistant |
| --- | --- | --- |
| ![Current weather for a city on a phone](docs/weather.png) | ![Search history with pin buttons](docs/history.png) | ![The assistant answering a question about rain](docs/assistant.png) |

## Features

- 🔍 **City search** with live suggestions, spelling-mistake tolerance and arrow-key support
- 📍 **Geolocation support** — one click to get weather for your current location
- 🌡️ **Current conditions** — temperature, feels-like, min/max, humidity, pressure, wind speed
- 📅 **5-day forecast** — daily highs, lows and rain chance
- 📈 **Temperature chart** — every 3 hours, scroll or drag sideways
- 🌅 **Rain chance, sunrise, sunset and air quality**
- 🕘 **Search history** — recently searched cities, saved automatically
- 📌 **Pinned cities** — save favorites for quick access
- 🌗 **Dynamic background** — gradient shifts based on current weather condition
- 💬 **AI weather assistant** — ask questions or compare cities, answered from live data
- 📱 **Phone friendly** — large touch targets, full-screen chat, and a keyboard that gets out of the way
- ♿ **Accessible** — keyboard navigation, labelled buttons and readable contrast
- 🔁 **Unit toggle** — switch between °C and °F
- 💾 **Persisted state** — last city, history, and pins are saved to local storage
- ⚡ Loading and error states, with a Retry button

## Tech Stack

- **React 19** + **TypeScript**
- **Vite** — build tool and dev server
- **Tailwind CSS v4** — styling
- **Recharts** — forecast chart
- **lucide-react** — icons
- **Vitest** + **ESLint** — tests and linting
- **OpenWeatherMap API** — weather data, forecast, and air quality
- **NVIDIA API** — the model behind the weather assistant
- **Photon** — city search that tolerates spelling mistakes, with **Open-Meteo** as a backup

## Getting Started

### Prerequisites

- Node.js (v22.13+)
- An [OpenWeatherMap API key](https://home.openweathermap.org/users/sign_up) (free tier)
- An [NVIDIA API key](https://build.nvidia.com), only for the AI assistant

### Setup

1. Clone the repo
   ```bash
   git clone https://github.com/Abhishek4715/Weather-App.git
   cd Weather-App
   ```

2. Install dependencies
   ```bash
   npm install
   ```

3. Add your API keys

   Create a `.env` file in the project root:
   ```
   WEATHER_API_KEY=your_openweathermap_api_key
   NVIDIA_API_KEY=your_nvidia_api_key
   ```

   Everything except the assistant works without the NVIDIA key. To try another NVIDIA model that supports tool calling, set `NVIDIA_MODEL`.

   Don't add a `VITE_` prefix: Vite would then allow the keys into the browser code.

4. Run the dev server
   ```bash
   npm run dev
   ```

   Open [http://localhost:5173](http://localhost:5173) in your browser.

### Open it on your phone

Connect the phone to the same Wi-Fi, then run:

```bash
npm run dev -- --host
```

Open the "Network" address it prints. "Use my location" won't work there, because browsers only allow it on `https` sites and `localhost`.

### Run the checks

```bash
npm test
npm run lint
```

### Build for production

```bash
npm run build
npm run preview
```

### Deploy to Vercel

The browser never sees the API keys. It calls `/api/weather` and `/api/chat`, and the server functions in `api/` add the keys.

1. Import the repo in Vercel
2. Add `WEATHER_API_KEY` and `NVIDIA_API_KEY` under **Settings → Environment Variables**
3. Deploy

A static-only host such as GitHub Pages won't work, because it can't run the functions.

## Project Structure

```
api/
  weather.ts          # Weather, forecast and air quality from OpenWeatherMap
  chat.ts             # Weather assistant: calls the model and its weather tool
server/               # Code shared by the server functions (with tests)
docs/                 # README screenshots
src/
  components/
    Body.tsx          # Main app component
    SearchBar.tsx     # City search with suggestions
    SidePanel.tsx     # Search history and pinned cities
    WeatherCard.tsx   # Current weather
    Highlights.tsx    # Rain, sunrise, sunset and air quality
    DailyForecast.tsx # Day-by-day cards
    ForecastChart.tsx # 3-hourly temperature chart
    ChatBot.tsx       # Weather assistant window
  hooks/              # Weather, air quality, city search, location and history
  types/              # Shared TypeScript types
  utils/              # City time, daily summary, place and device helpers (with tests)
  App.tsx
  main.tsx
```

## How the Assistant Works

1. The browser sends the question to `/api/chat`, with the city on screen and the chosen unit.
2. The model asks for the weather in the cities it needs, up to 6 at a time.
3. The server fetches live data from OpenWeatherMap, and the model answers from it.

Forecasts reach 5 days ahead, questions can be up to 500 characters, and each visitor can ask about 8 per minute.

## API Reference

`api/weather.ts` calls these OpenWeatherMap endpoints:

- Current weather: `/data/2.5/weather`
- 5-day / 3-hour forecast: `/data/2.5/forecast`
- Air quality: `/data/2.5/air_pollution`

City search suggestions come from [Photon](https://photon.komoot.io). If it's unavailable, the app uses [Open-Meteo](https://open-meteo.com/en/docs/geocoding-api) instead, which finds cities but doesn't correct spelling. Neither needs a key.

OpenWeatherMap's free tier limits: 60 calls/minute, 1,000,000 calls/month — more than enough for personal use.

## Roadmap / Ideas

- [ ] Refresh the weather automatically
- [ ] Shareable city links
- [ ] Rain chance on the chart

## License

[MIT](LICENSE)
