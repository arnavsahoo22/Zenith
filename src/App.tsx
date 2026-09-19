import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react'
import { Sky } from './components/Sky'
import { Sheet } from './components/Sheet'
import { TaskDetail } from './components/TaskDetail'
import { FutureTaskRow, TodayTaskRow } from './components/TaskRow'
import { SortableList } from './components/SortableList'
import { RowActions } from './components/RowActions'
import { arrayMove } from '@dnd-kit/sortable'
import {
  ArrowRightIcon,
  BookIcon,
  CalendarIcon,
  ChevronRightIcon,
  DownloadIcon,
  PlusIcon,
  SignalIcon,
  StarIcon,
  TrashIcon,
  UploadIcon,
} from './components/Icons'
import {
  GOAL_CAP,
  STAR_COLORS,
  STAR_POSITIONS,
  STORAGE_KEY,
  cloneData,
  daysFromToday,
  emptyData,
  loadData,
  localDateKey,
  newId,
  normalizedBackup,
  rollover,
  saveData,
} from './lib/data'
import type {
  CaptureBucket,
  ComingItem,
  Goal,
  LaterSection,
  LaterTask,
  NowTask,
  TaskLocation,
  TabKey,
  ToastState,
  ZenithData,
} from './types'

const DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

interface TaskDetailState {
  id: string
  location: TaskLocation
}

interface ComingEditorState {
  id?: string
  title: string
  date: string
}

interface ConfirmState {
  title: string
  message: string
  action: string
  destructive?: boolean
  onConfirm: () => void
}

