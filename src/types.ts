export type TabKey = 'today' | 'later' | 'goals'
export type LaterSection = 'todo' | 'buy' | 'coming'
export type CaptureBucket = 'today' | 'later' | 'buy'

export interface Goal {
  id: string
  name: string
  note: string
  color: string
  x: number
  y: number
}

export interface Subtask {
  id: string
  title: string
  done: boolean
}

export interface TaskBase {
  id: string
  title: string
  goalId: string | null
  done: boolean
  notes: string
  subtasks: Subtask[]
}

export interface NowTask extends TaskBase {
  day: string
  pinned: boolean
}

export interface LaterTask extends TaskBase {}

export type TaskLocation = 'now' | 'later' | 'buy'

export interface ComingItem {
  id: string
  title: string
  date: string
}

export interface ZenithData {
  version: 1
  goals: Goal[]
  now: NowTask[]
  later: LaterTask[]
  buy: LaterTask[]
  coming: ComingItem[]
  rewards: Record<string, string>
  wins: Record<string, number>
  touched: Record<string, string[]>
  pulled: Record<string, string>
}

export interface ToastState {
  id: number
  message: string
  actionLabel?: string
  onAction?: () => void
}
