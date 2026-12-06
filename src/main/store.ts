import { app } from 'electron'
import { promises as fs } from 'node:fs'
import { join } from 'node:path'
import {
  createDefaultData,
  DEFAULT_SETTINGS,
  localDayKey,
  type AdventState,
  type AppData,
  type IslandPosition,
  type PomodoroSettings,
  type PomodoroStats,
  type Settings,
  type Task,
  type WaterState
} from '@shared/types'

let data: AppData = createDefaultData()
let filePath = ''
let writeTimer: NodeJS.Timeout | null = null
let writing: Promise<void> = Promise.resolve()

/** How many days of focus history to keep on disk. */
const HISTORY_DAYS = 120

function normalizeHex(value: unknown, fallback: string): string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value)
    ? value.toLowerCase()
    : fallback
}

/** Older builds stored `{ primary, secondary }`; accept both shapes. */
function legacyAccent(value: unknown): unknown {
  if (value && typeof value === 'object' && 'primary' in value) {
    return (value as { primary?: unknown }).primary
  }
  return value
}

function coercePosition(value: unknown): IslandPosition | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as { x?: unknown; y?: unknown }
  if (typeof raw.x !== 'number' || typeof raw.y !== 'number') return null
  if (!Number.isFinite(raw.x) || !Number.isFinite(raw.y)) return null
  return { x: Math.round(raw.x), y: Math.round(raw.y) }
}

function coercePomodoro(input: Partial<PomodoroSettings> | undefined): PomodoroSettings {
  const base = DEFAULT_SETTINGS.pomodoro
  const raw = input ?? {}
  return {
    work: clampNumber(raw.work ?? base.work, 1, 90),
    short: clampNumber(raw.short ?? base.short, 1, 30),
    long: clampNumber(raw.long ?? base.long, 1, 60),
    longEvery: clampNumber(raw.longEvery ?? base.longEvery, 2, 8),
    autoStartBreaks:
      typeof raw.autoStartBreaks === 'boolean' ? raw.autoStartBreaks : base.autoStartBreaks,
    autoStartWork: typeof raw.autoStartWork === 'boolean' ? raw.autoStartWork : base.autoStartWork
  }
}

function coerceSettings(input: Partial<Settings> | undefined): Settings {
  const raw = (input ?? {}) as Partial<Settings>
  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    accent: normalizeHex(legacyAccent(raw.accent), DEFAULT_SETTINGS.accent),
    profileName:
      typeof raw.profileName === 'string' ? raw.profileName.trim().slice(0, 24) : '',
    hasOnboarded: Boolean(raw.hasOnboarded),
    pomodoro: coercePomodoro(raw.pomodoro),
    reminders: { ...DEFAULT_SETTINGS.reminders, ...(raw.reminders ?? {}) },
    waterGoal: clampNumber(raw.waterGoal ?? DEFAULT_SETTINGS.waterGoal, 1, 20),
    islandPosition: coercePosition(raw.islandPosition),
    winterMode:
      raw.winterMode === 'always' || raw.winterMode === 'off'
        ? raw.winterMode
        : DEFAULT_SETTINGS.winterMode,
    snowDensity: raw.snowDensity === 'heavy' ? 'heavy' : DEFAULT_SETTINGS.snowDensity,
    winterGarland: raw.winterGarland !== false,
    winterSnowman: raw.winterSnowman !== false
  }
}

/** Doors belong to one calendar year; a stale year starts empty. */
function coerceAdvent(value: unknown): AdventState {
  const year = new Date().getFullYear()
  if (!value || typeof value !== 'object') return { year, opened: [] }
  const raw = value as { year?: unknown; opened?: unknown }
  const stored = typeof raw.year === 'number' && Number.isFinite(raw.year) ? Math.trunc(raw.year) : year
  if (stored !== year) return { year, opened: [] }
  const opened = Array.isArray(raw.opened)
    ? Array.from(
        new Set(
          raw.opened.filter(
            (day): day is number => typeof day === 'number' && Number.isInteger(day) && day >= 1 && day <= 24
          )
        )
      ).sort((a, b) => a - b)
    : []
  return { year, opened }
}

function clampNumber(value: number, min: number, max: number): number {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return min
  return Math.min(max, Math.max(min, Math.round(numeric)))
}