function App() {
  const [data, setData] = useState<ZenithData>(() => loadData())
  const dataRef = useRef(data)
  const [tab, setTab] = useState<TabKey>('today')
  const [laterSection, setLaterSection] = useState<LaterSection>('todo')
  const [capture, setCapture] = useState('')
  const [captureBucket, setCaptureBucket] = useState<CaptureBucket>('today')
  const [pullGoal, setPullGoal] = useState<string | null>(null)
  const [pullText, setPullText] = useState('')
  const [newGoal, setNewGoal] = useState('')
  const [taskDetail, setTaskDetail] = useState<TaskDetailState | null>(null)
  const [comingEditor, setComingEditor] = useState<ComingEditorState | null>(null)
  const [confirm, setConfirm] = useState<ConfirmState | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [isOnline, setIsOnline] = useState(() => navigator.onLine)
  const [showDataPanel, setShowDataPanel] = useState(false)
  const [rewardText, setRewardText] = useState(() => data.rewards[localDateKey()] || '')
  const [rewardOpen, setRewardOpen] = useState(
    () => !Object.prototype.hasOwnProperty.call(data.rewards, localDateKey()),
  )
  const captureRef = useRef<HTMLInputElement>(null)
  const importRef = useRef<HTMLInputElement>(null)
  const dayRef = useRef(localDateKey())
  const taskDetailHistoryRef = useRef(false)

  useEffect(() => {
    dataRef.current = data
  }, [data])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), toast.actionLabel ? 5_000 : 3_200)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    const handleConnection = () => {
      const next = navigator.onLine
      setIsOnline(next)
      setToast({
        id: Date.now(),
        message: next ? 'Back online. Checking for updates.' : 'Offline. Everything still works.',
      })
    }
    window.addEventListener('online', handleConnection)
    window.addEventListener('offline', handleConnection)
    return () => {
      window.removeEventListener('online', handleConnection)
      window.removeEventListener('offline', handleConnection)
    }
  }, [])

  useEffect(() => {
    const checkDay = () => {
      const today = localDateKey()
      if (today === dayRef.current) return
      dayRef.current = today
      const next = rollover(dataRef.current, today)
      dataRef.current = next
      saveData(next)
      setData(next)
      setRewardText(next.rewards[today] || '')
      setRewardOpen(!Object.prototype.hasOwnProperty.call(next.rewards, today))
    }
    const timer = window.setInterval(checkDay, 60_000)
    document.addEventListener('visibilitychange', checkDay)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', checkDay)
    }
  }, [])

  useEffect(() => {
    const syncOtherTabs = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return
      try {
        const next = normalizedBackup(JSON.parse(event.newValue))
        dataRef.current = next
        setData(next)
      } catch {
        // Ignore malformed writes from another tab.
      }
    }
    window.addEventListener('storage', syncOtherTabs)
    return () => window.removeEventListener('storage', syncOtherTabs)
  }, [])

  useEffect(() => {
    const dismissTaskDetailFromHistory = () => {
      if (!taskDetailHistoryRef.current) return
      taskDetailHistoryRef.current = false
      setTaskDetail(null)
    }
    window.addEventListener('popstate', dismissTaskDetailFromHistory)
    return () => window.removeEventListener('popstate', dismissTaskDetailFromHistory)
  }, [])

  const commit = (recipe: (draft: ZenithData) => void) => {
    const next = cloneData(dataRef.current)
    recipe(next)
    dataRef.current = next
    saveData(next)
    setData(next)
  }

  const restore = (snapshot: ZenithData) => {
    const next = cloneData(snapshot)
    dataRef.current = next
    saveData(next)
    setData(next)
    setToast({ id: Date.now(), message: 'Restored.' })
  }

  const commitWithUndo = (message: string, recipe: (draft: ZenithData) => void) => {
    const before = cloneData(dataRef.current)
    commit(recipe)
    setToast({
      id: Date.now(),
      message,
      actionLabel: 'Undo',
      onAction: () => restore(before),
    })
  }

  const showToast = (message: string) => setToast({ id: Date.now(), message })

  const haptic = () => {
    if ('vibrate' in navigator) navigator.vibrate(10)
  }

  const openTaskDetail = (location: TaskLocation, id: string) => {
    if (!taskDetailHistoryRef.current) {
      window.history.pushState({ zenithTaskDetail: true }, '')
      taskDetailHistoryRef.current = true
    }
    setTaskDetail({ location, id })
  }

  const closeTaskDetail = () => {
    if (taskDetailHistoryRef.current) {
      taskDetailHistoryRef.current = false
      setTaskDetail(null)
      window.history.back()
    } else {
      setTaskDetail(null)
    }
  }

  const addTask = (bucket: CaptureBucket, rawTitle: string, goalId: string | null = null) => {
    const title = rawTitle.trim()
    if (!title) return false
    const today = localDateKey()
    commit((draft) => {
      if (bucket === 'today') {
        draft.now.push({
          id: newId(),
          title,
          goalId,
          done: false,
          notes: '',
          subtasks: [],
          day: today,
          pinned: false,
        })
        if (goalId) draft.pulled[goalId] = today
      } else {
        draft[bucket].unshift({ id: newId(), title, goalId, done: false, notes: '', subtasks: [] })
      }
    })
    haptic()
    return true
  }

  const submitCapture = (event?: FormEvent) => {
    event?.preventDefault()
    if (!addTask(captureBucket, capture)) return
    const destination = captureBucket === 'today' ? 'Today' : captureBucket === 'later' ? 'Future' : 'To buy'
    setCapture('')
    showToast(`Added to ${destination}.`)
    window.setTimeout(() => captureRef.current?.focus(), 0)
  }

  const toggleToday = (task: NowTask) => {
    const today = localDateKey()
    commit((draft) => {
      const target = draft.now.find((item) => item.id === task.id)
      if (!target) return
      target.done = !target.done
      if (!target.goalId) return

      if (target.done) {
        draft.wins[target.goalId] = (draft.wins[target.goalId] || 0) + 1
        draft.touched[today] = draft.touched[today] || []
        if (!draft.touched[today].includes(target.goalId)) draft.touched[today].push(target.goalId)
      } else {
        draft.wins[target.goalId] = Math.max(0, (draft.wins[target.goalId] || 0) - 1)
        const stillMoved = draft.now.some(
          (item) => item.id !== target.id && item.done && item.goalId === target.goalId,
        )
        if (!stillMoved) {
          draft.touched[today] = (draft.touched[today] || []).filter((id) => id !== target.goalId)
        }
      }
    })
    haptic()
  }

  const togglePin = (task: NowTask) => {
    commit((draft) => {
      const wasPinned = draft.now.find((item) => item.id === task.id)?.pinned
      draft.now.forEach((item) => { item.pinned = false })
      if (!wasPinned) {
        const target = draft.now.find((item) => item.id === task.id)
        if (target) target.pinned = true
      }
    })
    haptic()
  }

  const pushToFuture = (task: NowTask) => {
    commitWithUndo('Moved to Future.', (draft) => {
      draft.now = draft.now.filter((item) => item.id !== task.id)
      draft.later.unshift({
        id: task.id,
        title: task.title,
        goalId: task.goalId,
        done: false,
        notes: task.notes,
        subtasks: task.subtasks,
      })
    })
  }

  const deleteToday = (task: NowTask) => {
    commitWithUndo('Task deleted.', (draft) => {
      draft.now = draft.now.filter((item) => item.id !== task.id)
    })
  }

  const removeCompletedGoal = (draft: ZenithData, task: NowTask) => {
    if (!task.done || !task.goalId) return
    const goalId = task.goalId
    const today = localDateKey()
    draft.wins[goalId] = Math.max(0, (draft.wins[goalId] || 0) - 1)
    const stillMoved = draft.now.some(
      (item) => item.id !== task.id && item.done && item.goalId === goalId,
    )
    if (!stillMoved) {
      draft.touched[today] = (draft.touched[today] || []).filter((id) => id !== goalId)
    }
  }

  const addCompletedGoal = (draft: ZenithData, task: NowTask) => {
    if (!task.done || !task.goalId) return
    const today = localDateKey()
    draft.wins[task.goalId] = (draft.wins[task.goalId] || 0) + 1
    draft.touched[today] = draft.touched[today] || []
    if (!draft.touched[today].includes(task.goalId)) draft.touched[today].push(task.goalId)
  }

  const updateDetailTask = (recipe: (task: NowTask | LaterTask) => void) => {
    const detail = taskDetail
    if (!detail) return
    commit((draft) => {
      const task = detail.location === 'now'
        ? draft.now.find((item) => item.id === detail.id)
        : draft[detail.location].find((item) => item.id === detail.id)
      if (task) recipe(task)
    })
  }

  const updateDetailGoal = (goalId: string | null) => {
    const detail = taskDetail
    if (!detail) return
    commit((draft) => {
      if (detail.location === 'now') {
        const task = draft.now.find((item) => item.id === detail.id)
        if (!task || task.goalId === goalId) return
        removeCompletedGoal(draft, task)
        task.goalId = goalId
        if (goalId) draft.pulled[goalId] = localDateKey()
        addCompletedGoal(draft, task)
        return
      }

      const task = draft[detail.location].find((item) => item.id === detail.id)
      if (task) task.goalId = goalId
    })
  }

  const moveDetailTask = (nextLocation: TaskLocation) => {
    const detail = taskDetail
    if (!detail || detail.location === nextLocation) return
    commit((draft) => {
      let moved: NowTask | LaterTask | undefined

      if (detail.location === 'now') {
        const index = draft.now.findIndex((item) => item.id === detail.id)
        if (index < 0) return
        const todayTask = draft.now[index]
        moved = todayTask
        removeCompletedGoal(draft, todayTask)
        draft.now.splice(index, 1)
      } else {
        const source = draft[detail.location]
        const index = source.findIndex((item) => item.id === detail.id)
        if (index < 0) return
        ;[moved] = source.splice(index, 1)
      }

      if (!moved) return
      if (nextLocation === 'now') {
        const todayTask: NowTask = {
          id: moved.id,
          title: moved.title,
          goalId: moved.goalId,
          done: moved.done,
          notes: moved.notes,
          subtasks: moved.subtasks,
          day: localDateKey(),
          pinned: false,
        }
        draft.now.push(todayTask)
        addCompletedGoal(draft, todayTask)
      } else {
        draft[nextLocation].unshift({
          id: moved.id,
          title: moved.title,
          goalId: moved.goalId,
          done: moved.done,
          notes: moved.notes,
          subtasks: moved.subtasks,
        })
      }
    })
    setTaskDetail({ ...detail, location: nextLocation })
    haptic()
  }

  const addDetailSubtask = (title: string) => {
    updateDetailTask((task) => {
      task.subtasks.push({ id: newId(), title, done: false })
    })
  }

  const toggleDetailSubtask = (subtaskId: string) => {
    updateDetailTask((task) => {
      const subtask = task.subtasks.find((item) => item.id === subtaskId)
      if (subtask) subtask.done = !subtask.done
    })
    haptic()
  }

  const deleteDetailSubtask = (subtaskId: string) => {
    updateDetailTask((task) => {
      task.subtasks = task.subtasks.filter((item) => item.id !== subtaskId)
    })
  }

  const reorderDetailSubtasks = (fromIndex: number, toIndex: number) => {
    updateDetailTask((task) => {
      task.subtasks = arrayMove(task.subtasks, fromIndex, toIndex)
    })
  }

  const reorderToday = (fromIndex: number, toIndex: number) => {
    commit((draft) => {
      draft.now = arrayMove(draft.now, fromIndex, toIndex)
    })
  }

  const reorderFuture = (
    collection: 'later' | 'buy',
    fromIndex: number,
    toIndex: number,
  ) => {
    commit((draft) => {
      draft[collection] = arrayMove(draft[collection], fromIndex, toIndex)
    })
  }

  const completeFutureItem = (collection: 'later' | 'buy', item: LaterTask) => {
    commit((draft) => {
      const target = draft[collection].find((candidate) => candidate.id === item.id)
      if (target) target.done = !target.done
    })
    haptic()
  }

  const doToday = (collection: 'later' | 'buy', item: LaterTask) => {
    commitWithUndo('Moved to Today.', (draft) => {
      draft[collection] = draft[collection].filter((candidate) => candidate.id !== item.id)
      draft.now.push({
        id: item.id,
        title: item.title,
        goalId: item.goalId,
        done: false,
        notes: item.notes,
        subtasks: item.subtasks,
        day: localDateKey(),
        pinned: false,
      })
    })
  }

  const deleteFutureItem = (collection: 'later' | 'buy', item: LaterTask) => {
    commitWithUndo('Item deleted.', (draft) => {
      draft[collection] = draft[collection].filter((candidate) => candidate.id !== item.id)
    })
  }

  const saveComing = (event: FormEvent) => {
    event.preventDefault()
    if (!comingEditor?.title.trim() || !comingEditor.date) return
    commit((draft) => {
      if (comingEditor.id) {
        const target = draft.coming.find((item) => item.id === comingEditor.id)
        if (target) {
          target.title = comingEditor.title.trim()
          target.date = comingEditor.date
        }
      } else {
        draft.coming.push({ id: newId(), title: comingEditor.title.trim(), date: comingEditor.date })
      }
    })
    showToast(comingEditor.id ? 'Plan updated.' : 'Added to Coming up.')
    setComingEditor(null)
  }

  const deleteComing = (item: ComingItem) => {
    commitWithUndo('Plan deleted.', (draft) => {
      draft.coming = draft.coming.filter((candidate) => candidate.id !== item.id)
    })
  }

  const addGoal = (event: FormEvent) => {
    event.preventDefault()
    const name = newGoal.trim()
    if (!name || data.goals.length >= GOAL_CAP) return
    commit((draft) => {
      const index = draft.goals.length
      const id = newId()
      const usedColors = draft.goals.map((goal) => goal.color)
      const color = STAR_COLORS.find((candidate) => !usedColors.includes(candidate)) || STAR_COLORS[index % STAR_COLORS.length]
      const [x, y] = STAR_POSITIONS[index]
      draft.goals.push({ id, name, note: '', color, x, y })
      draft.pulled[id] = localDateKey()
    })
    setNewGoal('')
    haptic()
  }

  const updateGoal = (goalId: string, values: Partial<Pick<Goal, 'name' | 'note'>>) => {
    commit((draft) => {
      const goal = draft.goals.find((candidate) => candidate.id === goalId)
      if (goal) Object.assign(goal, values)
    })
  }

  const cycleGoalColor = (goal: Goal) => {
    commit((draft) => {
      const target = draft.goals.find((candidate) => candidate.id === goal.id)
      if (!target) return
      const index = STAR_COLORS.indexOf(target.color as (typeof STAR_COLORS)[number])
      target.color = STAR_COLORS[(index + 1 + STAR_COLORS.length) % STAR_COLORS.length]
    })
    haptic()
  }

  const askDeleteGoal = (goal: Goal) => {
    setConfirm({
      title: `Remove ${goal.name}?`,
      message: 'Existing tasks will stay, but they will no longer be linked to this goal.',
      action: 'Remove goal',
      destructive: true,
      onConfirm: () => {
        commitWithUndo('Goal removed.', (draft) => {
          draft.goals = draft.goals.filter((candidate) => candidate.id !== goal.id)
          draft.now.forEach((task) => {
            if (task.goalId === goal.id) task.goalId = null
          })
          delete draft.wins[goal.id]
          delete draft.pulled[goal.id]
          Object.keys(draft.touched).forEach((date) => {
            draft.touched[date] = draft.touched[date].filter((id) => id !== goal.id)
          })
        })
        setConfirm(null)
      },
    })
  }

  const saveReward = (event: FormEvent) => {
    event.preventDefault()
    const reward = rewardText.trim()
    if (!reward) return
    commit((draft) => { draft.rewards[localDateKey()] = reward })
    setRewardOpen(false)
    haptic()
  }

  const dismissReward = () => {
    const today = localDateKey()
    if (!Object.prototype.hasOwnProperty.call(dataRef.current.rewards, today)) {
      commit((draft) => { draft.rewards[today] = '' })
    }
    setRewardOpen(false)
  }

  const exportData = () => {
    const payload = JSON.stringify(dataRef.current, null, 2)
    const blob = new Blob([payload], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `zenith-backup-${localDateKey()}.json`
    anchor.click()
    URL.revokeObjectURL(url)
    showToast('Backup created.')
  }

  const importData = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const next = normalizedBackup(JSON.parse(await file.text()))
      setConfirm({
        title: 'Restore this backup?',
        message: 'This will replace the data currently stored on this device.',
        action: 'Restore backup',
        onConfirm: () => {
          const before = cloneData(dataRef.current)
          dataRef.current = next
          saveData(next)
          setData(next)
          setConfirm(null)
          setToast({
            id: Date.now(),
            message: 'Backup restored.',
            actionLabel: 'Undo',
            onAction: () => restore(before),
          })
        },
      })
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not read that backup.')
    }
  }

  const askReset = () => {
    setConfirm({
      title: 'Start over?',
      message: 'This clears every task, goal, plan, win, and reward stored on this device.',
      action: 'Erase everything',
      destructive: true,
      onConfirm: () => {
        const before = cloneData(dataRef.current)
        const next = emptyData()
        dataRef.current = next
        saveData(next)
        setData(next)
        setConfirm(null)
        setTab('today')
        setRewardText('')
        setRewardOpen(true)
        setToast({
          id: Date.now(),
          message: 'Zenith reset.',
          actionLabel: 'Undo',
          onAction: () => restore(before),
        })
      },
    })
  }

  const today = localDateKey()
  const now = new Date()
  const dateLine = `${DAYS[now.getDay()]}, ${MONTHS[now.getMonth()]} ${now.getDate()}`
  const touchedToday = data.touched[today] || []
  const reward = data.rewards[today]
  const upcoming = data.coming
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .filter((item) => daysFromToday(item.date) >= 0)
  const nextUp = upcoming[0]
  const selectedGoal = data.goals.find((goal) => goal.id === pullGoal)
  const detailTask = taskDetail
    ? data[taskDetail.location].find((task) => task.id === taskDetail.id)
    : undefined

  useEffect(() => {
    if (!taskDetail || detailTask) return
    closeTaskDetail()
  }, [detailTask, taskDetail])

  const changeTab = (next: TabKey) => {
    if (next === tab) return
    setTab(next)
    haptic()
  }

  return (
    <main className="app-shell">
      <div className="app-frame">
        <section className="screen-stage">
          <div key={tab} className="screen screen--enter">
            {tab === 'today' && (
              <TodayScreen
                data={data}
                tasks={data.now}
                dateLine={dateLine}
                reward={reward}
                touchedToday={touchedToday}
                selectedGoal={selectedGoal}
                pullText={pullText}
                nextUp={nextUp}
                onOpenReward={() => {
                  setRewardText(reward || '')
                  setRewardOpen(true)
                }}
                onToggle={toggleToday}
                onPin={togglePin}
                onMove={pushToFuture}
                onOpenTask={(task) => openTaskDetail('now', task.id)}
                onReorder={reorderToday}
                onDelete={deleteToday}
                onSelectGoal={(goalId) => {
                  setPullGoal(goalId)
                  setPullText('')
                }}
                onPullText={setPullText}
                onCommitPull={() => {
                  if (!selectedGoal || !addTask('today', pullText, selectedGoal.id)) return
                  setPullGoal(null)
                  setPullText('')
                  showToast(`Added for ${selectedGoal.name}.`)
                }}
                onOpenComing={() => {
                  setTab('later')
                  setLaterSection('coming')
                }}
                onFocusCapture={() => captureRef.current?.focus()}
              />
            )}

            {tab === 'later' && (
              <FutureScreen
                data={data}
                section={laterSection}
                onSection={setLaterSection}
                onToggle={completeFutureItem}
                onDoToday={doToday}
                onDelete={deleteFutureItem}
                onOpenTask={(collection, task) => openTaskDetail(collection, task.id)}
                onReorder={reorderFuture}
                onAddComing={() => setComingEditor({ title: '', date: localDateKey() })}
                onEditComing={(item) => setComingEditor({ id: item.id, title: item.title, date: item.date })}
                onDeleteComing={deleteComing}
                onFocusCapture={(bucket) => {
                  setCaptureBucket(bucket)
                  captureRef.current?.focus()
                }}
              />
            )}

            {tab === 'goals' && (
              <GoalsScreen
                data={data}
                newGoal={newGoal}
                onNewGoal={setNewGoal}
                onAddGoal={addGoal}
                onUpdateGoal={updateGoal}
                onCycleColor={cycleGoalColor}
                onDeleteGoal={askDeleteGoal}
                showDataPanel={showDataPanel}
                onToggleDataPanel={() => setShowDataPanel((value) => !value)}
                isOnline={isOnline}
                onExport={exportData}
                onImport={() => importRef.current?.click()}
                onReset={askReset}
              />
            )}
          </div>
        </section>

        <footer className="dock">
          <form className={`capture ${capture ? 'capture--has-value' : ''}`} onSubmit={submitCapture}>
            <div className="capture__field-wrap">
              <input
                ref={captureRef}
                value={capture}
                onChange={(event) => setCapture(event.target.value)}
                className="capture__field"
                placeholder={captureBucket === 'buy' ? 'Add something to buy...' : 'Capture anything...'}
                aria-label="Capture a task"
                enterKeyHint="done"
              />
                <button type="submit" className="capture__submit" aria-label="Add item" disabled={!capture.trim()}>
                  <PlusIcon />
                </button>
            </div>
            <div className="capture__buckets" aria-label="Capture destination">
              {([
                ['today', 'Today'],
                ['later', 'Later'],
                ['buy', 'Buy'],
              ] as [CaptureBucket, string][]).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`capture-chip ${captureBucket === key ? 'is-active' : ''}`}
                  onClick={() => {
                    setCaptureBucket(key)
                    captureRef.current?.focus()
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </form>

          <nav className="tabs" aria-label="Primary navigation">
            {([
              ['today', 'Today'],
              ['later', 'Later'],
              ['goals', 'Goals'],
            ] as [TabKey, string][]).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`tab ${tab === key ? 'is-active' : ''}`}
                onClick={() => changeTab(key)}
                aria-current={tab === key ? 'page' : undefined}
              >
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </footer>

        <Sheet
          open={rewardOpen}
          eyebrow="TONIGHT"
          title="What are you giving yourself?"
          onClose={dismissReward}
          className="reward-sheet"
        >
          <form onSubmit={saveReward}>
            <p className="sheet-copy">Give the moon somewhere worth rising to. Keep it small, specific, and guilt-free.</p>
            <input
              autoFocus
              value={rewardText}
              onChange={(event) => setRewardText(event.target.value)}
              className="form-field form-field--large"
              placeholder="two episodes, no guilt"
              enterKeyHint="done"
            />
            <div className="sheet-actions">
              <button className="primary-button" type="submit" disabled={!rewardText.trim()}>Set tonight</button>
              <button className="text-button" type="button" onClick={dismissReward}>Not tonight</button>
            </div>
          </form>
        </Sheet>

        {taskDetail && detailTask && (
          <TaskDetail
            key={taskDetail.id}
            task={detailTask}
            location={taskDetail.location}
            goals={data.goals}
            onClose={closeTaskDetail}
            onTitleChange={(title) => updateDetailTask((task) => { task.title = title })}
            onNotesChange={(notes) => updateDetailTask((task) => { task.notes = notes })}
            onGoalChange={updateDetailGoal}
            onLocationChange={moveDetailTask}
            onAddSubtask={addDetailSubtask}
            onToggleSubtask={toggleDetailSubtask}
            onDeleteSubtask={deleteDetailSubtask}
            onReorderSubtasks={reorderDetailSubtasks}
          />
        )}

        <Sheet
          open={!!comingEditor}
          eyebrow="COMING UP"
          title={comingEditor?.id ? 'Edit a plan' : 'Something to look forward to'}
          onClose={() => setComingEditor(null)}
        >
          {comingEditor && (
            <form onSubmit={saveComing}>
              <label className="form-label">
                <span>WHAT</span>
                <input
                  autoFocus
                  value={comingEditor.title}
                  onChange={(event) => setComingEditor({ ...comingEditor, title: event.target.value })}
                  className="form-field"
                  placeholder="Miami trip"
                />
              </label>
              <label className="form-label">
                <span>WHEN</span>
                <input
                  type="date"
                  value={comingEditor.date}
                  onChange={(event) => setComingEditor({ ...comingEditor, date: event.target.value })}
                  className="form-field"
                />
              </label>
              <button
                className="primary-button primary-button--full"
                type="submit"
                disabled={!comingEditor.title.trim() || !comingEditor.date}
              >
                {comingEditor.id ? 'Save changes' : 'Add countdown'}
              </button>
            </form>
          )}
        </Sheet>

        <Sheet open={!!confirm} eyebrow="CONFIRM" title={confirm?.title || ''} onClose={() => setConfirm(null)}>
          {confirm && (
            <div>
              <p className="sheet-copy">{confirm.message}</p>
              <div className="sheet-actions sheet-actions--stack">
                <button
                  type="button"
                  className={confirm.destructive ? 'danger-button' : 'primary-button'}
                  onClick={confirm.onConfirm}
                >
                  {confirm.action}
                </button>
                <button type="button" className="text-button" onClick={() => setConfirm(null)}>Cancel</button>
              </div>
            </div>
          )}
        </Sheet>

        <input ref={importRef} type="file" accept="application/json,.json" hidden onChange={importData} />

        {toast && (
          <div className="toast" role="status" key={toast.id}>
            <span>{toast.message}</span>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.()
                  setToast(null)
                }}
              >
                {toast.actionLabel}
              </button>
            )}
          </div>
        )}
      </div>
    </main>
  )
}

