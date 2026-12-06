import { useMemo } from 'react'
import { localDayKey, type Settings } from '@shared/types'
import type { PomodoroController } from '../hooks/usePomodoro'
import type { TFunction } from '../lib/i18n'
import { cn, formatCountdown } from '../lib/utils'
import { ResetIcon, SkipIcon } from './icons'

interface PomodoroProps {
  controller: PomodoroController
  settings: Settings
  /** local day key → finished focus sessions */
  history: Record<string, number>
  /** door 12 added the 10/5 cosy preset */
  cozy: boolean
  onPatch: (patch: Partial<Settings>) => void
  t: TFunction
}

const RADIUS = 52
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/** Classic pomodoro rhythms, one tap away. */
const PRESETS = [
  { id: 'classic', label: '25 / 5', work: 25, short: 5, long: 15 },
  { id: 'deep', label: '50 / 10', work: 50, short: 10, long: 20 },
  { id: 'sprint', label: '15 / 3', work: 15, short: 3, long: 10 }
] as const

/** Unlocked by advent door 12. */
const COZY_PRESET = { id: 'cozy', label: '10 / 5', work: 10, short: 5, long: 10 }

export function Pomodoro({ controller, settings, history, cozy, onPatch, t }: PomodoroProps) {
  const presets = cozy ? [...PRESETS, COZY_PRESET] : PRESETS
  const { phase, running, remainingMs, progress, sessionsToday } = controller

  const label =
    phase === 'work'
      ? t('pomodoro.work')
      : phase === 'short'
        ? t('pomodoro.short')
        : t('pomodoro.long')
  const accentChannel = phase === 'work' ? '--accent-1' : phase === 'short' ? '--accent-teal' : '--accent-2'
  const accent = `rgb(var(${accentChannel}))`
  const dots = Math.max(4, settings.pomodoro.longEvery)

  const week = useMemo(() => {
    const today = new Date()
    const days: Array<{ key: string; day: number; count: number; isToday: boolean }> = []
    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset)
      const key = localDayKey(date)
      days.push({
        key,
        day: date.getDate(),
        count: history[key] ?? 0,
        isToday: offset === 0
      })
    }
    return days
  }, [history])

  const weekTotal = week.reduce((sum, entry) => sum + entry.count, 0)
  const weekMax = Math.max(1, ...week.map((entry) => entry.count))

  return (
    <div className="animate-rise space-y-2.5">
      <div className="glass p-4">
        <div className="flex flex-col items-center">
          <div className="relative h-[148px] w-[148px]">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
              <circle
                cx="60"
                cy="60"
                r={RADIUS}
                fill="none"
                stroke="rgba(20,22,29,0.08)"
                strokeWidth="5.5"
              />
              <circle
                cx="60"
                cy="60"
                r={RADIUS}
                fill="none"
                stroke={accent}
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
                style={{ transition: 'stroke-dashoffset 0.35s linear' }}
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className="max-w-[92px] truncate text-[8.5px] font-semibold"
                style={{ color: accent }}
              >
                {label}
              </span>
              <span className="num mt-1 text-[31px] font-semibold leading-none text-ink-900">
                {formatCountdown(remainingMs)}
              </span>
              <span className="mt-1.5 flex items-center gap-1 text-[8.5px] text-ink-900/45">
                <span
                  className={cn(
                    'h-1 w-1 rounded-full',
                    running ? 'animate-pulse bg-accent-cyan' : 'bg-ink-900/25'
                  )}
                />
                {running ? t('media.playing') : t('pomodoro.start')}
              </span>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={controller.reset}
              title={t('pomodoro.reset')}
              className="soft-btn h-8 w-8 px-0"
            >
              <ResetIcon size={13} />
            </button>
            <button type="button" onClick={controller.toggle} className="primary-btn min-w-[112px]">
              {running ? t('pomodoro.pause') : t('pomodoro.start')}
            </button>
            <button
              type="button"
              onClick={controller.skip}
              title={t('pomodoro.skip')}
              className="soft-btn h-8 w-8 px-0"
            >
              <SkipIcon size={13} />
            </button>
          </div>

          <div className="mt-3 flex items-center gap-1.5">
            {presets.map((preset) => {
              const active =
                settings.pomodoro.work === preset.work &&
                settings.pomodoro.short === preset.short &&
                settings.pomodoro.long === preset.long
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  title={`${preset.work} / ${preset.short} / ${preset.long}`}
                  onClick={() =>
                    onPatch({
                      pomodoro: {
                        ...settings.pomodoro,
                        work: preset.work,
                        short: preset.short,
                        long: preset.long
                      }
                    })
                  }
                  className={cn(
                    'num rounded-lg border-2 px-2 py-1 text-[9.5px] font-bold transition active:translate-y-[1px]',
                    active
                      ? 'border-accent-cyan/40 bg-accent-cyan/10 text-accent-cyan'
                      : 'border-[#e9eaee] bg-white text-ink-900/45 hover:text-ink-900/70'
                  )}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="glass px-3 py-2.5">
        <div className="flex items-baseline justify-between">
          <p className="text-[8.5px] font-bold uppercase tracking-[0.1em] text-ink-900/45">
            {t('stats.week')}
          </p>
          <span className="num text-[9.5px] font-semibold text-ink-900/55">
            {weekTotal} {t('pomodoro.sessions')}
          </span>
        </div>
        <div className="mt-2 flex h-[52px] items-end gap-1.5">
          {week.map((entry) => (
            <div key={entry.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <div className="flex h-full w-full items-end">
                <div
                  title={`${entry.key} · ${entry.count}`}
                  className={cn(
                    'w-full rounded-md transition-[height] duration-300 ease-out',
                    entry.isToday
                      ? 'bg-accent-cyan'
                      : entry.count > 0
                        ? 'bg-accent-cyan/30'
                        : 'bg-ink-900/[0.07]'
                  )}
                  style={{
                    height: `${
                      entry.count > 0
                        ? Math.max(12, Math.round((entry.count / weekMax) * 100))
                        : 4
                    }%`
                  }}
                />
              </div>
              <span
                className={cn(
                  'num text-[8px]',
                  entry.isToday ? 'font-bold text-ink-900/70' : 'text-ink-900/35'
                )}
              >
                {entry.day}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="glass flex items-center justify-between px-3.5 py-2.5">
        <div>
          <p className="text-[8.5px] font-bold text-ink-900/45">
            {t('pomodoro.today')}
          </p>
          <p className="num mt-0.5 text-[17px] font-semibold leading-none text-ink-900">
            {sessionsToday}
            <span className="ml-1 text-[9.5px] font-normal text-ink-900/45">
              {t('pomodoro.sessions')}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1">
          {Array.from({ length: dots }).map((_, index) => (
            <span
              key={index}
              className={cn(
                'h-1.5 w-1.5 rounded-full transition-colors',
                index < sessionsToday % dots || (sessionsToday > 0 && sessionsToday % dots === 0)
                  ? 'bg-accent-cyan'
                  : 'bg-ink-900/12'
              )}
            />
          ))}
        </div>
      </div>

      <p className="px-1 text-[9.5px] leading-relaxed text-ink-900/45">{t('pomodoro.hint')}</p>
    </div>
  )
}