function migrate(input: unknown): AppData {
  const base = createDefaultData()
  if (!input || typeof input !== 'object') return base
  const raw = input as Partial<AppData>

  const tasks: Task[] = Array.isArray(raw.tasks)
    ? raw.tasks
        .filter((task): task is Task => Boolean(task) && typeof task.text === 'string')
        .map((task) => ({
          id: typeof task.id === 'string' ? task.id : `${Date.now()}-${Math.random()}`,
          text: task.text,
          done: Boolean(task.done),
          priority: task.priority === 'high' || task.priority === 'low' ? task.priority : 'normal',
          createdAt: typeof task.createdAt === 'number' ? task.createdAt : Date.now(),
          completedAt: typeof task.completedAt === 'number' ? task.completedAt : undefined
        }))
    : []

  const pomodoroStats: PomodoroStats = {
    date:
      typeof raw.pomodoroStats?.date === 'string' ? raw.pomodoroStats.date : base.pomodoroStats.date,
    completed: clampNumber(raw.pomodoroStats?.completed ?? 0, 0, 99)
  }

  // 1.1.x stored only today's counter; seed the history from it so the weekly
  // chart is not empty right after the update.
  const pomodoroHistory: Record<string, number> = {}
  const storedHistory = raw.pomodoroHistory
  if (storedHistory && typeof storedHistory === 'object') {
    for (const [day, value] of Object.entries(storedHistory)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue
      const count = Number(value)
      if (Number.isFinite(count)) pomodoroHistory[day] = clampNumber(count, 0, 99)
    }
  }
  if (pomodoroStats.completed > 0) {
    pomodoroHistory[pomodoroStats.date] = pomodoroStats.completed
  }

  return {
    settings: coerceSettings(raw.settings),
    tasks,
    note: typeof raw.note === 'string' ? raw.note : '',
    water: {
      date: typeof raw.water?.date === 'string' ? raw.water.date : base.water.date,
      count: clampNumber(raw.water?.count ?? 0, 0, 99)
    },
    pomodoroStats,
    pomodoroHistory,
    advent: coerceAdvent(raw.advent)
  }
}

/** Resets daily counters when the calendar day changes. */
function rolloverDay(): void {
  const today = localDayKey()
  if (data.water.date !== today) {
    data.water = { date: today, count: 0 }
  }
  if (data.pomodoroStats.date !== today) {
    data.pomodoroStats = { date: today, completed: 0 }
  }
  const year = new Date().getFullYear()
  if (data.advent.year !== year) {
    data.advent = { year, opened: [] }
  }
}

/** Keeps the history file bounded; days are ISO keys, so sorting works. */
function pruneHistory(): void {
  const days = Object.keys(data.pomodoroHistory).sort()
  if (days.length <= HISTORY_DAYS) return
  for (const day of days.slice(0, days.length - HISTORY_DAYS)) {
    delete data.pomodoroHistory[day]
  }
}

export async function loadStore(): Promise<AppData> {
  filePath = join(app.getPath('userData'), 'mili-data.json')
  try {
    const content = await fs.readFile(filePath, 'utf8')
    data = migrate(JSON.parse(content))
  } catch {
    data = createDefaultData()
  }
  rolloverDay()
  return data
}

export function getData(): AppData {
  rolloverDay()
  return data
}

export function flushStore(): void {
  if (writeTimer) {
    clearTimeout(writeTimer)
    writeTimer = null
  }
  void persist()
}

function scheduleSave(): void {
  if (writeTimer) clearTimeout(writeTimer)
  writeTimer = setTimeout(() => {
    writeTimer = null
    void persist()
  }, 400)
}

async function persist(): Promise<void> {
  if (!filePath) return
  const snapshot = JSON.stringify(data, null, 2)
  writing = writing
    .then(async () => {
      const temp = `${filePath}.tmp`
      await fs.writeFile(temp, snapshot, 'utf8')
      await fs.rename(temp, filePath)
    })
    .catch(() => {
      /* best effort — a read-only userData must not crash the app */
    })
  await writing
}

export function patchSettings(patch: Partial<Settings>): AppData {
  data.settings = coerceSettings({ ...data.settings, ...patch })
  scheduleSave()
  return data
}

export function setIslandPosition(position: IslandPosition | null): void {
  const next = coercePosition(position)
  const current = data.settings.islandPosition
  if (current?.x === next?.x && current?.y === next?.y) return
  data.settings = { ...data.settings, islandPosition: next }
  scheduleSave()
}

export function setTasks(tasks: Task[]): void {
  data.tasks = Array.isArray(tasks) ? tasks : []
  scheduleSave()
}

export function setNote(note: string): void {
  data.note = typeof note === 'string' ? note : ''
  scheduleSave()
}

export function setWater(water: WaterState): void {
  data.water = {
    date: typeof water.date === 'string' ? water.date : localDayKey(),
    count: clampNumber(water.count, 0, 99)
  }
  scheduleSave()
}

export function setAdvent(advent: AdventState): void {
  data.advent = coerceAdvent(advent)
  scheduleSave()
}

export function setPomodoroStats(stats: PomodoroStats): void {
  data.pomodoroStats = {
    date: typeof stats.date === 'string' ? stats.date : localDayKey(),
    completed: clampNumber(stats.completed, 0, 99)
  }
  data.pomodoroHistory[data.pomodoroStats.date] = data.pomodoroStats.completed
  pruneHistory()
  scheduleSave()
}
