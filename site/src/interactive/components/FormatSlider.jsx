import { useEffect, useRef, useState } from 'react'
import { hrefFor } from '../links.jsx'
import { FORMATS } from '../content/formats.js'

// Фото слайдера по выбранному формату — из состояний макета (Figma 719:301/376/450/524),
// кропы и размеры — как в сгенерированных состояниях (background-size/position различаются).
const SLIDE_MEDIA = [
  { url: '/assets/img-ccc7781894.png', position: '-0.05px -143.18px', size: '1264px 705.49px' },
  { url: '/assets/img-b37f4f2e43.png', position: '-0.05px -143.15px', size: '1264px 705.49px' },
  { url: '/assets/img-3c72472e87.png', position: 'center', size: 'cover' },
  { url: '/assets/img-6c523e95b4.png', position: 'center', size: 'cover' },
  { url: '/assets/img-17bdfd9317.png', position: 'center', size: 'cover' },
]

const CARD_ACTIVE = 'format-tab format-tab-active w-[335px] min-h-[296px] flex flex-col gap-4 p-4 items-start rounded-[12px] bg-bg-glass [outline:1px_solid_var(--color-accent,_#5A5A36)] [outline-offset:-1px] relative cursor-pointer'
const CARD_IDLE = 'format-tab format-tab-idle w-[232.25px] self-stretch min-h-[296px] flex flex-col gap-12 py-4 px-2 justify-between items-start relative [overflow:hidden] cursor-pointer'

function Number({ value }) {
  return (
    <div className="w-[32px] min-h-[32px] shrink-0 flex flex-col justify-end items-center rounded-full [outline:1px_solid_var(--color-accent,_#5A5A36)] [outline-offset:-1px] relative">
      <p className="self-stretch w-full max-w-[32px] h-8 text-accent font-['Lora'] text-[13px] font-normal italic leading-[20px] text-center flex flex-col justify-center">{value}</p>
    </div>
  )
}

/** Карточка формата в конкретном состоянии — классы/размеры из макета (format-tab). */
function FormatCard({ item, route, active, index, onSelect }) {
  const onKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(index) }
  }
  if (!active) {
    return (
      <div className={CARD_IDLE} data-format-index={index} onClick={() => onSelect(index)} onKeyDown={onKeyDown} role="presentation">
        <div className="tab-divider absolute left-0 top-[10px] w-px bg-thread" style={{ bottom: '-10px' }} aria-hidden="true" />
        <div className="self-stretch min-h-[32px] w-full max-w-[216.25px] flex flex-row gap-2 items-start relative [overflow:hidden]">
          <Number value={item.number} />
          <p className="flex-1 w-full max-w-[176.25px] text-text-heading font-['Literata'] text-[20px] font-light leading-[25px]">{item.title}</p>
        </div>
        <div className="w-full min-h-[28px] flex flex-row gap-4 items-center rounded-full">
          <div className="min-h-[28px] flex flex-row py-1 px-2 justify-center items-center rounded-full bg-bg-glass [outline:1px_solid_var(--color-accent-muted,_#8A8560)] [outline-offset:-1px] relative">
            <p className="text-text-primary font-['Golos_Text'] text-[13px] font-normal leading-[19.5px] [white-space:nowrap] flex flex-col justify-center">{item.duration}</p>
          </div>
          <p className="text-text-primary font-['Golos_Text'] text-[13px] font-normal leading-[19.5px] [white-space:nowrap]">{item.price}</p>
        </div>
      </div>
    )
  }
  return (
    <div className={CARD_ACTIVE} data-format-index={index} onClick={() => onSelect(index)} onKeyDown={onKeyDown} role="presentation">
      <div className="self-stretch h-[56px] w-full max-w-[303px] flex flex-row gap-2 items-start relative [overflow:hidden]">
        <Number value={item.number} />
        <p className="flex-1 w-full max-w-[263px] text-text-heading font-['Literata'] text-[22px] font-light leading-[27.5px]">{item.title}</p>
      </div>
      <div className="w-full max-w-[303px] h-[95px] [overflow:hidden]"><p className="text-text-primary font-['Golos_Text'] text-[14px] font-normal leading-[18.9px]">{item.description}</p></div>
      <div className="h-[20px] flex flex-row gap-2 justify-center items-center rounded-full relative">
        <p className="text-text-primary font-['Golos_Text'] text-[13px] font-normal leading-[19.5px] [white-space:nowrap] flex flex-col justify-center">{item.durationActive || item.duration}</p>
        <div className="w-[2px] h-[2px] rounded-full bg-text-primary" />
        <p className="text-text-primary font-['Golos_Text'] text-[13px] font-normal leading-[19.5px] [white-space:nowrap]">{item.price}</p>
      </div>
      <a href={hrefFor(route, '/booking.html')} tabIndex={0} className="w-[211px] h-[45px] flex flex-row gap-2 py-2 px-4 justify-center items-center rounded-[4px] [background:url(/assets/img-dcecf0bcc4.png)_center_/_cover] relative no-underline">
        <p className="text-text-on-image font-['Golos_Text'] text-[17px] font-normal leading-[28.9px] [white-space:nowrap] tracking-[0.51px]">Перейти к записи</p>
        <img src={hrefFor(route, '/icons/vec/cta-arrow.svg')} alt="" aria-hidden="true" className="w-[14px] h-[14px] block" />
      </a>
    </div>
  )
}

