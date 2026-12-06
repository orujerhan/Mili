import { useMemo } from 'react'
import type { SnowDensity } from '@shared/types'
import { winterStickerUrl } from './WinterArt'

const COUNTS: Record<SnowDensity, number> = { light: 30, heavy: 58 }
/** Drawn flakes mixed into the plain dots, so heavy snow feels busier. */
const GLYPH_SHARE: Record<SnowDensity, number> = { light: 0.45, heavy: 0.62 }
const flakeUrl = winterStickerUrl('snowflake')

interface Flake {
  id: number
  left: number
  size: number
  duration: number
  delay: number
  opacity: number
  drift: number
  glyph: boolean
}

/** Deterministic pseudo-random so flakes keep their spots across re-renders. */
function makeFlakes(count: number, density: SnowDensity, seed = 7): Flake[] {
  let state = seed
  const next = (): number => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
  return Array.from({ length: count }, (_, id) => {
    const big = density === 'heavy'
    const left = next() * 100
    const roll = next()
    const size = next()
    const duration = next()
    const delay = next()
    const opacity = next()
    const drift = next()
    const glyph = Boolean(flakeUrl) && roll < GLYPH_SHARE[density]
    return {
      id,
      left,
      glyph,
      size: glyph
        ? (big ? 9 : 7) + size * (big ? 8 : 6)
        : (big ? 2.4 : 2) + size * 3.6,
      duration: 9 + duration * (big ? 9 : 11),
      delay: delay * 20,
      opacity: (glyph ? 0.34 : 0.3) + opacity * (glyph ? 0.36 : 0.4),
      drift: -16 + drift * 32
    }
  })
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
  const flakes = useMemo(() => makeFlakes(COUNTS[density], density), [density])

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
            ['--drift' as string]: `${flake.drift}px`,
            ...(flake.glyph && flakeUrl
              ? {
                  backgroundColor: 'transparent',
                  backgroundImage: `url(${flakeUrl})`,
                  backgroundSize: 'contain',
                  backgroundRepeat: 'no-repeat',
                  boxShadow: 'none'
                }
              : {})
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
