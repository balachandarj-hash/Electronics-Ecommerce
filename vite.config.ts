import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Use relative base so GitHub Pages (/Electronics-Ecommerce/) and local dev both resolve assets cleanly
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
})
