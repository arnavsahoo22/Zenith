import type { LaterTask, NowTask, Subtask, ZenithData } from '../types'

export const STORAGE_KEY = 'zenith.v1'
export const GOAL_CAP = 6

export const STAR_COLORS = [
  '#FFF3D6',
  '#A8C8FF',
  '#FFB0C8',
  '#FFD27A',
  '#9BE3C4',
  '#C9B0FF',
] as const

export const STAR_POSITIONS = [
  [0.13, 0.59],
  [0.35, 0.2],
  [0.61, 0.68],
  [0.83, 0.31],
  [0.5, 0.83],
  [0.24, 0.86],
] as const

export function localDateKey(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function parseLocalDate(value: string): Date | null {
  const parts = value.split('-').map(Number)
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null
  const [year, month, day] = parts
  const parsed = new Date(year, month - 1, day)
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null
  }
  parsed.setHours(0, 0, 0, 0)
  return parsed
}

export function daysFromToday(value: string, now = new Date()): number {
  const target = parseLocalDate(value)
  if (!target) return 0
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((target.getTime() - today.getTime()) / 86_400_000)
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
}

export function emptyData(): ZenithData {
  return {
    version: 1,
    goals: [],
    now: [],
    later: [],
    buy: [],
    coming: [],
    rewards: {},
    wins: {},
    touched: {},
    pulled: {},
  }
}

function objectRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function normalizeSubtasks(value: unknown): Subtask[] {
  if (!Array.isArray(value)) return []
  return value.map((item, index) => {
    const raw = objectRecord(item)
    return {
      id: typeof raw.id === 'string' ? raw.id : `subtask-${index}-${newId()}`,
      title: typeof raw.title === 'string' ? raw.title : '',
      done: raw.done === true,
    }
  })
}

function normalizeTaskBase(value: unknown) {
  const raw = objectRecord(value)
  return {
    id: typeof raw.id === 'string' ? raw.id : newId(),
    title: typeof raw.title === 'string' ? raw.title : '',
    goalId: typeof raw.goalId === 'string' ? raw.goalId : null,
    done: raw.done === true,
    notes: typeof raw.notes === 'string' ? raw.notes : '',
    subtasks: normalizeSubtasks(raw.subtasks),
  }
}

function normalizeNowTask(value: unknown): NowTask {
  const raw = objectRecord(value)
  return {
    ...normalizeTaskBase(value),
    day: typeof raw.day === 'string' ? raw.day : localDateKey(),
    pinned: raw.pinned === true,
  }
}

function normalizeLaterTask(value: unknown): LaterTask {
  return normalizeTaskBase(value)
}

function normalizeData(value: unknown): ZenithData {
  const raw = objectRecord(value)
  const base = emptyData()

  return {
    ...base,
    goals: Array.isArray(raw.goals) ? (raw.goals as ZenithData['goals']) : [],
    now: Array.isArray(raw.now) ? raw.now.map(normalizeNowTask) : [],
    later: Array.isArray(raw.later) ? raw.later.map(normalizeLaterTask) : [],
    buy: Array.isArray(raw.buy) ? raw.buy.map(normalizeLaterTask) : [],
    coming: Array.isArray(raw.coming) ? (raw.coming as ZenithData['coming']) : [],
    rewards: objectRecord(raw.rewards) as ZenithData['rewards'],
    wins: objectRecord(raw.wins) as ZenithData['wins'],
    touched: objectRecord(raw.touched) as ZenithData['touched'],
    pulled: objectRecord(raw.pulled) as ZenithData['pulled'],
  }
}

export function rollover(input: ZenithData, today = localDateKey()): ZenithData {
  const next = structuredClone(input)
  next.now = next.now.filter((task) => !(task.done && task.day !== today))
  next.now.forEach((task) => {
    if (!task.done) task.day = today
  })
  return next
}

export function saveData(data: ZenithData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // The UI remains usable for the session if storage is unavailable.
  }
}

export function loadData(): ZenithData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const loaded = raw ? normalizeData(JSON.parse(raw)) : emptyData()
    const rolled = rollover(loaded)
    saveData(rolled)
    return rolled
  } catch {
    const fresh = emptyData()
    saveData(fresh)
    return fresh
  }
}

export function cloneData(data: ZenithData): ZenithData {
  return structuredClone(data)
}

export function isZenithBackup(value: unknown): value is ZenithData {
  if (!value || typeof value !== 'object') return false
  const raw = value as Record<string, unknown>
  return (
    Array.isArray(raw.goals) &&
    Array.isArray(raw.now) &&
    Array.isArray(raw.later) &&
    Array.isArray(raw.buy) &&
    Array.isArray(raw.coming) &&
    !!raw.rewards &&
    !!raw.wins &&
    !!raw.touched
  )
}

export function normalizedBackup(value: unknown): ZenithData {
  if (!isZenithBackup(value)) throw new Error('This is not a Zenith backup.')
  return rollover(normalizeData(value))
}
