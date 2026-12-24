import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { GET } from './api/weather.ts'
import { POST } from './api/chat.ts'

// Runs the functions in api/ during `npm run dev` and `npm run preview`, as Vercel does when deployed
const routes: Record<string, { method: string; run: (request: Request) => Promise<Response> }> = {
  '/api/weather': { method: 'GET', run: GET },
  '/api/chat': { method: 'POST', run: POST },
}

function localApi(): Plugin {
  const addRoutes = (middlewares: Connect.Server) => {
    for (const [path, { method, run }] of Object.entries(routes)) {
      middlewares.use(path, async (req, res) => {
        if (req.method !== method) {
          res.statusCode = 405
          res.end()
          return
        }
        const chunks: Buffer[] = []
        for await (const chunk of req) chunks.push(chunk)
        const url = new URL(req.url ?? '/', 'http://localhost')
        const response = await run(new Request(url, { method, body: method === 'POST' ? Buffer.concat(chunks) : null }))
        res.statusCode = response.status
        response.headers.forEach((value, name) => res.setHeader(name, value))
        res.end(await response.text())
      })
    }
  }
  return {
    name: 'local-api',
    configureServer: (server) => addRoutes(server.middlewares),
    configurePreviewServer: (server) => addRoutes(server.middlewares),
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Without the VITE_ prefix, these values stay on the server
  for (const [name, value] of Object.entries(loadEnv(mode, process.cwd(), ['WEATHER_', 'NVIDIA_']))) {
    process.env[name] ??= value
  }

  return {
    // Makes the "@/" shortcut from tsconfig.app.json work in the dev server too
    resolve: { tsconfigPaths: true },
    plugins: [
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      tailwindcss(),
      localApi(),
    ],
  }
})
