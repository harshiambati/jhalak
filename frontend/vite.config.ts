import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        // files saved on the phone so the app works with no signal
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,webp,woff2}'],
      },
      manifest: {
        name: 'Jhalak',
        short_name: 'Jhalak',
        start_url: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#232d94',
        theme_color: '#232d94',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
})