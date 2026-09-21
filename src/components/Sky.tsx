import { useId, type CSSProperties } from 'react'
import type { Goal, NowTask } from '../types'

interface SkyProps {
  goals: Goal[]
  tasks?: NowTask[]
  touched?: string[]
  variant?: 'today' | 'later' | 'goals'
  eyebrow: string
  title: string
  subtitle: string
}

// A single deterministic SVG field: no layout nodes or per-frame rendering.
const dust = Array.from({ length: 78 }, (_, index) => ({
  x: (index * 137.508 + 17) % 390,
  y: (index * 61.37 + 9) % 244,
  radius: index % 13 === 0 ? 1.15 : index % 4 === 0 ? 0.8 : 0.5,
  opacity: 0.3 + ((index * 7) % 11) / 20,
}))

export function Sky({ goals, tasks = [], touched = [], variant = 'today', eyebrow, title, subtitle }: SkyProps) {
  const id = useId()
  const completed = tasks.filter((task) => task.done).length
  const progress = tasks.length ? completed / tasks.length : 0
  const isToday = variant === 'today'
  const lit = new Set(touched)
  tasks.forEach((task) => {
    if (task.done && task.goalId) lit.add(task.goalId)
  })
  const paint = (name: string) => `url(#${id}-${name})`

  return (
    <header className={`sky-header sky-header--${variant}`} style={{ '--progress': progress, '--moon-progress': progress } as CSSProperties}>
      <svg className="sky-art" viewBox="0 0 390 280" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <radialGradient id={`${id}-haze`} cx="53%" cy="100%" r="65%">
            <stop offset="0" stopColor="var(--horizon-glow)" stopOpacity="0.75" />
            <stop offset="0.35" stopColor="var(--horizon-glow)" stopOpacity="0.2" />
            <stop offset="1" stopColor="var(--horizon-glow)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-mist`} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="var(--sky-horizon)" stopOpacity="0" />
            <stop offset="1" stopColor="var(--sky-horizon)" stopOpacity="0.48" />
          </linearGradient>
          <radialGradient id={`${id}-reflection`}>
            <stop stopColor="var(--accent)" stopOpacity="0.45" />
            <stop offset="0.35" stopColor="var(--accent)" stopOpacity="0.18" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g className="sky-dust" fill="var(--white)">
          {dust.map((star, index) => (
            <circle key={index} cx={star.x} cy={star.y} r={star.radius} opacity={star.opacity}
              className={index % 10 === 0 ? 'sky-twinkle' : undefined}
              style={index % 10 === 0 ? { animationDelay: `${-index * 0.37}s` } : undefined} />
          ))}
        </g>
        {goals.map((goal) => (
          <g key={goal.id} className={`sky-goal ${lit.has(goal.id) ? 'is-lit' : ''}`} fill={goal.color}>
            <circle className="sky-goal__halo" cx={22 + 345 * goal.x} cy={18 + 160 * goal.y} r="7" />
            <circle className="sky-goal__core" cx={22 + 345 * goal.x} cy={18 + 160 * goal.y} r="1.25" />
          </g>
        ))}
        <ellipse cx="214" cy="253" rx="225" ry="91" fill={paint('haze')} />
        <path d="M0 212Q30 208 53 218T106 226Q139 221 166 233T234 235Q275 214 308 223T390 210V254H0Z" fill={paint('mist')} />
      </svg>

      {isToday && (
        <svg className="sky-moon" viewBox="0 0 56 56" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="0.8">
              <stop stopColor="var(--moon-shade)" />
              <stop offset="0.54" stopColor="var(--accent)" />
              <stop offset="1" stopColor="var(--moon-highlight)" />
            </linearGradient>
            <mask id={`${id}-crescent`} maskUnits="userSpaceOnUse" x="0" y="0" width="56" height="56">
              <circle cx="28" cy="28" r="26" fill="var(--white)" />
              <circle className="sky-moon__shadow" cx="22" cy="28" r="26" fill="var(--black)" />
            </mask>
          </defs>
          <g mask={paint('crescent')}>
            <circle cx="28" cy="28" r="26" fill={paint('gold')} />
            <g fill="var(--moon-shade)" opacity="0.16">
              <ellipse cx="43" cy="15" rx="4" ry="6" /><circle cx="46" cy="33" r="4" />
              <circle cx="36" cy="44" r="3" /><circle cx="40" cy="26" r="2" />
            </g>
          </g>
        </svg>
      )}

      <svg className="sky-landscape" viewBox="0 0 390 90" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 30 12 34 19 29 27 36 35 34 43 40 51 36 61 44 70 42 80 48 91 43 104 49 116 40 124 43 132 35 138 37 149 26 155 29 163 23 170 30 177 31 189 45 199 40 207 43 216 34 224 38 231 35 242 44 250 40 259 32 266 33 278 24 284 26 291 19 297 22 303 13 309 16 315 11 321 17 329 8 335 12 345 6 353 10 363 0 370 4 379 1 390 7V90H0Z" fill="var(--mountain-far)" />
        <path d="m124 43 25-17 6 3 8-6-8 17-7-3-8 7-4-2-9 6Zm154-19 13-5 6 3 6-9 6 3 6-5-8 18-7-3-6 6-9-2Z" fill="var(--sky-horizon)" opacity="0.25" />
        <path d="M0 18 8 26 15 22 25 31 32 29 40 38 49 36 58 48 66 44 75 53 84 51 94 59 103 54 116 63 126 58 139 65 152 61 166 67 181 61 196 67 211 59 224 62 237 55 248 57 260 47 268 51 280 39 289 41 299 31 310 35 318 27 330 31 341 19 350 22 364 11 373 15 383 9 390 12V90H0Z" fill="var(--mountain-middle)" />
        <path d="M0 42 9 44 15 40 22 49 31 47 38 55 47 54 58 61 70 59 78 67 91 64 102 71 116 69 126 74 144 73 158 79 179 76 198 78 218 74 236 71 253 73 266 65 278 66 291 59 307 56 319 50 330 53 342 42 352 44 367 34 379 32 390 24V90H0Z" fill="var(--mountain-near)" />
        {isToday && <>
          <path d="M0 81Q108 80 179 79T390 81V90H0Z" fill="var(--lake)" />
          <ellipse className="sky-reflection" cx="254" cy="83" rx="62" ry="9" fill={paint('reflection')} />
          <path className="sky-reflection-line" d="M237 82h31m-38 3h47m-42 3h34" stroke="var(--accent)" strokeWidth="0.5" />
        </>}
      </svg>

      <div className="sky-heading">
        <div className="eyebrow">{eyebrow}</div>
        <div className="sky-title-line">
          <h1>{title}</h1>
          {isToday && <div className="sky-summary" aria-live="polite">
            <span>{completed} of {tasks.length}</span>
            <small>Keep going.</small>
          </div>}
        </div>
        <p>{subtitle}</p>
      </div>
    </header>
  )
}