export function FormatSlider({ route = '/' }) {
  const [selected, setSelected] = useState(0)
  // грузим фото только когда нужно: 1-е — сразу (как было в весе страницы), остальные —
  // по клику/свайпу и «в простое» после загрузки, чтобы не тянуть 5 тяжёлых фото на старте.
  const [ready, setReady] = useState(() => SLIDE_MEDIA.map((_, index) => index === 0))
  const loadedRef = useRef(new Set([0]))
  const preload = (index) => {
    if (loadedRef.current.has(index)) return
    loadedRef.current.add(index)
    const image = new Image()
    image.onload = () => setReady((prev) => (prev[index] ? prev : prev.map((value, i) => (i === index ? true : value))))
    image.src = hrefFor(route, SLIDE_MEDIA[index].url)
  }
  useEffect(() => { preload(selected) }, [selected])
  useEffect(() => {
    const idle = typeof window !== 'undefined' && window.requestIdleCallback
      ? window.requestIdleCallback(() => preload((selected + 1) % SLIDE_MEDIA.length), { timeout: 3000 })
      : setTimeout(() => preload((selected + 1) % SLIDE_MEDIA.length), 2500)
    return () => {
      if (typeof window !== 'undefined' && window.cancelIdleCallback && typeof idle === 'number') window.cancelIdleCallback(idle)
      else clearTimeout(idle)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const dragStart = useRef(null)
  const go = (next) => setSelected((next + FORMATS.length) % FORMATS.length)
  const onKeyDown = (event) => {
    if (event.key === 'ArrowRight') { event.preventDefault(); go(selected + 1) }
    if (event.key === 'ArrowLeft') { event.preventDefault(); go(selected - 1) }
  }
  const onPointerDown = (event) => {
    if (event.target.closest('a,button')) return
    dragStart.current = { x: event.clientX, id: event.pointerId }
  }
  const onPointerUp = (event) => {
    const start = dragStart.current
    dragStart.current = null
    if (!start || start.id !== event.pointerId) return
    const dx = event.clientX - start.x
    if (Math.abs(dx) >= 40) go(selected + (dx < 0 ? 1 : -1))
  }
  const onPointerCancel = () => { dragStart.current = null }
  return (
    <div className="self-stretch w-full flex flex-col gap-2" role="group" aria-label="Форматы работы" onKeyDown={onKeyDown}>
      <div
        className="format-stage self-stretch w-full max-w-[1264px] min-h-[420px] flex flex-row justify-between items-center rounded-m relative [overflow:hidden] [touch-action:pan-y] cursor-grab active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        <div className="absolute [inset:0] rounded-[inherit] [pointer-events:none]" aria-hidden="true">
          {SLIDE_MEDIA.map((media, index) => (
            <div
              key={media.url}
              className="format-photo absolute [inset:0] rounded-[inherit] transition-opacity duration-[700ms] ease-in-out"
              style={{
                backgroundImage: ready[index] ? `url(${hrefFor(route, media.url)})` : 'none',
                backgroundPosition: media.position,
                backgroundSize: media.size,
                backgroundRepeat: 'no-repeat',
                opacity: selected === index && ready[index] ? 1 : 0,
              }}
            />
          ))}
        </div>
        <div className="format-counter absolute left-[608px] top-[359px] w-[47px] min-h-[36px] flex flex-row py-space-xs px-space-s justify-center items-end rounded-full bg-bg-glass-strong">
          <p key={selected} className="fade-up text-accent font-['Lora'] text-[20px] italic leading-[28px]" aria-live="polite" aria-atomic="true">
            {selected + 1}/5<span className="sr-only"> — выбран формат: {FORMATS[selected].title}</span>
          </p>
        </div>
        <button type="button" aria-label="Предыдущий формат" onClick={() => go(selected - 1)} className="absolute top-1/2 -translate-y-1/2 z-10 w-12 h-12 block rounded-full transition-opacity hover:opacity-90 cursor-pointer left-6">
          <img src={hrefFor(route, '/icons/vec/slider-arrow-strong.svg')} alt="" aria-hidden="true" className="absolute block w-[49px] h-[49px] max-w-none left-[-0.215px] top-[-0.15px]" />
        </button>
        <button type="button" aria-label="Следующий формат" onClick={() => go(selected + 1)} className="absolute top-1/2 -translate-y-1/2 z-10 w-12 h-12 block rounded-full transition-opacity hover:opacity-90 cursor-pointer right-6">
          <img src={hrefFor(route, '/icons/vec/slider-arrow-strong.svg')} alt="" aria-hidden="true" className="absolute block w-[49px] h-[49px] max-w-none left-[-0.215px] top-[-0.15px]" style={{ transform: 'scaleX(-1)' }} />
        </button>
        <div className="absolute [inset:0] rounded-[inherit] [pointer-events:none] shadow-[inset_0_0_0_1px_#FFFFFF]" />
      </div>
      {/* Табы: каждое состояние — готовый слой карточек, переключаем кроссфейдом.
          Текст внутри слоя не переразбивается на строки при переходе (нет «набора по буквам»). */}
      <div className="format-tabs self-stretch w-full max-w-[1264px] h-[296px] relative [overflow:hidden]">
        {FORMATS.map((_, stateIndex) => (
          <div
            key={stateIndex}
            className="absolute [inset:0] flex flex-row items-start transition-opacity duration-[500ms] ease-in-out"
            style={{ opacity: selected === stateIndex ? 1 : 0, zIndex: selected === stateIndex ? 10 : 0 }}
            inert={selected !== stateIndex}
          >
            {FORMATS.map((item, index) => (
              <FormatCard key={item.number} item={item} route={route} active={stateIndex === index} index={index} onSelect={setSelected} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
