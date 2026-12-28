// Vite: React + Tailwind CSS v4. `base: './'` keeps the built pages usable under any
// hosting prefix (GitHub Pages project URL) and openable from disk (file://).
// Мультистраничная сборка: каждый маршрут из data/routes.json — отдельный HTML-вход.
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { existsSync, readFileSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))
const { routes } = JSON.parse(readFileSync(resolve(root, 'data/routes.json'), 'utf8'))
const pages = [...routes.map((route) => (route.route === '/' ? 'index.html' : route.route.replace(/^\//, ''))), 'fixtures.html']

// Файл книги лежит в корне репозитория (book/) и в сборку не входит — в разработке отдаём его отсюда.
const BOOK = resolve(root, '../book')
const TYPES = { '.md': 'text/markdown; charset=utf-8', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png' }
const serveBook = (server) => {
  server.middlewares.use('/book', (req, res, next) => {
    const file = resolve(BOOK, `.${decodeURIComponent(req.url.split('?')[0])}`)
    if (!file.startsWith(BOOK + sep) || !TYPES[extname(file)] || !existsSync(file)) return next()
    res.setHeader('Content-Type', TYPES[extname(file)])
    res.end(readFileSync(file))
  })
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), { name: 'book-files', configureServer: serveBook, configurePreviewServer: serveBook }],
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
    rollupOptions: {
      input: Object.fromEntries(pages.map((page) => [page.replace(/\.html$/, '').replace(/\//g, '-'), resolve(root, page)])),
    },
  },
})
