import type { WinterMode } from '@shared/types'
import type { TranslationKey } from './i18n'

export const ADVENT_DAYS = 24
export const CHRISTMAS_DAY = 25
/** The winter pack stays on until January 7. */
export const WINTER_WRAP_DAY = 7

export type DoorKind = 'wish' | 'sticker' | 'gift'
export type GiftId = 'snow' | 'cozy' | 'snowman' | 'garland'
export type StickerId =
  | 'snowflake'
  | 'mug'
  | 'tree'
  | 'mittens'
  | 'star'
  | 'gingerbread'
  | 'sled'
  | 'scarf'

export interface AdventDoor {
  day: number
  kind: DoorKind
  /** wish text, sticker name or gift body */
  textKey: TranslationKey
  /** gift title, gifts only */
  titleKey?: TranslationKey
  sticker?: StickerId
  gift?: GiftId
}

export const STICKERS: Array<{ id: StickerId; key: TranslationKey }> = [
  { id: 'snowflake', key: 'advent.sticker.snowflake' },
  { id: 'mug', key: 'advent.sticker.mug' },
  { id: 'tree', key: 'advent.sticker.tree' },
  { id: 'mittens', key: 'advent.sticker.mittens' },
  { id: 'star', key: 'advent.sticker.star' },
  { id: 'gingerbread', key: 'advent.sticker.gingerbread' },
  { id: 'sled', key: 'advent.sticker.sled' },
  { id: 'scarf', key: 'advent.sticker.scarf' }
]

export const ADVENT_DOORS: AdventDoor[] = [
  { day: 1, kind: 'wish', textKey: 'advent.wish.1' },
  { day: 2, kind: 'sticker', textKey: 'advent.sticker.snowflake', sticker: 'snowflake' },
  { day: 3, kind: 'wish', textKey: 'advent.wish.2' },
  { day: 4, kind: 'wish', textKey: 'advent.wish.3' },
  { day: 5, kind: 'sticker', textKey: 'advent.sticker.mug', sticker: 'mug' },
  {
    day: 6,
    kind: 'gift',
    textKey: 'advent.gift.snowBody',
    titleKey: 'advent.gift.snowTitle',
    gift: 'snow'
  },
  { day: 7, kind: 'wish', textKey: 'advent.wish.4' },
  { day: 8, kind: 'sticker', textKey: 'advent.sticker.tree', sticker: 'tree' },
  { day: 9, kind: 'wish', textKey: 'advent.wish.5' },
  { day: 10, kind: 'wish', textKey: 'advent.wish.6' },
  { day: 11, kind: 'sticker', textKey: 'advent.sticker.mittens', sticker: 'mittens' },
  {
    day: 12,
    kind: 'gift',
    textKey: 'advent.gift.cozyBody',
    titleKey: 'advent.gift.cozyTitle',
    gift: 'cozy'
  },
  { day: 13, kind: 'wish', textKey: 'advent.wish.7' },
  { day: 14, kind: 'sticker', textKey: 'advent.sticker.star', sticker: 'star' },
  { day: 15, kind: 'wish', textKey: 'advent.wish.8' },
  { day: 16, kind: 'wish', textKey: 'advent.wish.9' },
  { day: 17, kind: 'sticker', textKey: 'advent.sticker.gingerbread', sticker: 'gingerbread' },
  {
    day: 18,
    kind: 'gift',
    textKey: 'advent.gift.snowmanBody',
    titleKey: 'advent.gift.snowmanTitle',
    gift: 'snowman'
  },
  { day: 19, kind: 'wish', textKey: 'advent.wish.10' },
  { day: 20, kind: 'sticker', textKey: 'advent.sticker.sled', sticker: 'sled' },
  { day: 21, kind: 'wish', textKey: 'advent.wish.11' },
  { day: 22, kind: 'sticker', textKey: 'advent.sticker.scarf', sticker: 'scarf' },
  { day: 23, kind: 'wish', textKey: 'advent.wish.12' },
  {
    day: 24,
    kind: 'gift',
    textKey: 'advent.gift.garlandBody',
    titleKey: 'advent.gift.garlandTitle',
    gift: 'garland'
  }
]

export function isWinterSeason(date: Date): boolean {
  if (date.getMonth() === 11) return true
  return date.getMonth() === 0 && date.getDate() <= WINTER_WRAP_DAY
}

export function isWinterActive(mode: WinterMode, date: Date): boolean {
  if (mode === 'off') return false
  if (mode === 'always') return true
  return isWinterSeason(date)
}

/** The door that matches today, or null when the calendar is not running. */
export function todayDoor(date: Date): number | null {
  if (date.getMonth() !== 11) return null
  const day = date.getDate()
  return day >= 1 && day <= ADVENT_DAYS ? day : null
}

/** Highest door that may be opened now; past days stay openable. */
export function lastOpenableDoor(date: Date): number {
  if (date.getMonth() !== 11) return 0
  return Math.min(ADVENT_DAYS, date.getDate())
}

/** The calendar only runs in December; afterwards the tab rests. */
export function calendarRunning(date: Date): boolean {
  return date.getMonth() === 11
}

/** Whole days until the next December 1 (0 while the calendar is running). */
export function daysUntilAdvent(date: Date): number {
  if (date.getMonth() === 11) return 0
  const today = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  let next = new Date(date.getFullYear(), 11, 1)
  if (next.getTime() <= today.getTime()) next = new Date(date.getFullYear() + 1, 11, 1)
  return Math.round((next.getTime() - today.getTime()) / 86_400_000)
}

export function daysUntilChristmas(date: Date): number | null {
  if (date.getMonth() !== 11) return null
  const days = CHRISTMAS_DAY - date.getDate()
  return days >= 0 ? days : null
}

export function isChristmas(date: Date): boolean {
  return date.getMonth() === 11 && date.getDate() === CHRISTMAS_DAY
}

export function doorFor(day: number): AdventDoor | undefined {
  return ADVENT_DOORS.find((door) => door.day === day)
}
