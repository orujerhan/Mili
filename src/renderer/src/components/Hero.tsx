import type { MascotMood } from '@shared/types'
import { formatClock, formatDate, greetingKeyForHour } from '../lib/utils'
import type { TFunction } from '../lib/i18n'
import { cn } from '../lib/utils'
import { Mascot } from './Mascot'
import { Snowman } from './WinterArt'
import { SnowflakeIcon } from './icons'

interface HeroProps {
  mood: MascotMood
  now: Date
  clock24h: boolean
  locale: string
  name: string
  /** days left until December 25, null outside the countdown window */
  countdownDays: number | null
  onOpenAdvent: () => void
  /** door 18's snowman stands next to Mili */
  snowman: boolean
  /** door 6: clicking Mili shakes the snow globe */
  onShake?: () => void
  t: TFunction
}

export function Hero({
  mood,
  now,
  clock24h,
  locale,
  name,
  countdownDays,
  onOpenAdvent,
  snowman,
  onShake,
  t
}: HeroProps) {
  const clock = formatClock(now, clock24h)
  const greeting = `${t(`greeting.${greetingKeyForHour(now.getHours())}`)}${name ? `, ${name}` : ''}`

  return (
    <section className="drag flex items-center gap-2 px-4 pb-1 pt-0.5">
      <div
        className={cn('relative shrink-0', onShake && 'no-drag cursor-pointer')}
        onClick={onShake}
        title={onShake ? t('advent.gift.snowTitle') : undefined}
      >
        <Mascot mood={mood} size={94} />
        {snowman && (
          <Snowman
            size={34}
            className="pointer-events-none absolute -bottom-1 -left-1.5 drop-shadow-[0_4px_8px_rgba(20,22,32,0.14)]"
          />
        )}
      </div>

      <div className="min-w-0 flex-1 text-right">
        <p className="truncate text-[9.5px] font-extrabold text-accent-cyan">
          {greeting}
        </p>
        <div className="mt-1 flex items-baseline justify-end gap-1">
          <span className="num text-[40px] font-semibold leading-none tracking-tight text-ink-900">
            {clock.hours}
            <span className="mx-[1px] text-ink-900/25">:</span>
            {clock.minutes}
          </span>
          {clock.suffix && (
            <span className="text-[10px] font-semibold tracking-wide text-ink-900/35">{clock.suffix}</span>
          )}
        </div>
        <p className="mt-1.5 truncate text-[10.5px] font-medium capitalize text-ink-900/45">{formatDate(now, locale)}</p>

        {countdownDays !== null && (
          <div className="mt-1 flex justify-end">
            <button
              type="button"
              onClick={onOpenAdvent}
              className="no-drag inline-flex items-center gap-1 rounded-full border-2 border-accent-cyan/25 bg-white px-2 py-0.5 text-[9px] font-bold text-accent-cyan transition hover:border-accent-cyan/50 active:translate-y-[1px]"
            >
              <SnowflakeIcon size={9} />
              {countdownDays > 0
                ? t('advent.countdown', { days: countdownDays })
                : t('advent.christmas')}
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