interface TodayScreenProps {
  data: ZenithData
  tasks: NowTask[]
  dateLine: string
  reward?: string
  touchedToday: string[]
  selectedGoal?: Goal
  pullText: string
  nextUp?: ComingItem
  onOpenReward: () => void
  onToggle: (task: NowTask) => void
  onPin: (task: NowTask) => void
  onMove: (task: NowTask) => void
  onOpenTask: (task: NowTask) => void
  onReorder: (fromIndex: number, toIndex: number) => void
  onDelete: (task: NowTask) => void
  onSelectGoal: (goalId: string) => void
  onPullText: (value: string) => void
  onCommitPull: () => void
  onOpenComing: () => void
  onFocusCapture: () => void
}

function TodayScreen({
  data,
  tasks,
  dateLine,
  reward,
  touchedToday,
  selectedGoal,
  pullText,
  nextUp,
  onOpenReward,
  onToggle,
  onPin,
  onMove,
  onOpenTask,
  onReorder,
  onDelete,
  onSelectGoal,
  onPullText,
  onCommitPull,
  onOpenComing,
  onFocusCapture,
}: TodayScreenProps) {
  const days = nextUp ? daysFromToday(nextUp.date) : 0
  const pullInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (selectedGoal) window.setTimeout(() => pullInputRef.current?.focus(), 30)
  }, [selectedGoal])

  return (
    <div className="today-screen">
      <Sky goals={data.goals} tasks={data.now} touched={touchedToday}
        eyebrow={dateLine} title="Today" subtitle="Small steps. A better you." />

      <button type="button" className="tonight" onClick={onOpenReward}>
        <BookIcon className="tonight__icon" />
        <span className="tonight__copy">
          <span className="eyebrow">TONIGHT</span>
          <span className={reward ? 'tonight__reward' : 'tonight__empty'}>{reward || 'Set a reward for tonight'}</span>
        </span>
        <ChevronRightIcon />
      </button>

      <div className="today-content">
        <SortableList
          items={tasks}
          className="task-list"
          onReorder={onReorder}
          renderOverlay={(task) => (
            <TodayTaskRow
              task={task}
              goal={data.goals.find((goal) => goal.id === task.goalId)}
              onToggle={() => {}}
              onPin={() => {}}
              onMove={() => {}}
              onEdit={() => {}}
              onDelete={() => {}}
            />
          )}
        >
          {(task) => (
            <TodayTaskRow
              task={task}
              goal={data.goals.find((goal) => goal.id === task.goalId)}
              onToggle={() => onToggle(task)}
              onPin={() => onPin(task)}
              onMove={() => onMove(task)}
              onEdit={() => onOpenTask(task)}
              onDelete={() => onDelete(task)}
            />
          )}
        </SortableList>

        {tasks.length === 0 && (
          <div className="empty-state empty-state--today">
            <div className="empty-orbit" aria-hidden="true"><span /></div>
            <h2>The sky is clear.</h2>
            <p>Capture what needs doing. Keep Today light enough to trust.</p>
            <button type="button" className="inline-action" onClick={onFocusCapture}>Capture your first task <ArrowRightIcon /></button>
          </div>
        )}

        <section className="pull-section">
          <div className="section-kicker">PULL FROM A GOAL</div>
          {data.goals.length ? (
            <>
              <div className="goal-chips">
                {data.goals.map((goal) => (
                  <button
                    key={goal.id}
                    type="button"
                    className={`goal-chip ${selectedGoal?.id === goal.id ? 'is-active' : ''}`}
                    style={{ '--goal-color': goal.color } as React.CSSProperties}
                    onClick={() => onSelectGoal(goal.id)}
                  >
                    <PlusIcon /> {goal.name}
                  </button>
                ))}
              </div>
              {selectedGoal && (
                <form
                  className="pull-form"
                  onSubmit={(event) => {
                    event.preventDefault()
                    onCommitPull()
                  }}
                >
                  <span className="pull-form__dot" style={{ background: selectedGoal.color }} />
                  <input
                    ref={pullInputRef}
                    value={pullText}
                    onChange={(event) => onPullText(event.target.value)}
                    placeholder={`One step for ${selectedGoal.name}`}
                    enterKeyHint="done"
                  />
                  <button type="submit" disabled={!pullText.trim()}>Add</button>
                </form>
              )}
            </>
          ) : (
            <p className="section-empty">Your goals will appear here as one-tap shortcuts.</p>
          )}
        </section>

        {nextUp && (
          <button type="button" className="next-up" onClick={onOpenComing}>
            <span className="next-up__symbol">⟡</span>
            <span className="next-up__title">{nextUp.title}</span>
            <span className="next-up__count">{days === 0 ? 'TODAY' : days === 1 ? 'IN 1 DAY' : `IN ${days} DAYS`}</span>
            <ChevronRightIcon />
          </button>
        )}
      </div>
    </div>
  )
}

