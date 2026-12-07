import { useCallback, useEffect, useRef, useState } from 'react'
import {
  adventYearFor,
  DEFAULT_SETTINGS,
  localDayKey,
  type AdventState,
  type MascotMood,
  type Priority,
  type Task
} from '@shared/types'
import { Advent } from './components/Advent'
import { Care } from './components/Care'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { IslandPill } from './components/Island'
import { Notes } from './components/Notes'
import { Notice } from './components/Notice'
import { Onboarding } from './components/Onboarding'
import { NowPlaying } from './components/NowPlaying'
import { Pomodoro } from './components/Pomodoro'
import { SettingsPanel } from './components/Settings'
import { Snow } from './components/Snow'
import { Tabs, type TabId } from './components/Tabs'
import { Tasks } from './components/Tasks'
import { Garland } from './components/WinterArt'
import { useAppData } from './hooks/useAppData'
import { useMedia } from './hooks/useMedia'
import { usePomodoro } from './hooks/usePomodoro'
import { useIdle, useReminders } from './hooks/useReminders'
import { useStats } from './hooks/useStats'
import {
  ADVENT_DAYS,
  ADVENT_DOORS,
  daysUntilChristmas,
  isChristmas,
  isWinterActive,
  lastOpenableDoor,
  todayDoor
} from './lib/advent'
import { useI18n } from './lib/i18n'
import { winterBackground } from './lib/winter'
import { playBell, playChime, playConfirm, playPop, playTick } from './lib/sound'
import { cn, formatClock, hexToChannels, makeId, shadeHex } from './lib/utils'

/** Must stay in sync with the .island-morph transitions in index.css. */
const ISLAND_CLOSE_MS = 210
const ISLAND_OPEN_MS = 260

type IslandPhase = 'idle' | 'prep' | 'opening' | 'closing'

const NEXT_PRIORITY: Record<Priority, Priority> = {
  low: 'normal',
  normal: 'high',
  high: 'low'
}

