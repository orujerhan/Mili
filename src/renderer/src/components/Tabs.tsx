import type { ComponentType, SVGProps } from 'react'
import type { TFunction } from '../lib/i18n'
import type { TranslationKey } from '../lib/i18n'
import { cn } from '../lib/utils'
import { CareIcon, HomeIcon, NoteIcon, SnowflakeIcon, TasksIcon, TimerIcon } from './icons'

export type TabId = 'home' | 'advent' | 'focus' | 'tasks' | 'notes' | 'care'

interface TabDefinition {
  id: TabId
  label: TranslationKey
  Icon: ComponentType<SVGProps<SVGSVGElement> & { size?: number }>
}

const TABS: TabDefinition[] = [
  { id: 'home', label: 'tabs.home', Icon: HomeIcon },
  { id: 'focus', label: 'tabs.focus', Icon: TimerIcon },
  { id: 'tasks', label: 'tabs.tasks', Icon: TasksIcon },
  { id: 'notes', label: 'tabs.notes', Icon: NoteIcon },
  { id: 'care', label: 'tabs.care', Icon: CareIcon }
]

/** Only shown while the winter pack is on (Dec 1 – Jan 7). */
const WINTER_TAB: TabDefinition = { id: 'advent', label: 'tabs.advent', Icon: SnowflakeIcon }

interface TabsProps {
  active: TabId
  onChange: (tab: TabId) => void
  winter: boolean
  /** today's advent door is still closed */
  pending?: boolean
  t: TFunction
}

export function Tabs({ active, onChange, winter, pending, t }: TabsProps) {
  const tabs = winter ? [TABS[0], WINTER_TAB, ...TABS.slice(1)] : TABS
  return (
    <nav className="flex gap-1 rounded-xl bg-ink-900/[0.05] p-1">
      {tabs.map(({ id, label, Icon }) => {
        const isActive = id === active
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            aria-current={isActive ? 'page' : undefined}
            title={pending && id === 'advent' ? t('advent.pending') : undefined}
            className={cn(
              'group flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 transition duration-150 active:translate-y-[1px]',
              isActive
                ? 'bg-accent-cyan text-white shadow-[0_2px_0_rgba(20,22,29,0.18)]'
                : 'text-ink-900/55 hover:bg-ink-900/[0.04] hover:text-ink-900/80'
            )}
          >
            <span className="relative flex items-center justify-center">
              <Icon size={14} className={isActive ? 'text-white' : ''} />
              {pending && id === 'advent' ? (
                <span
                  aria-hidden="true"
                  className="absolute -right-1.5 -top-1 h-1.5 w-1.5 rounded-full bg-[#e2628c] ring-2 ring-white"
                />
              ) : null}
            </span>
            <span
              className={cn(
                'max-w-full truncate px-0.5 font-extrabold uppercase leading-none tracking-[0.02em]',
                winter ? 'text-[8px]' : 'text-[8.5px]'
              )}
            >
              {t(label)}
            </span>
          </button>
        )
      })}
    </nav>
  )
}
