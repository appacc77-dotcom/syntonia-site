#!/usr/bin/env node
/**
 * optimize-media: лёгкие копии растровых ассетов для публикации.
 *
 * Для каждой картинки тяжелее 40 КБ, на которую ссылается asset-map.json:
 *   <имя>-d.webp — для компьютера: исходный размер (не шире 2200 px), WebP q84;
 *   <имя>-m.webp — для телефона: до 1080 px, WebP q76.
 * Исходники в assets/ не трогаются. Список копий — data/media-variants.json,
 * по нему publish.mjs меняет ссылки. Копия берётся, только если она легче исходника.
 *
 * Usage: node scripts/optimize-media.mjs [--force]
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ASSETS = resolve(SITE, '../assets')
const FORCE = process.argv.includes('--force')
const MIN_BYTES = 40 * 1024
// фактура кнопок: сами кнопки не шире 440 px
const SMALL = { 'img-dcecf0bcc4.webp': { d: 900, m: 640 } }

const variants = {}
let before = 0
let desktop = 0
let mobile = 0
for (const name of readdirSync(ASSETS).sort()) {
  if (!/^(img|filt)-.*\.(webp|jpg|png)$/.test(name) || /-[dm]\.webp$/.test(name)) continue
  const src = join(ASSETS, name)
  const size = statSync(src).size
  if (size < MIN_BYTES) continue
  const stem = name.replace(/\.[a-z]+$/, '')
  const cap = SMALL[name] || { d: 2200, m: 1080 }
  const entry = {}
  for (const [key, width, quality] of [['d', cap.d, 84], ['m', cap.m, 76]]) {
    const out = join(ASSETS, `${stem}-${key}.webp`)
    if (FORCE || !existsSync(out)) {
      await sharp(src).resize({ width, withoutEnlargement: true }).keepIccProfile()
        .webp({ quality, alphaQuality: 90, smartSubsample: true, effort: 6 }).toFile(out)
    }
    entry[key] = `${stem}-${key}.webp`
  }
  const d = statSync(join(ASSETS, entry.d)).size
  const m = statSync(join(ASSETS, entry.m)).size
  variants[name] = entry
  before += size
  desktop += d
  mobile += m
  if (d >= size) console.warn(`media: ${name} — копия не легче исходника (${size} → ${d})`)
}
writeFileSync(join(SITE, 'data/media-variants.json'), JSON.stringify(variants, null, 1) + '\n')
const mb = (n) => (n / 1048576).toFixed(1)
console.log(`media: ${Object.keys(variants).length} картинок, ${mb(before)} МБ → компьютер ${mb(desktop)} МБ, телефон ${mb(mobile)} МБ`)
