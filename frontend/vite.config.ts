import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { existsSync, readFileSync } from 'node:fs'

// Browsers only allow microphone access on localhost or over HTTPS, so testing
// from a phone on the LAN needs a local certificate (see README). Without one
// the dev server falls back to plain HTTP, which is fine on localhost.
const keyPath = './certs/key.pem'
const certPath = './certs/cert.pem'
const https = existsSync(keyPath) && existsSync(certPath)
  ? { key: readFileSync(keyPath), cert: readFileSync(certPath) }
  : undefined

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    https,
    proxy: {
      // Proxy REST API calls to the backend
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      // Proxy WebSocket connections to the backend
      '/ws': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        ws: true,
      },
    },
  },
})
