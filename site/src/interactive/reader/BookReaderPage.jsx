import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Section01 as Header } from '../../generated/pages/library-book-chapter/Section01.jsx'
import { Section05 as Footer } from '../../generated/pages/library-book-chapter/Section05.jsx'
import { useHref } from '../links.jsx'
import { parseBook, parseInline } from './markdown.js'
import './reader.css'

// Книга лежит отдельным файлом в корне репозитория и читается при открытии страницы:
// правка файла меняет текст на сайте без пересборки.
const BOOK_DIR = '../book/'
const BOOK_FILE = 'kody-postroeniya-realnosti.md'
const STORE = 'syntonia-book'
const SIZES = [0.85, 0.925, 1, 1.125, 1.25, 1.4]
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

const readStore = () => {
  try { return JSON.parse(localStorage.getItem(STORE)) || {} } catch { return {} }
}
const writeStore = (patch) => {
  try { localStorage.setItem(STORE, JSON.stringify({ ...readStore(), ...patch })) } catch { /* приватный режим */ }
}
const hashSlug = () => {
  try { return decodeURIComponent(window.location.hash.slice(1)) } catch { return '' }
}

function Arrow({ className = '' }) {
  return (
    <svg className={`reader-arrow ${className}`} viewBox="0 0 14 14" width="14" height="14" aria-hidden="true">
      <path d="M1 7h11M8 2.8 12.2 7 8 11.2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Reference({ id, source }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const card = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const away = (event) => { if (!ref.current?.contains(event.target) && !card.current?.contains(event.target)) setOpen(false) }
    const esc = (event) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      ref.current?.querySelector('button')?.focus()
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open])
  if (!source) return <sup>{id}</sup>
  return (
    <span className="reader-ref" ref={ref}>
      <button type="button" aria-expanded={open} aria-label={`Источник ${id}`} onClick={() => setOpen(!open)}>{id}</button>
      {/* карточка в body: анимация страницы (transform) сбивает position: fixed */}
      {open && createPortal(<div className="reader-ref-card" role="status" ref={card}>{source}</div>, document.body)}
    </span>
  )
}

function Inline({ text, sources }) {
  const render = (nodes) => nodes.map((node, i) => {
    if (typeof node === 'string') return node
    if (node.b) return <strong key={i}>{render(node.b)}</strong>
    if (node.i) return <em key={i}>{render(node.i)}</em>
    if (node.ref) return <Reference key={i} id={node.ref} source={sources[node.ref]} />
    return <a key={i} href={node.href} target="_blank" rel="noreferrer">{node.label}</a>
  })
  return render(parseInline(text))
}

function Block({ block, index, sources }) {
  const at = { 'data-block': index }
  const inline = (text) => <Inline text={text} sources={sources} />
  switch (block.type) {
    case 'heading': return <h2 {...at}>{inline(block.text)}</h2>
    case 'divider': return <hr {...at} />
    case 'image': {
      const src = /^https?:/.test(block.src) ? block.src : BOOK_DIR + block.src
      return <img {...at} className={index === 0 ? 'reader-cover' : undefined} src={src} alt={block.alt} loading={index === 0 ? 'eager' : 'lazy'} />
    }
    case 'list': {
      const Tag = block.ordered ? 'ol' : 'ul'
      return <Tag {...at} start={block.start}>{block.items.map((item, i) => <li key={i}>{inline(item)}</li>)}</Tag>
    }
    case 'quote':
      return <blockquote {...at}>{block.paragraphs.map((lines, i) => <p key={i}>{lines.map((line, k) => <span key={k}>{inline(line)}</span>)}</p>)}</blockquote>
    case 'note':
      return <aside {...at} className="reader-note">{block.paragraphs.map((lines, i) => <p key={i}>{inline(lines.join(' '))}</p>)}</aside>
    default: return <p {...at}>{inline(block.text)}</p>
  }
}

function Contents({ chapters, current }) {
  const [open, setOpen] = useState(false)
  const root = useRef(null)
  const list = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const active = list.current?.querySelector('[aria-current]')
    active?.focus({ preventScroll: true })
    if (active) list.current.scrollTop = active.offsetTop - list.current.clientHeight / 2
    const away = (event) => { if (!root.current?.contains(event.target)) setOpen(false) }
    const key = (event) => {
      if (event.key === 'Escape') {
        setOpen(false)
        root.current?.querySelector('button')?.focus()
        return
      }
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
      if (!step) return
      const links = [...list.current.querySelectorAll('a')]
      event.preventDefault()
      links[(links.indexOf(document.activeElement) + step + links.length) % links.length]?.focus()
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('focusin', away)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('focusin', away)
      document.removeEventListener('keydown', key)
    }
  }, [open])
  return (
    <nav className="reader-contents" ref={root} aria-label="Оглавление книги">
      <button type="button" aria-expanded={open} aria-controls="reader-contents" disabled={!chapters.length} onClick={() => setOpen(!open)}>
        <span>{current?.title || 'Оглавление'}</span>
        <Arrow className="is-down" />
      </button>
      {open && (
        <div className="reader-contents-list" id="reader-contents" ref={list}>
          {chapters.map((chapter) => (
            <a key={chapter.slug} href={`#${chapter.slug}`} data-level={chapter.level} aria-current={chapter === current ? 'page' : undefined} onClick={() => setOpen(false)}>
              {chapter.title}
            </a>
          ))}
        </div>
      )}
    </nav>
  )
}

