import type { SVGProps } from 'react'
import type { StickerId } from '../lib/advent'
import { cn } from '../lib/utils'

type ArtProps = SVGProps<SVGSVGElement> & { size?: number }

/**
 * Hand-drawn art wins over the built-in SVGs, the same way mascot sprites do:
 *   assets/winter_snowman.png        → the door 18 companion
 *   assets/winter_sticker_<id>.png   → snowflake, mug, tree, mittens, star,
 *                                      gingerbread, sled, scarf
 * Restart the dev server after dropping files in.
 */
const drawnSnowman = import.meta.glob('../../../../assets/winter_snowman.png', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>
const drawnStickers = import.meta.glob('../../../../assets/winter_sticker_*.png', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>

const snowmanUrl: string | undefined = Object.values(drawnSnowman)[0]

/** Collectible doors' artwork — flat strokes, same weight as the icon set. */
export function Sticker({ id, size = 18, ...props }: ArtProps & { id: StickerId }) {
  const drawn = stickerUrls[id]
  if (drawn) {
    return (
      <img
        src={drawn}
        width={size}
        height={size}
        alt=""
        draggable={false}
        className="select-none object-contain"
      />
    )
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {ART[id]}
    </svg>
  )
}

const ART: Record<StickerId, JSX.Element> = {
  snowflake: (
    <g>
      <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" />
      <path d="M12 3l-2.2 2.2M12 3l2.2 2.2M12 21l-2.2-2.2M12 21l2.2-2.2" />
      <path d="M5.6 9.3 8.5 8.7M18.4 9.3l-2.9-.6M5.6 14.7l2.9.6M18.4 14.7l-2.9.6" />
    </g>
  ),
  mug: (
    <g>
      <path d="M4.5 7.5h10V16a3 3 0 0 1-3 3H7.5a3 3 0 0 1-3-3z" />
      <path d="M14.5 9.5h2a2.3 2.3 0 0 1 0 4.6h-2" />
      <path d="M7.8 3.5c0 1.2-1 1.5-1 2.8M11.4 3.5c0 1.2-1 1.5-1 2.8" />
    </g>
  ),
  tree: (
    <g>
      <path d="M12 3 16 8h-2.6l3.6 5H5l3.6-5H6z" />
      <path d="M9.5 13h5l-2.5-2.6z" />
      <path d="M12 13v6M9.5 21h5" />
    </g>
  ),
  mittens: (
    <g>
      <path d="M4.5 10.5a2.6 2.6 0 0 1 5.2 0V16a2 2 0 0 1-2 2h-1.2a2 2 0 0 1-2-2z" />
      <path d="M4.5 13h5.2" />
      <path d="M13 9a2.6 2.6 0 0 1 5.2 0v5.5a2 2 0 0 1-2 2h-1.2a2 2 0 0 1-2-2z" />
      <path d="M13 12.5h5.2" />
    </g>
  ),
  star: (
    <path d="m12 3.4 2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.9-5.4 2.9 1-6L3.3 9.8l6-.9z" />
  ),
  gingerbread: (
    <g>
      <circle cx="12" cy="5.8" r="2.4" />
      <path d="M12 8.2v6M12 10.4 8.3 8.6M12 10.4l3.7-1.8M12 14.2l-2.4 5.2M12 14.2l2.4 5.2" />
      <circle cx="11.3" cy="5.4" r="0.5" fill="currentColor" />
      <circle cx="12.7" cy="5.4" r="0.5" fill="currentColor" />
    </g>
  ),
  sled: (
    <g>
      <path d="M4 14.5h12.5M4 14.5v3.2M4 17.7h13.2a2 2 0 0 0 2-2V11" />
      <path d="M7.5 12h6.5v2.5M7.5 12v2.5" />
    </g>
  ),
  scarf: (
    <g>
      <path d="M3.5 8.5c2.8-1.6 5.7-1.6 8.5 0s5.7 1.6 8.5 0" />
      <path d="M3.5 8.5v3.2c2.8 1.6 5.7 1.6 8.5 0" />
      <path d="M16.5 9v7.5M19.5 9v7.5M16.5 16.5h3" />
    </g>
  )
}

const stickerUrls: Partial<Record<StickerId, string>> = {}
for (const [path, url] of Object.entries(drawnStickers)) {
  const name = (path.split('/').pop() ?? '')
    .replace(/^winter_sticker_/i, '')
    .replace(/\.png$/i, '')
  if (name in ART) stickerUrls[name as StickerId] = url
}

/** Door 18's companion — a small snowman that stands next to Mili. */
export function Snowman({ size = 30, className, ...props }: ArtProps) {
  if (snowmanUrl) {
    return (
      <img
        src={snowmanUrl}
        alt=""
        draggable={false}
        className={cn('select-none object-contain', className)}
        style={{ width: size, height: (size / 32) * 40 }}
      />
    )
  }
  return (
    <svg
      width={size}
      height={(size / 32) * 40}
      viewBox="0 0 32 40"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <ellipse cx="16" cy="37.4" rx="9" ry="2.2" fill="#9dc9dc" opacity="0.45" />
      <circle cx="16" cy="31" r="7" fill="#FDFDFE" stroke="#141826" strokeWidth="1.9" />
      <circle cx="16" cy="21.4" r="5.2" fill="#FDFDFE" stroke="#141826" strokeWidth="1.9" />
      <circle cx="16" cy="13.4" r="4.6" fill="#FDFDFE" stroke="#141826" strokeWidth="1.9" />
      <path d="M8.4 18.5 3.6 16.2M23.6 18.5l4.8-2.3" stroke="#141826" strokeWidth="1.7" strokeLinecap="round" />
      <rect x="10.6" y="4.6" width="10.8" height="2.4" rx="1.2" fill="#14532D" />
      <rect x="12.6" y="1" width="6.8" height="4.2" rx="1" fill="#14532D" />
      <path d="M16 13.9l3.4 1.1-3.4 1.1z" fill="#B45309" />
      <circle cx="14.4" cy="12.4" r="0.8" fill="#141826" />
      <circle cx="17.6" cy="12.4" r="0.8" fill="#141826" />
      <path d="M13.2 18.6h5.6l-.6 2.2h-4.4z" fill="#B91C1C" />
      <circle cx="16" cy="24.2" r="0.7" fill="#141826" />
      <circle cx="16" cy="27.2" r="0.7" fill="#141826" />
    </svg>
  )
}

const BULBS = ['#B91C1C', '#14532D', '#B45309', '#0891B2']

/** Door 24's gift: a quiet row of lights under the header. */
export function Garland() {
  return (
    <div className="flex items-center justify-center gap-2.5 pb-1 pt-0.5" aria-hidden="true">
      {Array.from({ length: 11 }).map((_, index) => (
        <span
          key={index}
          className="garland-dot h-[3px] w-[3px] rounded-full"
          style={{
            backgroundColor: BULBS[index % BULBS.length],
            animationDelay: `${index * 0.18}s`
          }}
        />
      ))}
    </div>
  )
}
