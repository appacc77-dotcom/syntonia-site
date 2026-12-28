// Главная «чистая и динамичная»: одна мысль на экран, текст стоит на месте, движутся только картинки.
// Прежняя главная (generated/Page.jsx) не тронута: вернуть её — одна строка в router.jsx.
import { useEffect, useRef, useState } from 'react'
import { useHref } from '../links.jsx'
import { Accordion } from '../components/Accordion.jsx'
import { FAQ_ITEMS } from '../content/faq.js'
import { FORMATS } from '../content/formats.js'
import { VOICES } from '../content/voices.js'
import { Section14 as Footer } from '../../generated/sections/Section14.jsx'
import { Section15 as Header } from '../../generated/sections/Section15.jsx'
import './home.css'

const FORMAT_PHOTOS = ['img-ccc7781894.png', 'img-b37f4f2e43.png', 'img-3c72472e87.png', 'img-6c523e95b4.png', 'img-17bdfd9317.png']

const STEPS = [
  { photo: 'img-0177d675c6.png', position: '92% 50%', title: 'Сначала становится ясно, что с тобой происходит на самом деле', text: 'Не нужно подбирать слова. Открывается, из какого состояния ты живёшь и почему жизнь снова складывается именно так.' },
  { photo: 'img-6e4d019ee5.png', position: '12% 50%', title: 'Затем мы идём в глубину причины', text: 'Вместе находим, где берут начало чувства, реакции и выборы, которые сегодня управляют твоей жизнью.' },
  { photo: 'img-0655cb58d1.png', position: '76% 50%', title: 'И программа отпускает', text: 'Это не облегчение на время, а выход. Старое растворяется, в сердце просыпается тепло. И дальше ты идёшь со своим светом, легко и свободно.' },
]

const PAINS = [
  'Если жизнь идёт, а всё будто стоит на месте',
  'Если попыток было уже столько, а по-настоящему легче так и не стало',
  'Если ты устаёшь носить в себе напряжение, тяжесть или скрытую боль',
  'Если тебе нужна глубокая и точная внутренняя работа',
]

