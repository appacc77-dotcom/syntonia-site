/**
 * Разбор файла книги (book/*.md) в главы и блоки. Правила разметки — в book/README.md.
 * Без React и DOM: этот же модуль использует проверка scripts/check-book.mjs.
 */
const TRANSLIT = Object.fromEntries('а:a б:b в:v г:g д:d е:e ё:e ж:zh з:z и:i й:y к:k л:l м:m н:n о:o п:p р:r с:s т:t у:u ф:f х:h ц:ts ч:ch ш:sh щ:sch ъ: ы:y ь: э:e ю:yu я:ya'.split(' ').map((p) => p.split(':')))

export function slugify(text) {
  return [...text.toLowerCase()].map((c) => TRANSLIT[c] ?? c).join('').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'glava'
}

/** Строка → узлы: текст, {b}, {i}, {ref}, {href, label}. */
export function parseInline(text) {
  const out = []
  const re = /\*\*(.+?)\*\*|\*([^*\s](?:[^*]*[^*\s])?)\*|\[\^([^\]\s]+)\]|\[([^\]]+)\]\(((?:https?:|mailto:)[^)\s]+)\)/g
  let last = 0
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push(text.slice(last, m.index))
    if (m[1]) out.push({ b: parseInline(m[1]) })
    else if (m[2]) out.push({ i: parseInline(m[2]) })
    else if (m[3]) out.push({ ref: m[3] })
    else out.push({ href: m[5], label: m[4] })
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

const HEADING = /^(#{1,6})\s+(.+?)\s*#*$/
const HR = /^(\*\s*){3,}$|^(-\s*){3,}$/
const IMAGE = /^!\[([^\]]*)\]\(([^)\s]+)\)$/
const ITEM = /^(?:([-*•])|(\d+)[.)])\s+(.*)$/
const special = (line) => HEADING.test(line) || HR.test(line) || IMAGE.test(line) || ITEM.test(line) || line.startsWith('>')

function parseQuote(lines) {
  const body = lines.map((line) => line.replace(/^>\s?/, '').trim())
  const note = /^\[!\w+\]$/.test(body[0])
  if (note) body.shift()
  const paragraphs = [[]]
  for (const line of body) line ? paragraphs.at(-1).push(line) : paragraphs.push([])
  return { type: note ? 'note' : 'quote', paragraphs: paragraphs.filter((p) => p.length) }
}

export function parseBook(source) {
  const lines = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n').map((line) => line.trim())
  const chapters = []
  const slugs = new Map()
  let parent = null
  let blocks = null
  const open = (level, title) => {
    const code = level === 1 && title.match(/^(Код\s+\d+)\.\s*(.+)$/i)
    const base = slugify(title)
    const count = (slugs.get(base) || 0) + 1
    slugs.set(base, count)
    const chapter = { level, title, heading: code ? code[2] : title, kicker: code ? code[1] : '', slug: count > 1 ? `${base}-${count}` : base, blocks: [] }
    if (level === 1) parent = chapter
    else if (parent) chapter.kicker = parent.kicker || parent.title
    chapters.push(chapter)
    blocks = chapter.blocks
  }

  for (let n = 0; n < lines.length; n += 1) {
    const line = lines[n]
    if (!line) continue
    const heading = line.match(HEADING)
    if (heading && heading[1].length <= 2) { open(heading[1].length, heading[2]); continue }
    if (!blocks) open(1, 'Начало')
    if (heading) { blocks.push({ type: 'heading', text: heading[2] }); continue }
    if (HR.test(line)) { blocks.push({ type: 'divider' }); continue }
    const image = line.match(IMAGE)
    if (image) { blocks.push({ type: 'image', alt: image[1], src: image[2] }); continue }
    if (line.startsWith('>')) {
      const quote = [line]
      while (lines[n + 1]?.startsWith('>')) quote.push(lines[(n += 1)])
      blocks.push(parseQuote(quote))
      continue
    }
    const item = line.match(ITEM)
    if (item) {
      const ordered = Boolean(item[2])
      const prev = blocks.at(-1)
      if (prev?.type === 'list' && prev.ordered === ordered) prev.items.push(item[3])
      else blocks.push({ type: 'list', ordered, start: ordered ? Number(item[2]) : undefined, items: [item[3]] })
      continue
    }
    const text = [line]
    while (lines[n + 1] && !special(lines[n + 1])) text.push(lines[(n += 1)])
    blocks.push({ type: 'paragraph', text: text.join(' ') })
  }

  // декоративный разделитель на краю главы не нужен: там уже заголовок или навигация
  for (const { blocks: list } of chapters) {
    while (list[0]?.type === 'divider') list.shift()
    while (list.at(-1)?.type === 'divider') list.pop()
  }

  // источники: нумерованный список в главе «…литература» или «Источники»
  const sources = {}
  for (const chapter of chapters) {
    if (!/литератур|источник/i.test(chapter.title)) continue
    for (const block of chapter.blocks) if (block.type === 'list' && block.ordered) block.items.forEach((text, k) => { sources[block.start + k] = text })
  }

  // объём текста до каждой главы — для линии прогресса по книге
  let total = 0
  for (const chapter of chapters) {
    chapter.before = total
    chapter.size = 200 + chapter.blocks.reduce((sum, block) => sum + (block.text || block.items?.join('') || block.paragraphs?.flat().join('') || '').length, 0)
    total += chapter.size
  }
  return { chapters, sources, total }
}
