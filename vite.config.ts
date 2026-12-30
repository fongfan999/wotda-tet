import { defineConfig } from 'vitest/config'
import home from './package.json' with { type: 'json' }

export default defineConfig({
  // Relative paths, so the same build runs from any folder.
  base: './',
  // Where the game lives. Link previews and the card people share need the whole address.
  define: { 'import.meta.env.VITE_SITE': JSON.stringify(home.homepage) },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
    // The Vietnamese page is the same game with its own link preview.
    rolldownOptions: { input: ['index.html', 'vi/index.html'] },
  },
  // Some tests ride dozens of trips, and a slow computer may take its time over them.
  test: { testTimeout: 240_000 },
})
