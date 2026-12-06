import { useMemo } from 'react'
import type { AdventState, MascotMood, Settings } from '@shared/types'
import {
  ADVENT_DOORS,
  STICKERS,
  WINTER_WRAP_DAY,
  calendarRunning,
  daysUntilAdvent,
  isChristmas,
  lastOpenableDoor,
  todayDoor,
  type AdventDoor
} from '../lib/advent'
import type { TFunction } from '../lib/i18n'
import { mascotSprite } from '../lib/mascot'
import { cn } from '../lib/utils'
import { Segmented, Toggle } from './ui'
import { GiftBox, Sticker, winterCardUrl } from './WinterArt'

/** The January card shows Mili in every mood, not one more sticker sheet. */
const THANKS_MOODS: MascotMood[] = ['idle', 'happy', 'focused', 'vibing', 'sleepy']
import { SnowflakeIcon } from './icons'

interface AdventProps {
  advent: AdventState
  settings: Settings
  history: Record<string, number>
  today: Date
  revealed: number | null
  onOpen: (day: number) => void
  onPatch: (patch: Partial<Settings>) => void
  t: TFunction
}

export function Advent({ advent, settings, history, today, revealed, onOpen, onPatch, t }: AdventProps) {
  const opened = advent.opened
  const running = calendarRunning(today)
  const openable = lastOpenableDoor(today)
  const todayNumber = todayDoor(today)

  const shownDay = revealed ?? (opened.length > 0 ? Math.max(...opened) : null)
  const shownDoor = shownDay === null ? null : ADVENT_DOORS.find((door) => door.day === shownDay)

  const collected = useMemo(
    () =>
      new Set(
        ADVENT_DOORS.filter((door) => door.sticker && opened.includes(door.day)).map(
          (door) => door.sticker as string
        )
      ),
    [opened]
  )

  const sessionsSinceDecember = useMemo(() => {
    const prefix = `${advent.year}-12-`
    return Object.entries(history).reduce(
      (sum, [day, count]) => (day >= prefix ? sum + count : sum),
      0
    )
  }, [history, advent.year])

  const gifts = {
    snow: opened.includes(6),
    cozy: opened.includes(12),
    snowman: opened.includes(18),
    garland: opened.includes(24)
  }
  const finale = isChristmas(today) || today.getMonth() === 0
  /** January 1–7: the pack is packing up, so the card becomes a thank-you. */
  const wrapping = today.getMonth() === 0 && today.getDate() <= WINTER_WRAP_DAY
  const thanksMoods = THANKS_MOODS.map((mood) => mascotSprite(mood)).filter(
    (url): url is string => Boolean(url)
  )

  return (
    <div className="animate-rise space-y-2">
      <div className="glass px-3.5 py-3">
        <div className="flex items-center gap-1.5">
          <SnowflakeIcon size={12} className="text-accent-cyan" />
          <p className="text-[8.5px] font-extrabold uppercase tracking-[0.12em] text-ink-900/45">
            {t('advent.title')}
          </p>
          <span className="num ml-auto text-[9px] font-bold text-ink-900/40">
            {t('advent.opened', { count: opened.length })}
          </span>
        </div>

        {running ? (
          <>
            <div className="mt-2.5 grid grid-cols-6 gap-1.5">
              {ADVENT_DOORS.map((door) => {
                const isOpened = opened.includes(door.day)
                const isToday = todayNumber === door.day
                const locked = door.day > openable
                return (
                  <button
                    key={door.day}
                    type="button"
                    disabled={locked}
                    onClick={() => onOpen(door.day)}
                    title={
                      locked
                        ? t('advent.locked', { days: door.day - openable })
                        : t('advent.day', { day: door.day })
                    }
                    className={cn(
                      'relative flex h-[38px] items-center justify-center rounded-xl border-2 transition duration-150 active:translate-y-[1px]',
                      isOpened
                        ? door.sticker
                          ? 'border-accent-cyan/35 bg-white shadow-[0_2px_0_rgba(20,22,29,0.04)]'
                          : 'border-transparent bg-accent-cyan text-white shadow-[0_2px_0_rgba(20,22,29,0.16)]'
                        : isToday
                          ? 'border-accent-cyan bg-white text-accent-cyan shadow-[0_0_0_3px_rgb(var(--accent-1)/0.14)]'
                          : locked
                            ? 'cursor-not-allowed border-transparent bg-ink-900/[0.05] text-ink-900/25'
                            : 'border-[#e9eaee] bg-white text-ink-900/55 hover:border-accent-cyan/40 hover:text-ink-900'
                    )}
                  >
                    {isOpened && door.sticker ? (
                      <span className="absolute left-1 top-0.5 text-[6.5px] font-bold text-accent-cyan/70">
                        {door.day}
                      </span>
                    ) : null}
                    {isOpened && door.sticker ? (
                      <Sticker id={door.sticker} size={17} />
                    ) : (
                      <span className="num text-[11px] font-extrabold">{door.day}</span>
                    )}
                    {door.gift && !isOpened ? (
                      <span className="absolute right-0.5 top-0.5 opacity-90">
                        <GiftBox id={door.gift} size={12} />
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>

            <p className="mt-2 text-[9.5px] leading-tight text-ink-900/40">{t('advent.subtitle')}</p>
          </>
        ) : (
          <div className="mt-3 rounded-xl border-2 border-dashed border-accent-cyan/25 bg-white/70 px-3 py-4 text-center">
            <SnowflakeIcon size={20} className="mx-auto text-accent-cyan/50" />
            <p className="mt-2 text-[11.5px] font-bold text-ink-900">{t('advent.offTitle')}</p>
            <p className="mt-1 text-[10px] leading-relaxed text-ink-900/50">
              {t('advent.offBody', { days: daysUntilAdvent(today) })}
            </p>
          </div>
        )}
      </div>

      {running && (
        <div className="glass px-3.5 py-3">
          {shownDoor ? (
            <DoorCard door={shownDoor} t={t} />
          ) : (
            <p className="text-[10.5px] leading-relaxed text-ink-900/50">{t('advent.empty')}</p>
          )}

          {gifts.snow && (
            <div className="mt-2 flex items-center justify-between gap-2 border-t border-ink-900/[0.06] pt-2">
              <span className="flex items-center gap-1.5 text-[10px] text-ink-900/60">
                <GiftBox id="snow" size={16} />
                {t('advent.snowDensity')}
              </span>
              <Segmented<'light' | 'heavy'>
                value={settings.snowDensity}
                onChange={(snowDensity) => onPatch({ snowDensity })}
                options={[
                  { value: 'light', label: t('advent.snowLight') },
                  { value: 'heavy', label: t('advent.snowHeavy') }
                ]}
              />
            </div>
          )}

          {gifts.cozy && (
            <div className="mt-2 flex items-center justify-between gap-2 border-t border-ink-900/[0.06] pt-2">
              <span className="flex items-center gap-1.5 text-[10px] text-ink-900/60">
                <GiftBox id="cozy" size={16} />
                {t('advent.gift.cozyTitle')}
              </span>
              <span className="num rounded-lg border-2 border-accent-cyan/30 bg-accent-cyan/[0.08] px-2 py-0.5 text-[9.5px] font-bold text-accent-cyan">
                10 / 5
              </span>
            </div>
          )}

          {gifts.snowman && (
            <div className="mt-2 flex items-center justify-between gap-2 border-t border-ink-900/[0.06] pt-2">
              <span className="flex items-center gap-1.5 text-[10px] text-ink-900/60">
                <GiftBox id="snowman" size={16} />
                {t('advent.gift.snowmanTitle')}
              </span>
              <Toggle
                checked={settings.winterSnowman}
                onChange={(winterSnowman) => onPatch({ winterSnowman })}
              />
            </div>
          )}

          {gifts.garland && (
            <div className="mt-2 flex items-center justify-between gap-2 border-t border-ink-900/[0.06] pt-2">
              <span className="flex items-center gap-1.5 text-[10px] text-ink-900/60">
                <GiftBox id="garland" size={16} />
                {t('advent.gift.garlandTitle')}
              </span>
              <Toggle
                checked={settings.winterGarland}
                onChange={(winterGarland) => onPatch({ winterGarland })}
              />
            </div>
          )}
        </div>
      )}

      {(running || collected.size > 0) && (
        <div className="glass px-3 py-2.5">
          <p className="text-[8.5px] font-extrabold uppercase tracking-[0.12em] text-ink-900/45">
            {t('advent.shelf')}
          </p>
          <div className="mt-2 grid grid-cols-8 gap-1">
            {STICKERS.map((sticker) => {
              const has = collected.has(sticker.id)
              return (
                <div
                  key={sticker.id}
                  title={t(sticker.key)}
                  className={cn(
                    'flex h-8 items-center justify-center rounded-lg border-2',
                    has
                      ? 'border-[#e9eaee] bg-white text-accent-cyan'
                      : 'border-dashed border-ink-900/10 text-ink-900/15'
                  )}
                >
                  <Sticker id={sticker.id} size={15} muted={!has} />
                </div>
              )
            })}
          </div>
        </div>
      )}

      {finale && (
        <div className="glass border-accent-cyan/25 bg-white px-3.5 py-3">
          {wrapping ? (
            <>
              {thanksMoods.length > 0 && (
                <div className="mb-2 flex items-end justify-center gap-0.5">
                  {thanksMoods.map((mood) => (
                    <img
                      key={mood}
                      src={mood}
                      alt=""
                      draggable={false}
                      className="h-[44px] w-[44px] select-none object-contain"
                    />
                  ))}
                </div>
              )}
              <p className="text-[11px] font-extrabold text-ink-900">{t('advent.thanks')}</p>
              <p className="mt-1 text-[10px] leading-relaxed text-ink-900/55">
                {t('advent.thanksBody', {
                  sessions: sessionsSinceDecember,
                  doors: opened.length
                })}
              </p>
            </>
          ) : (
            <>
              {winterCardUrl && today.getMonth() === 11 && (
                <img
                  src={winterCardUrl}
                  alt=""
                  draggable={false}
                  className="mx-auto mb-2 block w-[62%] max-w-[215px] select-none rounded-xl border-2 border-white shadow-[0_2px_0_rgba(20,22,29,0.06)]"
                />
              )}
              <p className="text-[11px] font-extrabold text-ink-900">{t('advent.finale')}</p>
              <p className="mt-1 text-[10px] leading-relaxed text-ink-900/55">
                {t('advent.finaleBody', {
                  sessions: sessionsSinceDecember,
                  doors: opened.length
                })}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function DoorCard({ door, t }: { door: AdventDoor; t: TFunction }) {
  return (
    <div>
      <p className="text-[8.5px] font-extrabold uppercase tracking-[0.12em] text-ink-900/40">
        {t('advent.day', { day: door.day })}
        {door.kind === 'gift' ? ` · ${t('advent.gift')}` : ''}
      </p>

      {door.kind === 'sticker' && door.sticker ? (
        <div className="mt-1.5 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-cyan/[0.1] text-accent-cyan">
            <Sticker id={door.sticker} size={20} />
          </span>
          <p className="text-[11.5px] font-bold text-ink-900">{t(door.textKey)}</p>
        </div>
      ) : (
        <div className="mt-1">
          {door.titleKey ? (
            <p className="mt-1 flex items-center gap-1.5 text-[11.5px] font-bold text-ink-900">
              {door.gift ? <GiftBox id={door.gift} size={18} /> : null}
              {t(door.titleKey)}
            </p>
          ) : null}
          <p
            className={cn(
              'text-[10.5px] leading-relaxed text-ink-900/60',
              door.titleKey ? 'mt-0.5' : 'mt-1'
            )}
          >
            {t(door.textKey)}
          </p>
        </div>
      )}
    </div>
  )
}