function Photo({ name, label, className = '', position }) {
  const href = useHref()
  return (
    <div
      className={`home-photo ${className}`}
      style={{ backgroundImage: `url(${href(`/assets/${name}`)})`, backgroundPosition: position }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  )
}

/** Шапка прячется при чтении вниз и возвращается при движении вверх. */
function useHeaderHidden() {
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      if (Math.abs(y - last) < 8) return
      // открытое меню привязано к шапке — пока оно открыто, шапку не трогаем
      const menuOpen = document.querySelector('.home-header [aria-expanded="true"]')
      setHidden(!menuOpen && y > last && y > 240)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return hidden
}

function Process() {
  const [active, setActive] = useState(0)
  const steps = useRef([])
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) setActive(Number(entry.target.dataset.step))
    }, { rootMargin: '-50% 0px -50% 0px' })
    steps.current.forEach((node) => node && observer.observe(node))
    return () => observer.disconnect()
  }, [])
  return (
    <section className="home-process" aria-labelledby="home-process-title">
      <h2 id="home-process-title" className="home-h2 home-process-title">Как проходит работа?</h2>
      <div className="home-process-grid">
        <div className="home-process-stage" aria-hidden="true">
          {STEPS.map((step, i) => (
            <Photo key={step.photo} name={step.photo} position={step.position} className={i === active ? 'is-active' : ''} />
          ))}
        </div>
        <ol className="home-steps">
          {STEPS.map((step, i) => (
            <li key={step.title} data-step={i} ref={(node) => { steps.current[i] = node }}>
              <Photo name={step.photo} position={step.position} className="home-step-photo" />
              <h3 className="home-h3">{step.title}</h3>
              <p className="home-text">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function Formats() {
  const href = useHref()
  const [active, setActive] = useState(0)
  return (
    <section id="formats" className="home-formats" aria-labelledby="home-formats-title">
      <div className="home-formats-stage" aria-hidden="true">
        {FORMAT_PHOTOS.map((name, i) => <Photo key={name} name={name} className={i === active ? 'is-active' : ''} />)}
      </div>
      <div className="home-formats-body">
        <h2 id="home-formats-title" className="home-h2">Форматы работы</h2>
        <ul className="home-format-list">
          {FORMATS.map((item, i) => (
            <li key={item.number} className={i === active ? 'is-active' : ''}>
              <button type="button" aria-expanded={i === active} aria-controls={`home-format-${i}`} onClick={() => setActive(i)}>
                <span className="home-format-name">{item.title}</span>
                <span className="home-format-meta">{item.duration}</span>
                <span className="home-format-meta">{item.price}</span>
              </button>
              <div id={`home-format-${i}`} className="home-format-panel" inert={i !== active}>
                <div>
                  <p className="home-text">{item.description}</p>
                  <a className="home-button" href={href('/booking.html')}>Перейти к записи</a>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <p className="home-note">Переход к записи ни к чему не обязывает: сначала ты можешь задать вопросы, оплата идёт последним шагом.</p>
      </div>
    </section>
  )
}

function Voices() {
  const [index, setIndex] = useState(0)
  const touch = useRef(null)
  const go = (step) => setIndex((i) => (i + step + VOICES.length) % VOICES.length)
  return (
    <section
      id="voices"
      className="home-voices"
      aria-label="Голоса"
      onTouchStart={(e) => { touch.current = e.touches[0].clientX }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (touch.current ?? e.changedTouches[0].clientX)
        if (Math.abs(dx) > 48) go(dx < 0 ? 1 : -1)
        touch.current = null
      }}
    >
      <h2 className="home-h2">Голоса</h2>
      {/* все отзывы лежат в одной ячейке: высота по самому длинному, страница не прыгает */}
      <div className="home-voice-stack" aria-live="polite">
        {VOICES.map((voice, i) => (
          <figure key={`${voice.author}-${i}`} className={i === index ? 'is-active' : ''} aria-hidden={i !== index}>
            <blockquote>{voice.quote}</blockquote>
            <figcaption>{voice.author}</figcaption>
          </figure>
        ))}
      </div>
      <div className="home-voice-nav">
        <button type="button" onClick={() => go(-1)} aria-label="Предыдущий отзыв">←</button>
        <span>{index + 1} / {VOICES.length}</span>
        <button type="button" onClick={() => go(1)} aria-label="Следующий отзыв">→</button>
      </div>
    </section>
  )
}

export function HomePage() {
  const href = useHref()
  const hidden = useHeaderHidden()
  return (
    <main id="main" className="home">
      <div className={`home-header ${hidden ? 'is-hidden' : ''}`}><Header /></div>

      <section className="home-hero">
        <Photo name="img-815aa456cd.jpg" className="home-hero-photo" position="68% 50%" />
        <div className="home-hero-body">
          <h1>Состояние, из которого строится жизнь</h1>
          <p>Когда меняется внутреннее основание, меняются выборы, отношения, энергия и жизнь.</p>
          <a className="home-button home-button-light" href={href('/quiz.html')}>Узнать свой код реальности</a>
        </div>
      </section>

      <section className="home-pain">
        <h2 className="home-h2">Когда нужен не просто разговор, а реальные перемены в жизни</h2>
        <ul>{PAINS.map((line) => <li key={line}>{line}</li>)}</ul>
      </section>

      <section className="home-founder">
        <div className="home-frame"><Photo name="img-962882f8c4.png" position="62% 40%" label="Екатерина Лебедева" /></div>
        <div className="home-founder-body">
          <blockquote>«Я не работаю вокруг проблемы. Я веду к её источнику».</blockquote>
          <p className="home-sign">Ekaterina Lebedeva</p>
          <p className="home-text">Екатерина Лебедева, психолог, основатель Syntonia</p>
          <a className="home-link" href={href('/masters.html')}>Познакомиться ближе</a>
        </div>
      </section>

      <Process />

      <section className="home-door">
        <div className="home-door-frame"><Photo name="img-0d49458ee5.jpg" position="72% 50%" /></div>
        <div className="home-door-body">
          <h2 className="home-h2">Там, где начинается новый выбор</h2>
          <p>Тест поможет увидеть, что сейчас управляет твоим состоянием и жизнью. Бесплатно, 2–3 минуты.</p>
          <a className="home-button home-button-light" href={href('/quiz.html')}>Понять себя</a>
        </div>
      </section>

      <Formats />
      <Voices />

      <section className="home-library">
        <div className="home-frame"><Photo name="img-2ccc5d8c32.png" position="8% 50%" label="Книга и журналы Syntonia" /></div>
        <div>
          <h2 className="home-h2">Где для внутреннего находятся слова</h2>
          <p className="home-text">Книга и выпуски журнала Syntonia собраны в одном пространстве.</p>
          <a className="home-link" href={href('/library.html')}>Открыть библиотеку</a>
        </div>
      </section>

      <section id="faq" className="home-faq">
        <h2 className="home-h2">То, что важно понять перед началом</h2>
        <div className="home-faq-list"><Accordion items={FAQ_ITEMS} /></div>
        <a className="home-link" href={href('/booking.html')}>Задать вопрос</a>
      </section>

      <Footer />
    </main>
  )
}
