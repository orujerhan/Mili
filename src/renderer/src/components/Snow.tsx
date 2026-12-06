import { useMemo } from 'react'
import type { SnowDensity } from '@shared/types'

const COUNTS: Record<SnowDensity, number> = { light: 26, heavy: 50 }

interface Flake {
  id: number
  left: number
  size: number
  duration: number
  delay: number
  opacity: number
  drift: number
}

/** Deterministic pseudo-random so flakes keep their spots across re-renders. */
function makeFlakes(count: number, seed = 7): Flake[] {
  let state = seed
  const next = (): number => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
  return Array.from({ length: count }, (_, id) => ({
    id,
    left: next() * 100,
    size: 2 + next() * 3.6,
    duration: 9 + next() * 11,
    delay: next() * 20,
    opacity: 0.3 + next() * 0.4,
    drift: -16 + next() * 32
  }))
}

interface SnowProps {
  density?: SnowDensity
  /** increment to shake a fresh burst around the mascot */
  burst?: number
}

/**
 * Sits above the panel content on purpose: over the white cards a pale blue
 * flake is the only thing that reads as snow, and the layer never eats clicks.
 */
export function Snow({ density = 'light', burst = 0 }: SnowProps) {
  const flakes = useMemo(() => makeFlakes(COUNTS[density]), [density])

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className="snow-flake"
          style={{
            left: `${flake.left}%`,
            width: flake.size,
            height: flake.size,
            opacity: flake.opacity,
            animationDuration: `${flake.duration}s`,
            animationDelay: `-${flake.delay}s`,
            ['--drift' as string]: `${flake.drift}px`
          }}
        />
      ))}

      {burst > 0 && (
        <div key={burst} className="snow-burst">
          {Array.from({ length: 18 }).map((_, index) => {
            const angle = (index / 18) * Math.PI * 2 + (index % 3) * 0.12
            const distance = 26 + (index % 5) * 12
            return (
              <span
                key={index}
                className="snow-burst-flake"
                style={{
                  ['--bx' as string]: `${Math.cos(angle) * distance}px`,
                  ['--by' as string]: `${Math.sin(angle) * distance - 16}px`,
                  animationDelay: `${(index % 4) * 0.04}s`
                }}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
