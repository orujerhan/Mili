/**
 * Types shared between the Electron main process, the preload bridge and the
 * React renderer. Keep this file free of runtime dependencies.
 */

export type Language = 'en' | 'ru'
export type Priority = 'low' | 'normal' | 'high'
export type MascotMood = 'idle' | 'vibing' | 'focused' | 'sleepy' | 'happy'
export type PomodoroPhase = 'work' | 'short' | 'long'
/** Winter pack: off, always, or December 1 – January 7. */
export type WinterMode = 'auto' | 'always' | 'off'
export type SnowDensity = 'light' | 'heavy'

export interface PomodoroSettings {
  /** work session length in minutes */
  work: number
  /** short break length in minutes */
  short: number
  /** long break length in minutes */
  long: number
  /** a long break replaces every Nth short break */
  longEvery: number
  /** the break starts by itself when a focus session ends */
  autoStartBreaks: boolean
  /** the next focus session starts by itself when a break ends */
  autoStartWork: boolean
}

export interface ReminderSettings {
  stretchEnabled: boolean
  stretchMinutes: number
  eyeEnabled: boolean
  eyeMinutes: number
}

export interface IslandPosition {
  x: number
  y: number
}

export interface Settings {
  language: Language
  /** 24 hour clock when true, 12 hour clock otherwise */
  clock24h: boolean
  alwaysOnTop: boolean
  launchAtLogin: boolean
  minimizeToTray: boolean
  sound: boolean
  notifications: boolean
  showLyrics: boolean
  spotifyEnabled: boolean
  /** single accent colour, #rrggbb */
  accent: string
  /** what Mili calls the user */
  profileName: string
  /** false until the welcome flow is finished */
  hasOnboarded: boolean
  pomodoro: PomodoroSettings
  reminders: ReminderSettings
  waterGoal: number
  /** last top-left of the island window, null means top-center */
  islandPosition: IslandPosition | null
  winterMode: WinterMode
  snowDensity: SnowDensity
  /** garland unlocked on door 24 */
  winterGarland: boolean
  /** snowman companion unlocked on door 18 */
  winterSnowman: boolean
}

export interface Task {
  id: string
  text: string
  done: boolean
  priority: Priority
  createdAt: number
  completedAt?: number
}

export interface WaterState {
  /** local ISO day, e.g. 2026-11-17 */
  date: string
  count: number
}

/** Opened advent doors, scoped to one calendar year. */
export interface AdventState {
  year: number
  /** 1–24, sorted ascending */
  opened: number[]
}

export interface PomodoroStats {
  date: string
  completed: number
}

export interface AppData {
  settings: Settings
  tasks: Task[]
  note: string
  water: WaterState
  pomodoroStats: PomodoroStats
  /** local day key → finished focus sessions, kept for the weekly chart */
  pomodoroHistory: Record<string, number>
  advent: AdventState
}

/** State pushed from the main process on every media poll. */
export interface MediaState {
  ok: boolean
  hasSession: boolean
  title: string
  artist: string
  album: string
  source: string
  status: 'playing' | 'paused' | 'stopped' | 'closed' | 'unknown'
  playing: boolean
  positionMs: number
  durationMs: number
  lastUpdatedMs: number
  artwork: string
  error: string
  /** renderer timestamp (Date.now) when this snapshot arrived */
  receivedAt: number
}

export interface SystemStats {
  cpu: number
  ram: number
  ramUsedGb: number
  ramTotalGb: number
  friendly: string
}

export interface LyricsResult {
  found: boolean
  syncedLyrics: string
  plainLyrics: string
  instrumental: boolean
  trackName: string
  artistName: string
  albumName: string
  error: string
}

export type MediaCommand = 'playpause' | 'next' | 'previous'

/** Quick actions the tray offers while the island is tucked away. */
export type TrayAction = 'pomodoro-toggle' | 'water-add'