export default function App() {
  const { data, patchSettings, setTasks, setNote, setWater, setAdvent, setPomodoroStats } =
    useAppData()
  const settings = data?.settings ?? DEFAULT_SETTINGS
  const { t, locale } = useI18n(settings.language)
  const onboarding = Boolean(data) && !settings.hasOnboarded

  const [tab, setTab] = useState<TabId>('home')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [now, setNow] = useState(() => new Date())
  const [celebrating, setCelebrating] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [phase, setPhase] = useState<IslandPhase>('idle')
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(null)
  const [revealed, setRevealed] = useState<number | null>(null)
  const [burst, setBurst] = useState(0)

  const media = useMedia()
  const stats = useStats()
  const idle = useIdle(12)

  const winterOn = isWinterActive(settings.winterMode, now)
  const adventYear = adventYearFor(now)
  const advent: AdventState =
    data?.advent && data.advent.year === adventYear
      ? data.advent
      : { year: adventYear, opened: [] }
  const cozyUnlocked = winterOn && advent.opened.includes(12)
  /** The day's door is still closed — the tab and the pill wear a dot for it. */
  const todaysDoor = winterOn ? todayDoor(now) : null
  const doorPending = todaysDoor !== null && !advent.opened.includes(todaysDoor)
  const chime = cozyUnlocked ? playBell : playChime

  const toastTimer = useRef<number | null>(null)
  const celebrateTimer = useRef<number | null>(null)
  const collapseTimer = useRef<number | null>(null)
  const closeTimer = useRef<number | null>(null)
  const noticeTimer = useRef<number | null>(null)
  const wasExpanded = useRef(false)
  const morphRef = useRef<HTMLDivElement | null>(null)
  const undoSnapshot = useRef<Task[] | null>(null)
  const undoTimer = useRef<number | null>(null)
  const [undoLabel, setUndoLabel] = useState<string | null>(null)
  const dragRef = useRef<{ startX: number; startY: number; moved: boolean } | null>(null)
  const draggedRef = useRef(false)

  const rememberUndo = useCallback((snapshot: Task[], label: string) => {
    undoSnapshot.current = snapshot
    setUndoLabel(label)
    if (undoTimer.current) window.clearTimeout(undoTimer.current)
    undoTimer.current = window.setTimeout(() => {
      undoSnapshot.current = null
      setUndoLabel(null)
      undoTimer.current = null
    }, 7000)
  }, [])

  const performUndo = useCallback(() => {
    const snapshot = undoSnapshot.current
    if (!snapshot) return
    undoSnapshot.current = null
    setUndoLabel(null)
    if (undoTimer.current) {
      window.clearTimeout(undoTimer.current)
      undoTimer.current = null
    }
    setTasks(snapshot)
  }, [setTasks])

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => {
      window.clearInterval(id)
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
      if (celebrateTimer.current) window.clearTimeout(celebrateTimer.current)
      if (collapseTimer.current) window.clearTimeout(collapseTimer.current)
      if (closeTimer.current) window.clearTimeout(closeTimer.current)
      if (noticeTimer.current) window.clearTimeout(noticeTimer.current)
      if (undoTimer.current) window.clearTimeout(undoTimer.current)
    }
  }, [])

  // Accent theme → CSS variables consumed by Tailwind's accent palette.
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--accent-1', hexToChannels(settings.accent))
    root.style.setProperty('--accent-2', hexToChannels(shadeHex(settings.accent, -0.18)))
  }, [settings.accent])

  useEffect(
    () =>
      window.mili.onIsland((isExpanded) => {
        setExpanded(isExpanded)
        // 'prep' mounts the panel fully folded (invisible under the pill) so its
        // first paint never lands in the middle of the unfold.
        setPhase(isExpanded ? 'prep' : 'idle')
      }),
    []
  )

  // The panel is committed folded first and gets one painted frame of its own
  // before the unfold starts. Without that beat the first animation frame also
  // carries the panel's first full paint and stalls for ~80ms, which read as a
  // hitch right at the start of the transition.
  useEffect(() => {
    if (phase !== 'prep') return
    const id = window.requestAnimationFrame(() => {
      setPhase((current) => (current === 'prep' ? 'opening' : current))
    })
    return () => window.cancelAnimationFrame(id)
  }, [phase])

  // Once the unfold is done the overlay pill is gone for good, so the panel
  // owns the window on its own until the next fold.
  useEffect(() => {
    if (phase !== 'opening') return
    const id = window.setTimeout(() => {
      setPhase((current) => (current === 'opening' ? 'idle' : current))
    }, ISLAND_OPEN_MS)
    return () => window.clearTimeout(id)
  }, [phase])

  useEffect(() => {
    if (expanded) wasExpanded.current = true
  }, [expanded])

  // The welcome flow needs the full panel, and it must not auto-collapse.
  useEffect(() => {
    if (onboarding) void window.mili.setIsland(true)
  }, [onboarding])

  const expandIsland = useCallback(() => {
    // A drag is a move, not a click: never unfold while the pill is being pulled.
    if (dragRef.current) return
    if (collapseTimer.current) {
      window.clearTimeout(collapseTimer.current)
      collapseTimer.current = null
    }
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
    // Still expanded (fold was interrupted): just let the clip transition back.
    if (expanded) setPhase('opening')
    else void window.mili.setIsland(true)
  }, [expanded])

  const cancelCollapse = useCallback(() => {
    if (collapseTimer.current) {
      window.clearTimeout(collapseTimer.current)
      collapseTimer.current = null
    }
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
    // Coming back mid-fold reverses the transition instead of finishing it.
    setPhase((current) => (current === 'closing' ? 'opening' : current))
  }, [])

  /**
   * Runs the fold-back animation first and only then shrinks the window, so the
   * panel is never laid out inside a pill-sized frame (that reflow is what made
   * collapsing look heavy).
   */
  const collapseIsland = useCallback(() => {
    if (onboarding) return
    if (collapseTimer.current) {
      window.clearTimeout(collapseTimer.current)
      collapseTimer.current = null
    }
    if (closeTimer.current) return
    setPhase('closing')
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null
      setSettingsOpen(false)
      // The panel is fully folded behind the pill by now, so shrinking the
      // window changes no visible pixel. Phase stays 'closing' until the main
      // process confirms the smaller bounds and mounts the real pill.
      void window.mili.setIsland(false)
    }, ISLAND_CLOSE_MS)
  }, [onboarding])

  const scheduleCollapse = useCallback(() => {
    if (onboarding) return
    if (collapseTimer.current) window.clearTimeout(collapseTimer.current)
    collapseTimer.current = window.setTimeout(() => {
      collapseTimer.current = null
      collapseIsland()
    }, 900)
  }, [onboarding, collapseIsland])

  const onPillPointerDown = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    draggedRef.current = false
    dragRef.current = { startX: event.screenX, startY: event.screenY, moved: false }
    window.mili.beginIslandDrag(event.screenX, event.screenY)
  }, [])

  const onPillPointerMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag) return
    const dx = event.screenX - drag.startX
    const dy = event.screenY - drag.startY
    if (!drag.moved && Math.hypot(dx, dy) < 4) return
    if (!drag.moved && event.currentTarget.hasPointerCapture(event.pointerId) === false) {
      // Captured only once it really is a drag, so a plain click still reaches
      // the pill's own button.
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    drag.moved = true
    draggedRef.current = true
    window.mili.moveIslandDrag(event.screenX, event.screenY)
  }, [])

  const endPillDrag = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return
    dragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    window.mili.endIslandDrag()
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        if (settingsOpen) setSettingsOpen(false)
        else collapseIsland()
        return
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && undoSnapshot.current) {
        event.preventDefault()
        performUndo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [settingsOpen, collapseIsland, performUndo])

  const showToast = useCallback((message: string) => {
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2000)
  }, [])

  // Past doors stay openable, so a late start loses nothing.
  const openDoor = useCallback(
    (day: number) => {
      if (day < 1 || day > ADVENT_DAYS) return
      if (day > lastOpenableDoor(now)) return
      if (advent.opened.includes(day)) {
        setRevealed(day)
        return
      }
      const next: AdventState = {
        year: advent.year,
        opened: [...advent.opened, day].sort((a, b) => a - b)
      }
      setAdvent(next)
      setRevealed(day)
      if (settings.sound) playBell()
      const door = ADVENT_DOORS.find((entry) => entry.day === day)
      if (door?.gift) showToast(t(door.titleKey ?? door.textKey))
    },
    [advent, now, setAdvent, settings.sound, showToast, t]
  )

  const shakeGlobe = useCallback(() => setBurst((count) => count + 1), [])

  // The winter pack can be switched off while its tab is open.
  useEffect(() => {
    if (!winterOn && tab === 'advent') setTab('home')
    if (!winterOn) setRevealed(null)
  }, [winterOn, tab])

  const celebrate = useCallback(() => {
    setCelebrating(true)
    if (celebrateTimer.current) window.clearTimeout(celebrateTimer.current)
    celebrateTimer.current = window.setTimeout(() => setCelebrating(false), 4500)
  }, [])

  const dismissNotice = useCallback(() => {
    setNotice(null)
    if (noticeTimer.current) {
      window.clearTimeout(noticeTimer.current)
      noticeTimer.current = null
    }
  }, [])

  const notify = useCallback((title: string, body: string) => {
    void window.mili.notify({ title, body })
    setNotice({ title, body })
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setNotice(null), 8000)
  }, [])

  const today = localDayKey()

  // Christmas morning: one bell melody and a shake of the globe, once a year,
  // the first time Mili comes up on December 25. The year is marked only when
  // the melody actually plays, and the pending timers live in a ref so a later
  // settings load (which re-runs this effect) cannot swallow them.
  const christmasYear = isChristmas(now) ? now.getFullYear() : 0
  const christmasQueued = useRef(false)
  const christmasTimers = useRef<number[]>([])
  useEffect(
    () => () => christmasTimers.current.forEach((timer) => window.clearTimeout(timer)),
    []
  )
  useEffect(() => {
    if (!winterOn || !christmasYear || christmasQueued.current) return
    const key = `mili:christmas-${christmasYear}`
    try {
      if (window.localStorage.getItem(key) === '1') return
    } catch {
      return
    }
    christmasQueued.current = true
    christmasTimers.current.push(
      window.setTimeout(() => {
        try {
          window.localStorage.setItem(key, '1')
        } catch {
          // A locked store only costs a repeat next launch.
        }
        setBurst((count) => count + 1)
        showToast(t('advent.christmas'))
        if (settings.sound) {
          for (const delay of [0, 420, 840]) {
            christmasTimers.current.push(window.setTimeout(playBell, delay))
          }
        }
      }, 1200)
    )
  }, [winterOn, christmasYear, settings.sound, showToast, t])

  const pomodoro = usePomodoro({
    settings,
    sessionsToday: data?.pomodoroStats.completed ?? 0,
    onWorkComplete: (completed) => {
      setPomodoroStats({ date: today, completed })
      if (settings.sound) chime()
      celebrate()
      notify(t('notif.workTitle'), t('notif.workBody'))
    },
    onBreakComplete: () => {
      if (settings.sound) chime()
      celebrate()
      notify(t('notif.breakTitle'), t('notif.breakBody'))
    },
    onTick: () => {
      if (settings.sound) playTick()
    }
  })

  useReminders({
    settings,
    onStretch: () => {
      notify(t('notif.stretchTitle'), t('notif.stretchBody'))
      showToast(t('notif.stretchTitle'))
    },
    onEye: () => {
      notify(t('notif.eyeTitle'), t('notif.eyeBody'))
      showToast(t('notif.eyeTitle'))
    }
  })

  const water = data && data.water.date === today ? data.water : { date: today, count: 0 }
  const tasks = data?.tasks ?? []

  const addWater = useCallback(() => {
    const next = { date: today, count: Math.min(99, water.count + 1) }
    setWater(next)
    if (settings.sound) playPop()
    if (next.count === settings.waterGoal) {
      celebrate()
      showToast(`💧 ${next.count}/${settings.waterGoal}`)
    }
  }, [today, water.count, setWater, settings.sound, settings.waterGoal, celebrate, showToast])

  const addTask = (text: string, priority: Priority): void => {
    const trimmed = text.trim()
    if (!trimmed) return
    const task: Task = {
      id: makeId(),
      text: trimmed.slice(0, 160),
      done: false,
      priority,
      createdAt: Date.now()
    }
    setTasks([task, ...tasks])
    if (settings.sound) playConfirm()
  }

  const toggleTask = (id: string): void => {
    const target = tasks.find((task) => task.id === id)
    const next = tasks.map((task) =>
      task.id === id
        ? { ...task, done: !task.done, completedAt: task.done ? undefined : Date.now() }
        : task
    )
    setTasks(next)
    if (target && !target.done) {
      if (settings.sound) playPop()
      celebrate()
    }
  }

  const cyclePriority = (id: string): void => {
    setTasks(
      tasks.map((task) =>
        task.id === id ? { ...task, priority: NEXT_PRIORITY[task.priority] } : task
      )
    )
  }

  const deleteTask = useCallback(
    (id: string) => {
      if (!tasks.some((task) => task.id === id)) return
      rememberUndo(tasks, t('undo.deleted'))
      setTasks(tasks.filter((task) => task.id !== id))
    },
    [tasks, rememberUndo, setTasks, t]
  )

  const clearDone = useCallback(() => {
    if (!tasks.some((task) => task.done)) return
    rememberUndo(tasks, t('undo.cleared'))
    setTasks(tasks.filter((task) => !task.done))
  }, [tasks, rememberUndo, setTasks, t])

  // The tray mirrors the timer and mirrors its own quick actions back.
  useEffect(() => {
    void window.mili.reportPomodoro({ phase: pomodoro.phase, running: pomodoro.running })
  }, [pomodoro.phase, pomodoro.running])

  useEffect(
    () =>
      window.mili.onTrayAction((action) => {
        if (action === 'pomodoro-toggle') pomodoro.toggle()
        else if (action === 'water-add') addWater()
      }),
    [pomodoro.toggle, addWater]
  )

  const hour = now.getHours()
  const mood: MascotMood = celebrating
    ? 'happy'
    : pomodoro.running && pomodoro.phase === 'work'
      ? 'focused'
      : media.playing
        ? 'vibing'
        : hour >= 23 || hour < 6 || idle
          ? 'sleepy'
          : 'idle'

  const clock = formatClock(now, settings.clock24h)

  const pill = (
    <IslandPill
      mood={mood}
      hours={clock.hours}
      minutes={clock.minutes}
      playing={media.playing}
      artwork={media.artwork}
      noticeTitle={notice?.title ?? ''}
      onExpand={expandIsland}
      winter={winterOn}
      pending={doorPending}
      t={t}
    />
  )

  if (!expanded) {
    return (
      // Fixed-size and centred on both axes it shares with the expanded window,
      // so growing or shrinking the window never moves or stretches the pill.
      <div
        className={cn(
          'flex h-full w-full cursor-grab items-start justify-center active:cursor-grabbing',
          wasExpanded.current ? null : 'island-appear'
        )}
        onPointerDown={onPillPointerDown}
        onPointerMove={onPillPointerMove}
        onPointerUp={endPillDrag}
        onPointerCancel={endPillDrag}
        onClickCapture={(event) => {
          if (!draggedRef.current) return
          draggedRef.current = false
          event.preventDefault()
          event.stopPropagation()
        }}
      >
        <div className="h-[58px] w-[272px]">{pill}</div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="h-full w-full p-2">
        <div className="flex h-full items-center justify-center overflow-hidden rounded-[30px] border border-ink-900/[0.06] bg-white/90 shadow-island">
          <span className="animate-pulse text-[10px] font-semibold tracking-[0.3em] text-ink-900/25">
            MILI
          </span>
        </div>
      </div>
    )
  }

  const folded = phase === 'prep' || phase === 'closing'
  const showPill = phase !== 'idle'

  return (
    <div className="relative h-full w-full">
      <div
        ref={morphRef}
        className={cn('island-morph h-full w-full p-2', folded && 'island-folded')}
        onMouseEnter={cancelCollapse}
        onMouseLeave={scheduleCollapse}
      >
        <div
          className={cn(
            'relative flex h-full flex-col overflow-hidden rounded-[26px] shadow-island',
            winterOn ? 'bg-[#f2f8fc]' : 'bg-[#f7f8fa]'
          )}
          style={
            winterOn
              ? {
                  // The drawn scene is a night sky: a pale scrim keeps the header
                  // and the clock readable, then clears out where the art starts.
                  backgroundImage: `linear-gradient(180deg, #f2f8fc 0%, #f2f8fc 26%, rgba(242,248,252,0.88) 34%, rgba(242,248,252,0.5) 42%, rgba(242,248,252,0) 54%), url(${winterBackground})`,
                  backgroundSize: '100% 100%, cover',
                  backgroundPosition: 'center top, center bottom',
                  backgroundRepeat: 'no-repeat, no-repeat'
                }
              : undefined
          }
        >
          {winterOn && <Snow density={settings.snowDensity} burst={burst} />}

          <Header
            mood={mood}
            alwaysOnTop={settings.alwaysOnTop}
            onTogglePin={() => void patchSettings({ alwaysOnTop: !settings.alwaysOnTop })}
            onOpenSettings={() => setSettingsOpen(true)}
            onCollapse={collapseIsland}
            onHide={() => void window.mili.windowAction('hide')}
            t={t}
          />

          {winterOn && settings.winterGarland && advent.opened.includes(24) && <Garland />}

          <Hero
            mood={mood}
            now={now}
            clock24h={settings.clock24h}
            locale={locale}
            name={settings.profileName}
            countdownDays={daysUntilChristmas(now)}
            onOpenAdvent={() => setTab('advent')}
            snowman={winterOn && settings.winterSnowman && advent.opened.includes(18)}
            onShake={winterOn && advent.opened.includes(6) ? shakeGlobe : undefined}
            t={t}
          />

          <div className="px-3">
            <Tabs active={tab} onChange={setTab} winter={winterOn} pending={doorPending} t={t} />
          </div>

          <main className="scroll-thin mt-2 flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-2">
            {notice && <Notice title={notice.title} body={notice.body} onClose={dismissNotice} />}
            {tab === 'home' && (
              <div className="flex min-h-0 flex-1 flex-col">
                <NowPlaying
                  media={media}
                  spotifyEnabled={settings.spotifyEnabled}
                  showLyrics={settings.showLyrics}
                  onOpenSettings={() => setSettingsOpen(true)}
                  t={t}
                />
              </div>
            )}
            {tab === 'advent' && (
              <Advent
                advent={advent}
                settings={settings}
                history={data.pomodoroHistory}
                today={now}
                revealed={revealed}
                onOpen={openDoor}
                onPatch={(patch) => void patchSettings(patch)}
                t={t}
              />
            )}
            {tab === 'focus' && (
              <Pomodoro
                controller={pomodoro}
                settings={settings}
                history={data.pomodoroHistory}
                cozy={cozyUnlocked}
                onPatch={(patch) => void patchSettings(patch)}
                t={t}
              />
            )}
            {tab === 'tasks' && (
              <Tasks
                tasks={tasks}
                onAdd={addTask}
                onToggle={toggleTask}
                onDelete={deleteTask}
                onCyclePriority={cyclePriority}
                onClearDone={clearDone}
                t={t}
              />
            )}
            {tab === 'notes' && <Notes value={data.note} onChange={setNote} t={t} />}
            {tab === 'care' && (
              <Care
                settings={settings}
                water={water}
                onPatch={(patch) => void patchSettings(patch)}
                onAddWater={addWater}
                onResetWater={() => setWater({ date: today, count: 0 })}
                t={t}
              />
            )}
          </main>

          <Footer stats={stats} water={water} goal={settings.waterGoal} onAddWater={addWater} t={t} />

          {(toast || undoLabel) && (
            <div className="pointer-events-none absolute bottom-12 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1.5">
              {toast && (
                <div className="animate-pop rounded-full border border-ink-900/10 bg-white/95 px-3 py-1 text-[10px] text-ink-900/80 shadow-island">
                  {toast}
                </div>
              )}
              {undoLabel && (
                <div className="pointer-events-auto flex animate-pop items-center gap-2 rounded-full border border-ink-900/10 bg-white/95 py-1 pl-3 pr-1 text-[10px] text-ink-900/70 shadow-island">
                  <span>{undoLabel}</span>
                  <button
                    type="button"
                    onClick={performUndo}
                    className="rounded-full bg-ink-900 px-2 py-0.5 text-[9.5px] font-bold text-white transition hover:bg-ink-900/85 active:translate-y-[1px]"
                  >
                    {t('undo.action')}
                  </button>
                </div>
              )}
            </div>
          )}

          {settingsOpen && (
            <SettingsPanel
              settings={settings}
              onPatch={(patch) => void patchSettings(patch)}
              onClose={() => setSettingsOpen(false)}
              t={t}
            />
          )}

          {onboarding && (
            <Onboarding
              initialName={settings.profileName}
              settings={settings}
              onPatch={(patch) => void patchSettings(patch)}
              onFinish={(name) => void patchSettings({ profileName: name, hasOnboarded: true })}
              t={t}
            />
          )}
        </div>
      </div>

      {/*
       * The same pill, drawn over the folded panel: it holds the exact pixels
       * the window had before it grew, then hands over to the unfolding panel
       * (and back again while folding), so neither resize ever shows a gap.
       */}
      {showPill && (
        <div
          className={cn(
            'pointer-events-none absolute top-0 z-30 h-[58px] w-[272px] transition-opacity',
            phase === 'opening' ? 'opacity-0 duration-150' : 'opacity-100 delay-75 duration-150'
          )}
          style={{ left: 'calc(50% - 136px)' }}
        >
          {pill}
        </div>
      )}
    </div>
  )
}
