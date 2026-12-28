// Эффекты главной: слой поверх generated/Page.jsx. Блоки, тексты и порядок не меняются.
// Каждый эффект включается своим классом fx-*; убрать эффект — убрать строку из EFFECTS.
import { useEffect, useRef, useState } from 'react'
import { Page } from '../../generated/Page.jsx'
import './home-effects.css'

const EFFECTS = [
  { id: 'light', name: 'Живой свет', note: 'первый экран, свет идёт за курсором', target: '952' },
  { id: 'depth', name: 'Глубина фото', note: 'кадр медленно отъезжает', target: '966' },
  { id: 'ink', name: 'Рукописное пишется', note: 'подпись, цифры, «Рядом…»', target: '966' },
  { id: 'read', name: 'Строки загораются', note: 'по мере чтения', target: '971' },
  { id: 'door', name: 'Шаг в арку', note: 'камера входит в проём', target: '1021' },
  { id: 'paint', name: 'Акварель проступает', note: 'рисунки «Как проходит работа?»', target: '1059' },
  { id: 'leaves', name: 'Тени листьев качаются', note: 'форматы и голоса', target: '1107' },
  { id: 'touch', name: 'Отклик кнопок', note: 'блик и стрелка при наведении', target: '1084' },
  { id: 'header', name: 'Шапка возвращается', note: 'при движении вверх' },
  { id: 'thread', name: 'Золотая нить', note: 'показывает, сколько прочитано' },
]
// панель выбора собирается только для показа: VITE_FX_PANEL=1 npm run build
const PANEL = import.meta.env.VITE_FX_PANEL === '1'
const ALL = Object.fromEntries(EFFECTS.map((e) => [e.id, true]))
const NONE = Object.fromEntries(EFFECTS.map((e) => [e.id, false]))

/** Свет первого экрана плавно догоняет курсор. */
function useHeroLight(root, enabled) {
  useEffect(() => {
    const hero = root.current?.querySelector('[data-node="953"]')
    if (!enabled || !hero || !window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return
    let frame = 0
    const now = { x: 72, y: 45 }
    const goal = { ...now }
    const tick = () => {
      now.x += (goal.x - now.x) * 0.07
      now.y += (goal.y - now.y) * 0.07
      hero.style.setProperty('--lx', `${now.x.toFixed(2)}%`)
      hero.style.setProperty('--ly', `${now.y.toFixed(2)}%`)
      frame = Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) > 0.1 ? requestAnimationFrame(tick) : 0
    }
    const aim = (x, y) => { goal.x = x; goal.y = y; if (!frame) frame = requestAnimationFrame(tick) }
    const onMove = (e) => {
      const r = hero.getBoundingClientRect()
      aim(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100)
    }
    const onLeave = () => aim(72, 45)
    hero.addEventListener('pointermove', onMove)
    hero.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(frame)
      hero.removeEventListener('pointermove', onMove)
      hero.removeEventListener('pointerleave', onLeave)
    }
  }, [root, enabled])
}

function useHeaderHidden(root, enabled) {
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    if (!enabled) { setHidden(false); return }
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      if (Math.abs(y - last) < 8) return
      const menuOpen = root.current?.querySelector('.site-header [aria-expanded="true"]')
      setHidden(!menuOpen && y > last && y > 240)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [root, enabled])
  return hidden
}

function Panel({ on, setOn }) {
  const [open, setOpen] = useState(false)
  const count = EFFECTS.filter((e) => on[e.id]).length
  const show = (e) => {
    setOn((s) => ({ ...s, [e.id]: true }))
    const node = e.target && document.querySelector(`[data-node="${e.target}"]`)
    if (!node) return
    const top = node.getBoundingClientRect().top + window.scrollY
    // встаём чуть выше блока, чтобы эффект был виден при прокрутке
    window.scrollTo({ top: Math.max(0, top - window.innerHeight * 0.75), behavior: 'smooth' })
  }
  return (
    <aside className="fx-panel" aria-label="Выбор эффектов">
      <button type="button" className="fx-panel-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>Эффекты: {count} из {EFFECTS.length}</span><span>{open ? 'Свернуть' : 'Открыть'}</span>
      </button>
      {open && (
        <div className="fx-panel-body">
          {EFFECTS.map((e) => (
            <div key={e.id} className="fx-row">
              <label>
                <input type="checkbox" checked={on[e.id]} onChange={() => setOn((s) => ({ ...s, [e.id]: !s[e.id] }))} />
                <span>{e.name}<small>{e.note}</small></span>
              </label>
              {e.target && <button type="button" aria-label={`Показать: ${e.name}`} onClick={() => show(e)}>к блоку</button>}
            </div>
          ))}
          <div className="fx-panel-all">
            <button type="button" onClick={() => setOn(ALL)}>Включить все</button>
            <button type="button" onClick={() => setOn(NONE)}>Как сейчас на сайте</button>
          </div>
        </div>
      )}
    </aside>
  )
}

export function HomeWithEffects() {
  const root = useRef(null)
  const [on, setOn] = useState(ALL)
  useHeroLight(root, on.light)
  const hidden = useHeaderHidden(root, on.header)
  const classes = EFFECTS.filter((e) => on[e.id]).map((e) => `fx-${e.id}`).join(' ')
  return (
    <div ref={root} className={`fx ${classes} ${hidden ? 'fx-header-hidden' : ''}`}>
      <Page />
      {on.thread && <i className="fx-line" aria-hidden="true" />}
      {PANEL && <Panel on={on} setOn={setOn} />}
    </div>
  )
}
