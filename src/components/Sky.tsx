import type { Goal, NowTask } from '../types'

interface SkyProps {
  goals: Goal[]
  tasks: NowTask[]
  touched: string[]
}

const dust = [
  [18, 27, 0.7], [53, 81, 0.55], [95, 29, 0.65], [137, 105, 0.55],
  [176, 21, 0.75], [228, 72, 0.55], [276, 34, 0.65], [316, 94, 0.55],
  [355, 50, 0.7], [377, 119, 0.5], [76, 123, 0.55], [248, 126, 0.5],
]

export function Sky({ goals, tasks, touched }: SkyProps) {
  const completed = tasks.filter((task) => task.done).length
  const progress = tasks.length ? completed / tasks.length : 0
  const lit = new Set(touched)
  tasks.forEach((task) => {
    if (task.done && task.goalId) lit.add(task.goalId)
  })

  const moonX = 47 + 148 * progress
  const moonY = 164 - 111 * Math.pow(progress, 0.78)
  const shadowX = -3 - 35 * progress
  const pathEndX = moonX.toFixed(1)
  const pathEndY = moonY.toFixed(1)

  return (
    <div className={`sky ${progress === 1 && tasks.length ? 'sky--complete' : ''}`} aria-label={`${completed} of ${tasks.length} tasks complete`}>
      <svg viewBox="0 0 390 164" preserveAspectRatio="none" role="img">
        <defs>
          <linearGradient id="skyLift" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#05080F" />
            <stop offset="0.58" stopColor="#070B14" />
            <stop offset="1" stopColor="#0B1421" />
          </linearGradient>
          <radialGradient id="moonGlow">
            <stop offset="0" stopColor="#F5D48A" stopOpacity="0.34" />
            <stop offset="0.42" stopColor="#F5D48A" stopOpacity="0.13" />
            <stop offset="1" stopColor="#F5D48A" stopOpacity="0" />
          </radialGradient>
          <mask id="moonPhase">
            <circle cx="0" cy="0" r="18" fill="white" />
            <circle className="moon__shadow" cx={shadowX} cy="-1" r="17.6" fill="black" />
          </mask>
          <clipPath id="skyClip">
            <rect width="390" height="145" />
          </clipPath>
        </defs>

        <rect width="390" height="164" fill="url(#skyLift)" />
        <g clipPath="url(#skyClip)">
          {dust.map(([x, y, radius], index) => (
            <circle key={index} cx={x} cy={y} r={radius} fill="#E8EDF5" opacity="0.13" />
          ))}

          {goals.map((goal) => {
            const isLit = lit.has(goal.id)
            const x = 22 + 345 * goal.x
            const y = 24 + 100 * goal.y
            return (
              <g key={goal.id} className={`star ${isLit ? 'star--lit' : ''}`}>
                <title>{`${goal.name}${isLit ? ' — moved today' : ''}`}</title>
                <circle className="star__halo" cx={x} cy={y} r={isLit ? 5.8 : 3} fill={goal.color} />
                <circle className="star__core" cx={x} cy={y} r={isLit ? 2.7 : 1.65} fill={goal.color} />
              </g>
            )
          })}

          <path
            className="moon__path"
            d={`M47 164 Q112 72 ${pathEndX} ${pathEndY}`}
            fill="none"
            stroke="#F5D48A"
            strokeWidth="0.65"
            strokeDasharray="1 8"
          />
          <g className="moon" transform={`translate(${moonX.toFixed(1)} ${moonY.toFixed(1)})`}>
            <circle className="moon__glow" cx="0" cy="0" r="49" fill="url(#moonGlow)" />
            <circle cx="0" cy="0" r="18" fill="#F5D48A" mask="url(#moonPhase)" />
          </g>
        </g>

        <line x1="18" y1="145" x2="372" y2="145" stroke="#26364D" strokeWidth="0.7" />
        <circle cx="18" cy="145" r="1.4" fill="#46566E" />
        <circle cx="372" cy="145" r="1.4" fill="#46566E" />
      </svg>
      <span className="sky__progress" aria-hidden="true">{tasks.length ? `${completed}/${tasks.length}` : 'CLEAR'}</span>
    </div>
  )
}
