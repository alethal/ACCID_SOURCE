import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Simple React config - each app gets its own port!
export default defineConfig({
  plugins: [react()],
  base: '/',  // Always root - because it IS root on its own port!

  server: {
    port: 5173,
    host: '0.0.0.0',
     allowedHosts: [
      'flap.shawneee-mini.com',
      '',
      'https://flap-flap.ferociousbutterfly.com',
    ],
  },

  build: {
    outDir: 'dist',
    assetsDir: 'assets'
  }
})