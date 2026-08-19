import { useState, type FormEvent } from 'react'
import type { Goal, LaterTask, NowTask, Subtask, TaskLocation } from '../types'
import { CheckIcon, PlusIcon, TrashIcon } from './Icons'
import { DragHandle, SortableList } from './SortableList'
import { Sheet } from './Sheet'

interface SubtaskRowProps {
  subtask: Subtask
  onToggle: () => void
  onDelete: () => void
}

function SubtaskRow({ subtask, onToggle, onDelete }: SubtaskRowProps) {
  return (
    <div className={`subtask-row ${subtask.done ? 'subtask-row--done' : ''}`}>
      <button
        type="button"
        className="subtask-check"
        onClick={onToggle}
        aria-label={subtask.done ? `Mark ${subtask.title} incomplete` : `Complete ${subtask.title}`}
      >
        {subtask.done && <CheckIcon />}
      </button>
      <span className="subtask-title">{subtask.title}</span>
      <DragHandle label={`Reorder ${subtask.title}`} />
      <button type="button" className="row-delete" onClick={onDelete} aria-label={`Delete ${subtask.title}`}>
        <TrashIcon />
      </button>
    </div>
  )
}

interface TaskDetailProps {
  task: NowTask | LaterTask
  location: TaskLocation
  goals: Goal[]
  onClose: () => void
  onTitleChange: (value: string) => void
  onNotesChange: (value: string) => void
  onGoalChange: (goalId: string | null) => void
  onLocationChange: (location: TaskLocation) => void
  onAddSubtask: (title: string) => void
  onToggleSubtask: (subtaskId: string) => void
  onDeleteSubtask: (subtaskId: string) => void
  onReorderSubtasks: (fromIndex: number, toIndex: number) => void
}

const LOCATIONS: Array<[TaskLocation, string]> = [
  ['now', 'Today'],
  ['later', 'Future'],
  ['buy', 'To buy'],
]

export function TaskDetail({
  task,
  location,
  goals,
  onClose,
  onTitleChange,
  onNotesChange,
  onGoalChange,
  onLocationChange,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
  onReorderSubtasks,
}: TaskDetailProps) {
  const [newSubtask, setNewSubtask] = useState('')
  const completedSubtasks = task.subtasks.filter((subtask) => subtask.done).length

  const submitSubtask = (event: FormEvent) => {
    event.preventDefault()
    const title = newSubtask.trim()
    if (!title) return
    onAddSubtask(title)
    setNewSubtask('')
  }

  return (
    <Sheet
      open
      eyebrow={LOCATIONS.find(([key]) => key === location)?.[1].toUpperCase()}
      title="Task details"
      onClose={onClose}
      className="task-detail-sheet"
      responsive
      swipeToDismiss
    >
      <label className="detail-field">
        <span className="field-label">TITLE</span>
        <input
          className="form-field form-field--large task-detail__title"
          value={task.title}
          onChange={(event) => onTitleChange(event.target.value)}
          aria-label="Task title"
        />
      </label>

      <label className="detail-field">
        <span className="field-label">NOTES</span>
        <textarea
          className="form-field task-detail__notes"
          value={task.notes}
          onChange={(event) => onNotesChange(event.target.value)}
          placeholder="Add notes"
          aria-label="Task notes"
        />
      </label>

      <div className="detail-field">
        <div className="field-label">LIST</div>
        <div className="choice-chips">
          {LOCATIONS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`choice-chip ${location === key ? 'is-active' : ''}`}
              onClick={() => onLocationChange(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="detail-field">
        <div className="field-label">GOAL</div>
        <div className="choice-chips">
          <button
            type="button"
            className={`choice-chip ${task.goalId === null ? 'is-active' : ''}`}
            onClick={() => onGoalChange(null)}
          >
            None
          </button>
          {goals.map((goal) => (
            <button
              key={goal.id}
              type="button"
              className={`choice-chip ${task.goalId === goal.id ? 'is-active' : ''}`}
              style={{ '--goal-color': goal.color } as React.CSSProperties}
              onClick={() => onGoalChange(goal.id)}
            >
              <span className="goal-tag__dot" style={{ background: goal.color }} />
              {goal.name}
            </button>
          ))}
        </div>
      </div>

      <section className="detail-subtasks">
        <div className="detail-subtasks__header">
          <div className="field-label">SUBTASKS</div>
          {task.subtasks.length > 0 && <span>{completedSubtasks}/{task.subtasks.length}</span>}
        </div>

        {task.subtasks.length > 0 && (
          <SortableList
            items={task.subtasks}
            className="subtask-list"
            onReorder={onReorderSubtasks}
            renderOverlay={(subtask) => (
              <SubtaskRow subtask={subtask} onToggle={() => {}} onDelete={() => {}} />
            )}
          >
            {(subtask) => (
              <SubtaskRow
                subtask={subtask}
                onToggle={() => onToggleSubtask(subtask.id)}
                onDelete={() => onDeleteSubtask(subtask.id)}
              />
            )}
          </SortableList>
        )}

        <form className="add-subtask" onSubmit={submitSubtask}>
          <PlusIcon />
          <input
            value={newSubtask}
            onChange={(event) => setNewSubtask(event.target.value)}
            placeholder="Add a subtask"
            aria-label="New subtask"
            enterKeyHint="done"
          />
          <button type="submit" disabled={!newSubtask.trim()}>Add</button>
        </form>
      </section>
    </Sheet>
  )
}