interface FutureScreenProps {
  data: ZenithData
  section: LaterSection
  onSection: (section: LaterSection) => void
  onToggle: (collection: 'later' | 'buy', item: LaterTask) => void
  onDoToday: (collection: 'later' | 'buy', item: LaterTask) => void
  onDelete: (collection: 'later' | 'buy', item: LaterTask) => void
  onOpenTask: (collection: 'later' | 'buy', item: LaterTask) => void
  onReorder: (collection: 'later' | 'buy', fromIndex: number, toIndex: number) => void
  onAddComing: () => void
  onEditComing: (item: ComingItem) => void
  onDeleteComing: (item: ComingItem) => void
  onFocusCapture: (bucket: CaptureBucket) => void
}

function FutureScreen({
  data,
  section,
  onSection,
  onToggle,
  onDoToday,
  onDelete,
  onOpenTask,
  onReorder,
  onAddComing,
  onEditComing,
  onDeleteComing,
  onFocusCapture,
}: FutureScreenProps) {
  const collection = section === 'buy' ? 'buy' : 'later'
  const list = data[collection]
  const coming = data.coming.slice().sort((a, b) => a.date.localeCompare(b.date))

  return (
    <div className="page-screen">
      <Sky variant="later" goals={data.goals} eyebrow="OPEN HORIZON" title="Later"
        subtitle="Everything that matters, just not right now." />

      <div className="segmented" role="tablist" aria-label="Later sections">
        {([
          ['todo', 'To Do'],
          ['buy', 'To Buy'],
          ['coming', 'Coming Up'],
        ] as [LaterSection, string][]).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={section === key}
            className={section === key ? 'is-active' : ''}
            onClick={() => onSection(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <div key={section} className="future-content section--enter">
        {section !== 'coming' && (
          <>
            <SortableList
              items={list}
              className="future-list"
              onReorder={(fromIndex, toIndex) => onReorder(collection, fromIndex, toIndex)}
              renderOverlay={(item) => (
                <FutureTaskRow
                  task={item}
                  onToggle={() => {}}
                  onOpen={() => {}}
                  onDoToday={() => {}}
                  onDelete={() => {}}
                />
              )}
            >
              {(item) => (
                <FutureTaskRow
                  task={item}
                  onToggle={() => onToggle(collection, item)}
                  onOpen={() => onOpenTask(collection, item)}
                  onDoToday={() => onDoToday(collection, item)}
                  onDelete={() => onDelete(collection, item)}
                />
              )}
            </SortableList>
            {list.length === 0 && (
              <div className="empty-state empty-state--section">
                <h2>{section === 'buy' ? 'Nothing to pick up.' : 'Nothing waiting.'}</h2>
                <p>{section === 'buy' ? 'The next time you’re at a store, this is the list you open.' : 'Everything you’re not doing yet lands here. Punt freely—that’s the point.'}</p>
                <button type="button" className="inline-action" onClick={() => onFocusCapture(section === 'buy' ? 'buy' : 'later')}>
                  Add something <PlusIcon />
                </button>
              </div>
            )}
          </>
        )}

        {section === 'coming' && (
          <>
            <div className="coming-list">
              {coming.map((item) => {
                const count = daysFromToday(item.date)
                const past = count < 0
                const parsed = item.date.split('-').map(Number)
                return (
                  <article key={item.id} className={`coming-row ${past ? 'coming-row--past' : ''}`}>
                    <button type="button" className="countdown-tile" onClick={() => onEditComing(item)}>
                      <span>{Math.abs(count)}</span>
                      <small>{past ? (Math.abs(count) === 1 ? 'DAY AGO' : 'DAYS AGO') : count === 0 ? 'TODAY' : count === 1 ? 'DAY' : 'DAYS'}</small>
                    </button>
                    <button type="button" className="coming-copy" onClick={() => onEditComing(item)}>
                      <strong>{item.title}</strong>
                      <span>{MONTHS[parsed[1] - 1]} {parsed[2]} · {parsed[0]}</span>
                    </button>
                    <button type="button" className="row-delete" onClick={() => onDeleteComing(item)} aria-label="Delete">
                      <TrashIcon />
                    </button>
                  </article>
                )
              })}
            </div>
            <button type="button" className="add-countdown" onClick={onAddComing}>
              <CalendarIcon />
              <span><strong>Add something to look forward to</strong><small>Trip, event, deadline, anything with a date</small></span>
              <PlusIcon />
            </button>
            {coming.length === 0 && (
              <div className="empty-state empty-state--section empty-state--coming">
                <h2>Nothing on the horizon.</h2>
                <p>Trips, hangouts, and anything worth counting down to belong here.</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

interface GoalsScreenProps {
  data: ZenithData
  newGoal: string
  onNewGoal: (value: string) => void
  onAddGoal: (event: FormEvent) => void
  onUpdateGoal: (goalId: string, values: Partial<Pick<Goal, 'name' | 'note'>>) => void
  onCycleColor: (goal: Goal) => void
  onDeleteGoal: (goal: Goal) => void
  showDataPanel: boolean
  onToggleDataPanel: () => void
  isOnline: boolean
  onExport: () => void
  onImport: () => void
  onReset: () => void
}

function GoalsScreen({
  data,
  newGoal,
  onNewGoal,
  onAddGoal,
  onUpdateGoal,
  onCycleColor,
  onDeleteGoal,
  showDataPanel,
  onToggleDataPanel,
  isOnline,
  onExport,
  onImport,
  onReset,
}: GoalsScreenProps) {
  const today = localDateKey()

  return (
    <div className="page-screen goals-screen">
      <Sky variant="goals" goals={data.goals} eyebrow="YOUR CONSTELLATION" title="Goals"
        subtitle={`${data.goals.length} of ${GOAL_CAP} stars · Each one is a direction, not a deadline.`} />

      {data.goals.length === 0 && (
        <div className="empty-state goals-empty">
          <div className="empty-stars" aria-hidden="true"><span>✦</span><span>·</span><span>✦</span></div>
          <h2>Give your sky a few stars.</h2>
          <p>Add the parts of your life you want to keep moving. Three to five is plenty.</p>
        </div>
      )}

      <div className="goal-cards">
        {data.goals.map((goal) => {
          const pulled = data.pulled[goal.id]
          const darkDays = pulled ? Math.max(0, -daysFromToday(pulled)) : null
          const isDark = darkDays !== null && darkDays >= 7
          const isLit = (data.touched[today] || []).includes(goal.id) || data.now.some((task) => task.done && task.goalId === goal.id)
          return (
            <article key={goal.id} className="goal-card" style={{ '--goal-color': goal.color } as React.CSSProperties}>
              <div className="goal-card__top">
                <button type="button" className={`goal-star ${isLit ? 'is-lit' : ''}`} onClick={() => onCycleColor(goal)} aria-label={`Change ${goal.name} color`}>
                  <StarIcon />
                </button>
                <input
                  className="goal-name"
                  value={goal.name}
                  onChange={(event) => onUpdateGoal(goal.id, { name: event.target.value })}
                  aria-label="Goal name"
                />
                <RowActions label={`Actions for ${goal.name}`}>
                  <button type="button" onClick={() => onCycleColor(goal)}><StarIcon /> Change star color</button>
                  <button type="button" className="task-action--delete" onClick={() => onDeleteGoal(goal)}><TrashIcon /> Delete goal</button>
                </RowActions>
              </div>
              <textarea
                className="goal-note"
                value={goal.note}
                rows={1}
                onChange={(event) => onUpdateGoal(goal.id, { note: event.target.value })}
                placeholder="Why it matters / what done looks like"
                aria-label={`Why ${goal.name} matters`}
              />
              <div className="goal-readout">
                <span>{data.wins[goal.id] || 0} DONE</span>
                {isDark && <span className="goal-readout__dark">DARK · {darkDays} DAYS</span>}
              </div>
            </article>
          )
        })}
      </div>

      {data.goals.length < GOAL_CAP ? (
        <form className="add-goal" onSubmit={onAddGoal}>
          <span>✦</span>
          <input value={newGoal} onChange={(event) => onNewGoal(event.target.value)} placeholder="New goal" aria-label="New goal" />
          <button type="submit" disabled={!newGoal.trim()}>Add</button>
        </form>
      ) : (
        <p className="goal-cap">Six stars is the cap. More than that and the sky stops telling you anything.</p>
      )}

      <section className={`data-panel ${showDataPanel ? 'is-open' : ''}`}>
        <button type="button" className="data-panel__toggle" onClick={onToggleDataPanel} aria-expanded={showDataPanel}>
          <span className="data-panel__status"><span className={isOnline ? 'is-online' : 'is-offline'} /><SignalIcon /></span>
          <span><strong>App & data</strong><small>{isOnline ? 'Saved locally · Offline ready' : 'Offline · Changes saved locally'}</small></span>
          <ChevronRightIcon />
        </button>
        {showDataPanel && (
          <div className="data-panel__body section--enter">
            <p>Zenith stores everything only on this device. Export a backup before clearing browser data or moving phones.</p>
            <div className="data-actions">
              <button type="button" onClick={onExport}><DownloadIcon /> Export backup</button>
              <button type="button" onClick={onImport}><UploadIcon /> Restore backup</button>
            </div>
            <button type="button" className="reset-link" onClick={onReset}>Erase all Zenith data</button>
          </div>
        )}
      </section>
    </div>
  )
}

export default App
