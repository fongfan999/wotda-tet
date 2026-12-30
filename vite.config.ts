import { defineConfig } from 'vitest/config'
import type { Plugin } from 'vite'
import home from './package.json' with { type: 'json' }

/** The game itself is only asked for when somebody has said where home is. It should be there by then. */
const early: Plugin = {
  name: 'early',
  transformIndexHtml: {
    order: 'post',
    handler(html, { bundle, path }) {
      const main = Object.values(bundle ?? {}).find((c) => c.type === 'chunk' && c.facadeModuleId?.endsWith('/src/main.ts'))
      if (main?.type !== 'chunk') return
      return [main.fileName, ...main.imports].filter((file) => !html.includes(file)).map((file) => ({
        tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: `${path.startsWith('/vi/') ? '../' : './'}${file}` }, injectTo: 'head' as const,
      }))
    },
  },
}

export default defineConfig({
  // Relative paths, so the same build runs from any folder.
  base: './',
  plugins: [early],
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
