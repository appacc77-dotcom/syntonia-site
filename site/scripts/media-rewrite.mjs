/**
 * media-rewrite: ссылки на лёгкие копии картинок в опубликованных файлах.
 * Работает по data/media-variants.json (его пишет optimize-media.mjs).
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const variants = JSON.parse(readFileSync(join(SITE, 'data/media-variants.json'), 'utf8'))
const MOBILE = '(max-width: 860px)'
const escCss = (s) => s.replace(/([./])/g, '\\$1')

/** Исходное имя → копия для компьютера: одинаково в HTML, JS и CSS (включая экранированные классы). */
export function toDesktop(text) {
  let out = text
  for (const [from, { d }] of Object.entries(variants)) {
    out = out.split(`assets/${from}`).join(`assets/${d}`)
    out = out.split(escCss(`assets/${from}`)).join(escCss(`assets/${d}`))
    // Tailwind экранирует слэш, vite местами — нет
    out = out.split(`assets/${from.replace('.', '\\.')}`).join(`assets/${d.replace('.', '\\.')}`)
  }
  return out
}

/** Телефон: сразу за каждым правилом с картинкой — то же объявление с уменьшенной копией. */
export function addMobileRules(css) {
  const byDesktop = new Map(Object.values(variants).map(({ d, m }) => [d, m]))
  const root = postcss.parse(css)
  const jobs = []
  root.walkDecls(/^background(-image)?$/, (decl) => {
    const value = decl.value.replace(/assets\/([A-Za-z0-9@._-]+)/g, (all, name) => (byDesktop.has(name) ? `assets/${byDesktop.get(name)}` : all))
    if (value !== decl.value) jobs.push([decl, value])
  })
  for (const [decl, value] of jobs) {
    const media = postcss.atRule({ name: 'media', params: MOBILE })
    media.append(postcss.rule({ selector: decl.parent.selector }).append(decl.clone({ value })))
    decl.parent.after(media)
  }
  // картинки из style="…" (слайдер форматов, баннер основателя)
  const inline = postcss.atRule({ name: 'media', params: MOBILE })
  for (const { d, m } of Object.values(variants)) {
    inline.append(postcss.rule({ selector: `[style*="${d}"]` })
      .append(postcss.decl({ prop: 'background-image', value: `url(../assets/${m})`, important: true })))
  }
  root.append(inline)
  return { css: root.toString().replace(/\n\s*/g, ''), count: jobs.length }
}

// Картинки ниже экрана не грузятся, пока до них не дошла прокрутка. Скрипт встроен в страницу:
// бандл приходит позже, а фон браузер запрашивает сразу. Без JS всё грузится как обычно.
// подвал и фактура кнопок — всегда сразу: без них светлый текст не читается
const TARGET = ':is([class*="/img-"],[class*="/filt-"],[style*="/img-"]):not([class*="8bc9d6245a"],[class*="dcecf0bcc4"])'
const LAZY_HEAD = `<script>if("IntersectionObserver"in window)document.documentElement.classList.add("lz")</script>`
const LAZY_BODY = `<script>(function(){var h=document.documentElement;if(!h.classList.contains("lz"))return;` +
  `var s='${TARGET}:not([data-in])';` +
  `var o=new IntersectionObserver(function(l){l.forEach(function(e){if(e.isIntersecting){e.target.setAttribute("data-in","");o.unobserve(e.target)}})},{rootMargin:"1500px 800px"});` +
  `function scan(){document.querySelectorAll(s).forEach(function(e){var r=e.getBoundingClientRect();` +
  `if(r.width&&r.top<innerHeight&&r.bottom>0)e.setAttribute("data-in","");else o.observe(e)})}scan();` +
  `new MutationObserver(scan).observe(document.getElementById("root"),{childList:true,subtree:true});` +
  `addEventListener("beforeprint",function(){h.classList.remove("lz")})})()</script>`
export const LAZY_CSS = `html.lz ${TARGET}:not([data-in]){background-image:none!important}`

/** Шрифты меню и заголовка грузятся вместе с разметкой: иначе буквы сначала рисуются запасным шрифтом и перескакивают. */
function fontPreload(body, prefix) {
  const h1 = body.match(/<h1[^>]*>/)?.[0] ?? ''
  const fonts = ['golos-text/golos-text-cyrillic-400-normal']
  if (h1.includes('Cormorant')) fonts.push('cormorant-garamond/cormorant-garamond-cyrillic-300-normal')
  else if (h1.includes('Literata')) fonts.push('literata-variable/literata-cyrillic-opsz-normal')
  return fonts.map((f) => `    <link rel="preload" as="font" type="font/woff2" href="${prefix}fonts/${f}.woff2" crossorigin />\n`).join('')
}
/** Пока шрифт в пути, браузер держит место, а не показывает запасной. */
export const holdFonts = (css) => css.replace(/font-display:\s*swap/g, 'font-display:block')

/** Первая крупная картинка страницы — предзагрузка; остальные — по мере прокрутки. */
export function patchHtml(html, prefix) {
  const body = html.slice(html.indexOf('id="root"'))
  let preload = ''
  for (const m of body.matchAll(/assets\/([A-Za-z0-9@._-]+-d\.webp)/g)) {
    if (/^img-(dcecf0bcc4|8bc9d6245a)-/.test(m[1])) continue // кнопки и подвал
    const mobile = m[1].replace(/-d\.webp$/, '-m.webp')
    preload = `    <link rel="preload" as="image" href="${prefix}assets/${mobile}" media="${MOBILE}" fetchpriority="high" />\n` +
      `    <link rel="preload" as="image" href="${prefix}assets/${m[1]}" media="(min-width: 860.02px)" fetchpriority="high" />\n`
    break
  }
  return html
    .replace('</head>', `${fontPreload(body, prefix)}${preload}    ${LAZY_HEAD}\n  </head>`)
    .replace('</body>', `  ${LAZY_BODY}\n  </body>`)
}