/** What the tray needs to label its pomodoro item. */
export interface PomodoroSnapshot {
  phase: PomodoroPhase
  running: boolean
}

export interface NotifyPayload {
  title: string
  body: string
  silent?: boolean
}

export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'downloading'
  | 'ready'
  | 'current'
  | 'error'
  | 'unsupported'

/** Snapshot of the self-update pipeline, pushed from the main process. */
export interface UpdateState {
  status: UpdateStatus
  /** version being downloaded or waiting to install */
  version: string
  /** 0-100 while downloading */
  percent: number
  /** why updates are unavailable: 'dev' or 'portable' */
  reason: string
  error: string
}

export interface MiliBridge {
  platform: string
  getState: () => Promise<AppData>
  patchSettings: (patch: Partial<Settings>) => Promise<AppData>
  setTasks: (tasks: Task[]) => Promise<void>
  setNote: (note: string) => Promise<void>
  setWater: (water: WaterState) => Promise<void>
  setAdvent: (advent: AdventState) => Promise<void>
  setPomodoroStats: (stats: PomodoroStats) => Promise<void>
  mediaCommand: (command: MediaCommand) => Promise<void>
  seekMedia: (positionMs: number) => Promise<void>
  reportPomodoro: (snapshot: PomodoroSnapshot) => Promise<void>
  beginIslandDrag: (screenX: number, screenY: number) => void
  moveIslandDrag: (screenX: number, screenY: number) => void
  endIslandDrag: () => void
  notify: (payload: NotifyPayload) => Promise<void>
  fetchLyrics: (query: {
    title: string
    artist: string
    album: string
    durationMs: number
  }) => Promise<LyricsResult>
  windowAction: (action: 'hide' | 'close') => Promise<void>
  openExternal: (url: string) => Promise<void>
  setLaunchAtLogin: (enabled: boolean) => Promise<boolean>
  onMedia: (listener: (state: MediaState) => void) => () => void
  onStats: (listener: (stats: SystemStats) => void) => () => void
  onSettings: (listener: (settings: Settings) => void) => () => void
  onTrayAction: (listener: (action: TrayAction) => void) => () => void
  setIsland: (expanded: boolean) => Promise<void>
  onIsland: (listener: (expanded: boolean) => void) => () => void
  getUpdateState: () => Promise<UpdateState>
  checkForUpdates: () => Promise<UpdateState>
  installUpdate: () => Promise<void>
  onUpdate: (listener: (state: UpdateState) => void) => () => void
}

export const DEFAULT_SETTINGS: Settings = {
  language: 'en',
  clock24h: true,
  alwaysOnTop: true,
  launchAtLogin: false,
  minimizeToTray: true,
  sound: true,
  notifications: true,
  showLyrics: true,
  spotifyEnabled: true,
  accent: '#0891b2',
  profileName: '',
  hasOnboarded: false,
  pomodoro: {
    work: 25,
    short: 5,
    long: 15,
    longEvery: 4,
    autoStartBreaks: true,
    autoStartWork: false
  },
  reminders: { stretchEnabled: true, stretchMinutes: 50, eyeEnabled: true, eyeMinutes: 20 },
  waterGoal: 8,
  islandPosition: null,
  winterMode: 'auto',
  snowDensity: 'light',
  winterGarland: true,
  winterSnowman: true
}

/**
 * The Advent season runs December 1 – January 7, so January still belongs to the
 * December that started it: opened doors and the wrap-up card stay intact.
 */
export function adventYearFor(date = new Date()): number {
  return date.getMonth() === 0 ? date.getFullYear() - 1 : date.getFullYear()
}

export function localDayKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function createDefaultData(): AppData {
  const today = localDayKey()
  return {
    settings: { ...DEFAULT_SETTINGS },
    tasks: [],
    note: '',
    water: { date: today, count: 0 },
    pomodoroStats: { date: today, completed: 0 },
    pomodoroHistory: {},
    advent: { year: adventYearFor(), opened: [] }
  }
}
