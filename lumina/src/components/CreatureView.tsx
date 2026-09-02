import type { Creature, MoodId } from '../types'
import { moodOf } from '../engine/creature'

const MOOD_LABEL: Record<MoodId, string> = {
  ecstatic: '高揚',
  happy: 'ごきげん',
  calm: '平静',
  curious: '好奇',
  lonely: 'さびしい',
  tired: 'ねむい',
  hungry: '空腹',
  upset: '不調',
  asleep: '休眠',
}

function hsl(h: number, s: number, l: number, a = 1): string {
  return `hsla(${h} ${s}% ${l}% / ${a})`
}

function bodyPath(body: Creature['appearance']['body'], wobble: number): string {
  switch (body) {
    case 'droplet':
      return `M 50 12 C 78 18, 88 48, 70 78 C 60 92, 40 92, 30 78 C 12 48, 22 18, 50 12 Z`
    case 'fox':
      return `M 50 22 C 74 24, 84 48, 72 76 C 62 90, 38 90, 28 76 C 16 48, 26 24, 50 22 Z`
    case 'crystal':
      return `M 50 10 L 78 38 L 66 88 L 34 88 L 22 38 Z`
    case 'jelly':
      return `M 22 36 C 24 16, 76 16, 78 36 C 86 58, 78 82, 50 88 C 22 82, 14 58, 22 36 Z`
    case 'star':
      return `M 50 12 L 58 38 L 86 40 L 64 58 L 72 84 L 50 68 L 28 84 L 36 58 L 14 40 L 42 38 Z`
    case 'moth':
      return `M 50 28 C 68 20, 86 34, 78 52 C 90 58, 86 78, 62 80 C 54 90, 46 90, 38 80 C 14 78, 10 58, 22 52 C 14 34, 32 20, 50 28 Z`
    case 'serpent':
      return `M 28 30 C 18 18, 48 10, 62 24 C 86 22, 90 48, 74 60 C 88 74, 70 90, 48 84 C 22 90, 10 64, 28 52 C 14 44, 18 34, 28 30 Z`
    default:
      return `M ${50 - wobble} 22 C 78 22, 86 46, 74 74 C 64 90, 36 90, 26 74 C 14 46, 22 22, ${50 + wobble} 22 Z`
  }
}

export function CreatureView({ creature, size = 280 }: { creature: Creature; size?: number }) {
  const a = creature.appearance
  const mood = moodOf(creature)
  const hue = a.hue
  const core = hsl(hue, a.sat, a.light)
  const glow = hsl(hue, Math.min(90, a.sat + 10), 62, 0.55)
  const ink = hsl((hue + 200) % 360, 30, 12)
  const id = creature.id.replace(/[^a-z0-9-]/gi, '')
  const scale = creature.stage === 'spark' ? 0.86 : creature.stage === 'bloom' ? 0.94 : creature.stage === 'awake' ? 1 : 1.08
  const sleepy = mood === 'asleep' || mood === 'tired'
  const angry = mood === 'upset'
  const bounce = mood === 'ecstatic' || mood === 'happy'

  const ears =
    a.body === 'fox' ? (
      <>
        <path d="M 28 30 L 18 8 L 42 24 Z" fill={core} stroke={glow} />
        <path d="M 72 30 L 82 8 L 58 24 Z" fill={core} stroke={glow} />
      </>
    ) : null

  const rings = Array.from({ length: a.rings }, (_, i) => {
    const r = 34 + i * 10
    return (
      <ellipse
        key={i}
        cx="50"
        cy="52"
        rx={r}
        ry={r * (0.28 + i * 0.04)}
        fill="none"
        stroke={hsl(hue, 70, 70, 0.28 - i * 0.04)}
        strokeWidth={1.2}
        transform={`rotate(${i * 18} 50 52)`}
        className="ring"
      />
    )
  })

  const tendrils = Array.from({ length: a.tendrils }, (_, i) => {
    const x = 30 + (i * 40) / Math.max(1, a.tendrils - 1)
    return (
      <path
        key={i}
        d={`M ${x} 78 Q ${x + (i % 2 === 0 ? 8 : -8)} 96 ${x} 112`}
        fill="none"
        stroke={glow}
        strokeWidth="2.2"
        strokeLinecap="round"
        className="tendril"
        style={{ animationDelay: `${i * 0.12}s` }}
      />
    )
  })

  const spots = Array.from({ length: a.spots }, (_, i) => (
    <circle
      key={i}
      cx={36 + ((i * 17 + a.asymmetry * 20) % 30)}
      cy={40 + ((i * 13) % 28)}
      r={1.2 + (i % 3)}
      fill={hsl((hue + 40) % 360, 80, 78, 0.7)}
    />
  ))

  const eyeOpen = sleepy ? 1.2 : 3.4
  const eyeY = 48

  return (
    <div
      className={`creature-stage mood-${mood} ${bounce ? 'is-bounce' : ''} ${angry ? 'is-flicker' : ''}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 100 120" width={size} height={size} role="img" aria-label={`${creature.name} の姿`}>
        <defs>
          <radialGradient id={`${id}-g`} cx="40%" cy="35%" r="70%">
            <stop offset="0%" stopColor={hsl(hue, a.sat, Math.min(88, a.light + 22))} />
            <stop offset="55%" stopColor={core} />
            <stop offset="100%" stopColor={hsl(hue, a.sat + 10, 18)} />
          </radialGradient>
          <filter id={`${id}-blur`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3.5" />
          </filter>
        </defs>
        <ellipse cx="50" cy="96" rx="22" ry="6" fill={hsl(hue, 40, 10, 0.35)} className="shadow" />
        <g className="aura" filter={`url(#${id}-blur)`}>
          <circle cx="50" cy="52" r="32" fill={glow} />
        </g>
        <g className="rings">{rings}</g>
        <g className="tendrils">{tendrils}</g>
        <g className="body" style={{ transform: `scale(${scale})`, transformOrigin: '50px 55px' }}>
          {ears}
          <path d={bodyPath(a.body, a.asymmetry * 8)} fill={`url(#${id}-g)`} stroke={glow} strokeWidth="1.4" />
          {spots}
          <ellipse cx="42" cy="40" rx="10" ry="6" fill={hsl(0, 0, 100, 0.18)} />
          <g className="eyes">
            <ellipse cx="38" cy={eyeY} rx={sleepy ? 4.5 : 5} ry={eyeOpen} fill={ink} />
            <ellipse cx="58" cy={eyeY} rx={sleepy ? 4.5 : 5} ry={eyeOpen} fill={ink} />
            {!sleepy && (
              <>
                <circle cx="39.5" cy={eyeY - 1} r="1.3" fill="#fff" />
                <circle cx="59.5" cy={eyeY - 1} r="1.3" fill="#fff" />
              </>
            )}
          </g>
          <path
            d={
              mood === 'upset'
                ? 'M 42 62 Q 50 58 58 62'
                : mood === 'asleep'
                  ? 'M 44 62 Q 50 64 56 62'
                  : mood === 'ecstatic'
                    ? 'M 40 60 Q 50 70 60 60'
                    : 'M 42 61 Q 50 66 58 61'
            }
            fill="none"
            stroke={ink}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>
      </svg>
      <div className="creature-caption">
        <span className="mood-chip">{MOOD_LABEL[mood]}</span>
        {creature.sleepTicks > 0 && <span className="zzz">z</span>}
      </div>
    </div>
  )
}