function Step({ chapter, next }) {
  if (!chapter) return <span />
  return (
    <a className={next ? 'is-next' : undefined} href={`#${chapter.slug}`} rel={next ? 'next' : 'prev'}>
      <small>{next ? 'далее' : 'назад'}</small>
      <span>{!next && <Arrow className="is-back" />}{chapter.title}{next && <Arrow />}</span>
    </a>
  )
}

export function BookReaderPage() {
  const href = useHref()
  const [book, setBook] = useState(null)
  const [failed, setFailed] = useState(false)
  const [index, setIndex] = useState(0)
  const [size, setSize] = useState(2)
  const [progress, setProgress] = useState(0)
  const bar = useRef(null)
  const article = useRef(null)
  const target = useRef(null) // куда встать после отрисовки главы: {block, shift} или null = начало
  const place = useRef(null)
  const chapters = book?.chapters || []
  const chapter = chapters[index]

  const load = useCallback(() => {
    setFailed(false)
    fetch(BOOK_DIR + BOOK_FILE, { cache: 'no-cache' })
      .then((response) => (response.ok ? response.text() : Promise.reject(new Error(response.status))))
      .then((text) => {
        const parsed = parseBook(text)
        if (!parsed.chapters.length) throw new Error('empty')
        const saved = readStore()
        const wanted = hashSlug()
        const find = (slug) => parsed.chapters.findIndex((c) => c.slug === slug)
        let start = find(wanted)
        if (start < 0) {
          start = find(saved.slug)
          // заголовок переименовали — открываем главу с тем же номером
          if (start < 0) start = Math.min(saved.index || 0, parsed.chapters.length - 1)
        }
        if (parsed.chapters[start].slug === saved.slug) target.current = { block: saved.block, shift: saved.shift }
        setIndex(start)
        setBook(parsed)
      })
      .catch(() => setFailed(true))
  }, [])

  useEffect(() => {
    const saved = readStore().size
    if (SIZES[saved]) setSize(saved)
    const before = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    load()
    return () => { window.history.scrollRestoration = before }
  }, [load])

  useEffect(() => {
    if (!book) return undefined
    const onHash = () => {
      const found = book.chapters.findIndex((c) => c.slug === hashSlug())
      if (found >= 0) setIndex(found)
      else if (!window.location.hash) setIndex(0)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [book])

  const edge = () => (bar.current?.getBoundingClientRect().height || 0) + 16
  const toBlock = ({ block, shift }) => {
    const node = article.current?.querySelector(`[data-block="${block}"]`)
    if (node) window.scrollTo({ top: node.getBoundingClientRect().top + window.scrollY - edge() + (shift || 0) * node.offsetHeight, behavior: 'instant' })
  }

  // смена главы: встаём в начало или на сохранённое место
  const shown = useRef(null)
  useIsoLayoutEffect(() => {
    if (!chapter) return undefined
    const first = shown.current === null
    shown.current = chapter.slug
    document.title = `${chapter.title} — Коды построения реальности`
    const goal = target.current
    target.current = null
    if (goal && goal.block != null) {
      toBlock(goal)
      // картинки выше места чтения догружаются и сдвигают текст
      const images = [...article.current.querySelectorAll('img')].filter((img) => !img.complete && Number(img.dataset.block) < goal.block)
      let moved = false
      const stop = () => { moved = true }
      const again = () => { if (!moved) toBlock(goal) }
      for (const img of images) { img.loading = 'eager'; img.addEventListener('load', again) }
      window.addEventListener('wheel', stop, { once: true, passive: true })
      window.addEventListener('touchmove', stop, { once: true, passive: true })
      window.addEventListener('keydown', stop, { once: true })
      return () => {
        images.forEach((img) => img.removeEventListener('load', again))
        window.removeEventListener('wheel', stop)
        window.removeEventListener('touchmove', stop)
        window.removeEventListener('keydown', stop)
      }
    }
    if (!first) {
      const top = article.current.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top: Math.max(0, top - edge() - 40), behavior: 'instant' })
      article.current.querySelector('h1')?.focus({ preventScroll: true })
    }
    return undefined
  }, [chapter])

  // линия прогресса и память о месте чтения
  useEffect(() => {
    if (!chapter) return undefined
    let frame = 0
    const update = () => {
      frame = 0
      const box = article.current?.getBoundingClientRect()
      if (!box) return
      const line = edge()
      const span = box.height - (window.innerHeight - line)
      const ratio = span > 0 ? Math.min(1, Math.max(0, (line - box.top) / span)) : 1
      setProgress((chapter.before + ratio * chapter.size) / book.total)
      let current = null
      for (const node of article.current.querySelectorAll('[data-block]')) {
        const r = node.getBoundingClientRect()
        if (r.bottom > line) {
          if (r.top <= line) current = { block: Number(node.dataset.block), shift: (line - r.top) / r.height }
          else if (node.dataset.block !== '0') current = { block: Number(node.dataset.block), shift: 0 }
          break
        }
      }
      place.current = current
      writeStore({ slug: chapter.slug, index, block: current?.block ?? null, shift: current?.shift ?? 0 })
    }
    const queue = () => { frame ||= requestAnimationFrame(update) }
    queue()
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
    }
  }, [book, chapter, index])

  // стрелки ← → листают главы
  useEffect(() => {
    if (!chapter) return undefined
    const onKey = (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return
      if (event.target.closest?.('input, textarea, select, [role="menu"], .reader-contents')) return
      const to = { ArrowLeft: chapters[index - 1], ArrowRight: chapters[index + 1] }[event.key]
      if (to) window.location.hash = to.slug
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [chapter, chapters, index])

  const keep = useRef(null)
  const resize = (step) => {
    const value = Math.min(SIZES.length - 1, Math.max(0, size + step))
    keep.current = place.current
    setSize(value)
    writeStore({ size: value })
  }
  useIsoLayoutEffect(() => {
    if (keep.current) toBlock(keep.current)
    keep.current = null
  }, [size])

  const content = useMemo(() => chapter?.blocks.map((block, i) => (
    <Block key={`${chapter.slug}-${i}`} block={block} index={i} sources={book.sources} />
  )), [book, chapter])

  return (
    <main id="main" className="reader">
      <div className="reader-header"><Header /></div>
      <div className="reader-bar" ref={bar}>
        <div className="reader-tools">
          <a className="reader-back" href={href('/library.html')}><Arrow className="is-back" /><span>Вернуться к книге</span></a>
          <Contents chapters={chapters} current={chapter} />
          <div className="reader-size" role="group" aria-label="Размер текста">
            <button type="button" aria-label="Уменьшить текст" disabled={size === 0} onClick={() => resize(-1)}>A−</button>
            <button type="button" aria-label="Увеличить текст" disabled={size === SIZES.length - 1} onClick={() => resize(1)}>A+</button>
          </div>
        </div>
        <div className="reader-progress" role="progressbar" aria-label="Прочитано" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
          <div style={{ transform: `scaleX(${progress})` }} />
        </div>
      </div>
      <article className="reader-page" ref={article} style={{ '--reader-scale': SIZES[size] }} aria-busy={!book && !failed}>
        {chapter ? (
          <>
            {chapter.kicker && <p className="reader-kicker">{chapter.kicker}</p>}
            <h1 tabIndex={-1}>{chapter.heading}</h1>
            {content}
          </>
        ) : (
          <>
            <h1>Коды построения реальности</h1>
            {failed ? (
              <div className="reader-failed" role="alert">
                <p>Не получилось загрузить книгу. Проверьте соединение и попробуйте ещё раз.</p>
                <button type="button" onClick={load}>Загрузить снова</button>
              </div>
            ) : <p className="reader-loading" role="status">Открываем книгу…</p>}
            <noscript><p>Чтобы читать книгу на сайте, включите JavaScript в браузере.</p></noscript>
          </>
        )}
      </article>
      {chapter && (
        <nav className="reader-steps" aria-label="Соседние главы">
          <Step chapter={chapters[index - 1]} />
          <Step chapter={chapters[index + 1]} next />
        </nav>
      )}
      <Footer />
    </main>
  )
}

// Прежние страницы-эскизы: адреса сохранены и ведут в нужную главу читалки.
const OLD_PAGES = {
  '/library/book-chapter.html': 'kod-1-bol',
  '/library/book-chapter-intro.html': 'vvedenie',
  '/library/book-chapter-technique.html': 'tehnika-dlya-samostoyatelnoy-raboty-s-kodom-boli',
  '/library/book-chapter-story.html': 'istoriya-anny',
}

function redirectPage(route) {
  return function BookRedirectPage() {
    const href = useHref()
    const to = `${href('/library/book.html')}#${OLD_PAGES[route]}`
    useEffect(() => { window.location.replace(to) }, [to])
    return (
      <main id="main" className="reader">
        <div className="reader-header"><Header /></div>
        <article className="reader-page is-redirect">
          <h1>Коды построения реальности</h1>
          <p><a href={to}>Открыть эту главу в читалке</a></p>
        </article>
        <Footer />
      </main>
    )
  }
}
export const BOOK_REDIRECTS = Object.fromEntries(Object.keys(OLD_PAGES).map((route) => [route, redirectPage(route)]))
