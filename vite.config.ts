import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { GET } from './api/weather.ts'

// Runs api/weather.ts during `npm run dev` and `npm run preview`, as Vercel does when deployed
function localApi(): Plugin {
  const handler: Connect.NextHandleFunction = async (req, res) => {
    const response = await GET(new Request(new URL(req.url ?? '/', 'http://localhost')))
    res.statusCode = response.status
    response.headers.forEach((value, name) => res.setHeader(name, value))
    res.end(await response.text())
  }
  return {
    name: 'local-api',
    configureServer: (server) => { server.middlewares.use('/api/weather', handler) },
    configurePreviewServer: (server) => { server.middlewares.use('/api/weather', handler) },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Without the VITE_ prefix, this value stays on the server
  process.env.WEATHER_API_KEY ??= loadEnv(mode, process.cwd(), 'WEATHER_').WEATHER_API_KEY ?? ''

  return {
    plugins: [
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      tailwindcss(),
      localApi(),
    ],
  }
})
