# Weather App

A weather app built with React, TypeScript, and Tailwind CSS. Search any city, use your current location, view a 5-day forecast, and keep track of recently searched or pinned cities — all persisted locally so it remembers where you left off.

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
- 🌡️ **Unit toggle** — switch between °C and °F
- 💾 **Persisted state** — last city, history, and pins are saved to local storage
- ⚡ Loading and error states, with a Retry button

## Tech Stack

- **React 19** + **TypeScript**
- **Vite** — build tool and dev server
- **Tailwind CSS v4** — styling
- **Recharts** — forecast chart
- **lucide-react** — icons
- **OpenWeatherMap API** — weather data, forecast, and air quality
- **NVIDIA API** — the model behind the weather assistant
- **Photon** — city search that tolerates spelling mistakes

## Getting Started

### Prerequisites

- Node.js (v22.12+)
- An [OpenWeatherMap API key](https://home.openweathermap.org/users/sign_up) (free tier)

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

3. Add your API key

   Create a `.env` file in the project root:
   ```
   WEATHER_API_KEY=your_openweathermap_api_key
   NVIDIA_API_KEY=your_nvidia_api_key
   ```

   The NVIDIA key is only for the assistant; create one at [build.nvidia.com](https://build.nvidia.com). To try another NVIDIA model that supports tool calling, set `NVIDIA_MODEL`.

   Don't add a `VITE_` prefix: Vite would then allow the keys into the browser code.

4. Run the dev server
   ```bash
   npm run dev
   ```

   Open [http://localhost:5173](http://localhost:5173) in your browser.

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

The browser never sees the API key. It calls `/api/weather`, and the server function in `api/weather.ts` adds the key.

1. Import the repo in Vercel
2. Add `WEATHER_API_KEY` and `NVIDIA_API_KEY` under **Settings → Environment Variables**
3. Deploy

A static-only host such as GitHub Pages won't work, because it can't run the function.

## Project Structure

```
api/
  weather.ts          # Server function that keeps the API key private
  chat.ts             # Weather assistant: calls the model and its weather tool
server/               # Code shared by the server functions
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
  utils/              # City time, daily summary and place helpers (with tests)
  App.tsx
  main.tsx
```

## API Reference

`api/weather.ts` calls these OpenWeatherMap endpoints:

- Current weather: `/data/2.5/weather`
- 5-day / 3-hour forecast: `/data/2.5/forecast`
- Air quality: `/data/2.5/air_pollution`

City search suggestions come from [Photon](https://photon.komoot.io), which needs no key.

Free tier limits: 60 calls/minute, 1,000,000 calls/month — more than enough for personal use.

## Roadmap / Ideas

- [ ] Refresh the weather automatically
- [ ] Shareable city links
- [ ] Rain chance on the chart

## License

MIT
