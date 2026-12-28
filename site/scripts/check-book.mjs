#!/usr/bin/env node
/** Проверка файла книги: главы читаются, картинки и источники на месте. Exit: 0 PASS, 1 FAIL. */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseBook } from '../src/interactive/reader/markdown.js'

const DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../../book')
const text = readFileSync(join(DIR, 'kody-postroeniya-realnosti.md'), 'utf8')
const { chapters, sources } = parseBook(text)
const problems = []
if (chapters.length < 2) problems.push('не найдены главы')
let images = 0
for (const { title, blocks } of chapters) {
  if (!blocks.length) problems.push(`пустая глава «${title}»`)
  for (const block of blocks) {
    if (block.type !== 'image') continue
    images += 1
    if (!/^https?:/.test(block.src) && !existsSync(join(DIR, block.src))) problems.push(`«${title}»: нет картинки ${block.src}`)
    if (!block.alt) problems.push(`«${title}»: у картинки ${block.src} нет описания`)
  }
}
const refs = [...text.matchAll(/\[\^([^\]]+)\]/g)].map((m) => m[1])
for (const ref of refs) if (!sources[ref]) problems.push(`сноска ${ref}: нет такого номера в списке литературы`)
if (problems.length) {
  console.error(`book: FAIL\n${problems.map((p) => `  - ${p}`).join('\n')}`)
  process.exit(1)
}
console.log(`book: PASS — ${chapters.length} глав и разделов, ${images} картинок, ${refs.length} сносок`)
