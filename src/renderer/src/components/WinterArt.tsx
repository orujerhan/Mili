import type { SVGProps } from 'react'
import type { GiftId, StickerId } from '../lib/advent'
import { cn } from '../lib/utils'

type ArtProps = SVGProps<SVGSVGElement> & { size?: number }

/**
 * Hand-drawn art wins over the built-in SVGs, the same way mascot sprites do:
 *   assets/winter_snowman.png        → the door 18 companion
 *   assets/winter_sticker_<id>.png   → snowflake, candy, tree, stocking, star,
 *                                      holly, bauble, bell
 *   assets/winter_gift_<id>.png      → door 6, 12, 18 and 24 presents
 *   assets/winter_card.png           → the card that closes the calendar
 *   assets/winter_bunnies.png        → January's thank-you sheet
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

const drawnGifts = import.meta.glob('../../../../assets/winter_gift_*.png', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>
const drawnCard = import.meta.glob('../../../../assets/winter_card.png', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>
const drawnBunnies = import.meta.glob('../../../../assets/winter_bunnies.png', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>

const snowmanUrl: string | undefined = Object.values(drawnSnowman)[0]
/** The painted card that closes the calendar on December 25. */
export const winterCardUrl: string | undefined = Object.values(drawnCard)[0]
/** The 4×4 sheet of Mili bunnies for January's thank-you card. */
export const winterBunniesUrl: string | undefined = Object.values(drawnBunnies)[0]

/** Collectible doors' artwork — flat strokes, same weight as the icon set. */
export function Sticker({
  id,
  size = 18,
  muted,
  ...props
}: ArtProps & { id: StickerId; muted?: boolean }) {
  const drawn = stickerUrls[id]
  if (drawn) {
    return (
      <img
        src={drawn}
        width={size}
        height={size}
        alt=""
        draggable={false}
        className={cn('select-none object-contain', muted && 'opacity-20')}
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
  candy: (
    <g>
      <path d="M16.4 5.6a4.4 4.4 0 0 0-8.8 0v9a3.6 3.6 0 0 0 7.2 0v-1.4" />
      <path d="M13.2 6.1l2.4 1.3M11.6 10.1l3 1.6M8.1 16.6l2.4 1.3" />
    </g>
  ),
  tree: (
    <g>
      <path d="M12 3 16 8h-2.6l3.6 5H5l3.6-5H6z" />
      <path d="M9.5 13h5l-2.5-2.6z" />
      <path d="M12 13v6M9.5 21h5" />
    </g>
  ),
  stocking: (
    <g>
      <path d="M8.4 3.6h7.2v7.2c0 3.3 1.7 5 3.4 6.4 1.5 1.2.9 3.2-.9 3.9-3.2 1.2-7.2.3-9.2-2.3-1.3-1.6-1.8-4.2-1.8-6.9z" />
      <path d="M8.4 6.8h7.2" />
    </g>
  ),
  star: (
    <path d="m12 3.4 2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.9-5.4 2.9 1-6L3.3 9.8l6-.9z" />
  ),
  holly: (
    <g>
      <path d="M12 11.4C9.6 8.2 6 7.4 3.4 9.4c1 3.2 4 5.4 7.4 4.8z" />
      <path d="M12 11.4c2.4-3.2 6-4 8.6-2-1 3.2-4 5.4-7.4 4.8z" />
      <path d="M12 11.4V5.4" />
      <circle cx="8.6" cy="17.6" r="1.8" />
      <circle cx="13.4" cy="17.6" r="1.8" />
    </g>
  ),
  bauble: (
    <g>
      <path d="M9.8 3.4h4.4v2.6H9.8z" />
      <path d="M12 6v2.2" />
      <circle cx="12" cy="14.4" r="6.2" />
    </g>
  ),
  bell: (
    <g>
      <path d="M12 3.8a5.2 5.2 0 0 1 5.2 5.2c0 3.3 1 4.8 1.9 5.8H4.9c.9-1 1.9-2.5 1.9-5.8A5.2 5.2 0 0 1 12 3.8z" />
      <path d="M9.4 17.6a2.6 2.6 0 0 0 5.2 0" />
      <path d="M12 3.8V2.4" />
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

/** A drawn sticker's URL, for art that lives outside the shelf. */
export function winterStickerUrl(id: StickerId): string | undefined {
  return stickerUrls[id]
}

const giftUrls: Partial<Record<GiftId, string>> = {}
for (const [path, url] of Object.entries(drawnGifts)) {
  const name = (path.split('/').pop() ?? '')
    .replace(/^winter_gift_/i, '')
    .replace(/\.png$/i, '')
  if (name === 'snow' || name === 'cozy' || name === 'snowman' || name === 'garland') {
    giftUrls[name] = url
  }
}

const GIFT_INK: Record<GiftId, string> = {
  snow: '#17877F',
  cozy: '#E2628C',
  snowman: '#E86A96',
  garland: '#F084A8'
}

/** The box behind doors 6, 12, 18 and 24 — drawn art, flat fallback. */
export function GiftBox({ id, size = 18 }: { id: GiftId; size?: number }) {
  const drawn = giftUrls[id]
  if (drawn) {
    return (
      <img
        src={drawn}
        width={size}
        height={size}
        alt=""
        draggable={false}
        className="shrink-0 select-none object-contain"
      />
    )
  }
  const ink = GIFT_INK[id]
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M4 10.5h16V20a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 20z"
        fill={ink}
        fillOpacity="0.18"
        stroke={ink}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M3.2 7.4h17.6v3.1H3.2z"
        fill="#fff"
        stroke={ink}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M12 7.4v14.1" stroke={ink} strokeWidth="1.6" />
      <path
        d="M12 7.4C10.6 4.4 8 3.3 6.6 4.9c-1.4 1.6.3 2.5 2.6 2.5zM12 7.4c1.4-3 4-4.1 5.4-2.5 1.4 1.6-.3 2.5-2.6 2.5z"
        fill="#fff"
        stroke={ink}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  )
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
