import { defineConfig } from 'vite'
import Vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [Vue()],
  base: './',
  server: {
    port: 2222,
    strictPort: true,
    ws: {
      host: 'localhost',
      clientPort: 2222,
    },
  },
  build: {
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 10240,
  },
})
