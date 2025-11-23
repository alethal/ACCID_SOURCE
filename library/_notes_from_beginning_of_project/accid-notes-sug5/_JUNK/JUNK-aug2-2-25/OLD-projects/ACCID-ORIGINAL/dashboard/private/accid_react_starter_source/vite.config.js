import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Simple React config - each app gets its own port!
export default defineConfig({
  plugins: [react()],
  base: '/',  // Always root - because it IS root on its own port!

  server: {
    port: 5137,
    host: '0.0.0.0',
     allowedHosts: [
      '.',
      '',
      '',
    ],
  },

  build: {
    outDir: 'dist',
    assetsDir: 'assets'
  }
})