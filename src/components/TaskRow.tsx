import type { Goal, LaterTask, NowTask } from '../types'
import { ArrowRightIcon, CheckIcon, EditIcon, TrashIcon } from './Icons'
import { DragHandle } from './SortableList'
import { RowActions } from './RowActions'

interface TodayTaskRowProps {
  task: NowTask
  goal?: Goal
  onToggle: () => void
  onPin: () => void
  onMove: () => void
  onEdit: () => void
  onDelete: () => void
}

export function TodayTaskRow({
  task,
  goal,
  onToggle,
  onPin,
  onMove,
  onEdit,
  onDelete,
}: TodayTaskRowProps) {
  return (
    <article className={`task-row ${task.done ? 'task-row--done' : ''} ${task.pinned ? 'task-row--pinned' : ''}`}>
      <button
        type="button"
        className="task-check"
        onClick={onToggle}
        aria-label={task.done ? `Mark ${task.title} incomplete` : `Complete ${task.title}`}
      >
        {task.done && <CheckIcon />}
      </button>

      <button type="button" className="task-copy" onClick={onEdit} aria-label={`Open details for ${task.title}`}>
        <span className="task-title">{task.pinned && <span className="task-pin" aria-label="The one thing">◆ </span>}{task.title}</span>
        {(goal || task.subtasks.length > 0) && (
          <span className="task-meta">
            {goal && (
              <span className="goal-tag">
                <span className="goal-tag__dot" style={{ background: goal.color }} />
                <span className="goal-tag__name">{goal.name}</span>
              </span>
            )}
            {task.subtasks.length > 0 && (
              <span className="task-progress">
                {task.subtasks.filter((subtask) => subtask.done).length}/{task.subtasks.length}
              </span>
            )}
          </span>
        )}
      </button>

      <div className="task-actions">
        <DragHandle label={`Reorder ${task.title}`} />
        <RowActions label={`Actions for ${task.title}`}>
        <button type="button" onClick={onEdit}><EditIcon /> Task details</button>
        <button
          type="button"
          className={`task-action task-action--pin ${task.pinned ? 'is-active' : ''}`}
          onClick={onPin}
          aria-label={task.pinned ? 'Unpin the one thing' : 'Make this the one thing'}
          title="The one thing"
        >
          <span>◆</span> {task.pinned ? 'Unpin the one thing' : 'Make this the one thing'}
        </button>
        <button type="button" className="task-action" onClick={onMove} aria-label="Push to Later" title="Push to Later">
          <ArrowRightIcon /> Move to Later
        </button>
        <button type="button" className="task-action task-action--delete" onClick={onDelete} aria-label="Delete task" title="Delete">
          <TrashIcon /> Delete task
        </button>
        </RowActions>
      </div>

      <span className="task-row__edit-hint" aria-hidden="true"><EditIcon /></span>
    </article>
  )
}

interface FutureTaskRowProps {
  task: LaterTask
  onToggle: () => void
  onOpen: () => void
  onDoToday: () => void
  onDelete: () => void
}

export function FutureTaskRow({
  task,
  onToggle,
  onOpen,
  onDoToday,
  onDelete,
}: FutureTaskRowProps) {
  return (
    <article className={`future-row ${task.done ? 'future-row--done' : ''}`}>
      <button
        type="button"
        className="future-check"
        onClick={onToggle}
        aria-label={task.done ? `Mark ${task.title} incomplete` : `Complete ${task.title}`}
      >
        {task.done && <CheckIcon />}
      </button>
      <button type="button" className="future-row__title" onClick={onOpen} aria-label={`Open details for ${task.title}`}>
        <span className="future-row__title-text">{task.title}</span>
        {task.subtasks.length > 0 && (
          <span className="task-progress">
            {task.subtasks.filter((subtask) => subtask.done).length}/{task.subtasks.length}
          </span>
        )}
      </button>
      <button type="button" className="do-today" onClick={onDoToday}>Do today</button>
      <DragHandle label={`Reorder ${task.title}`} />
      <RowActions label={`Actions for ${task.title}`}>
        <button type="button" onClick={onOpen}><EditIcon /> Task details</button>
        <button type="button" className="task-action--delete" onClick={onDelete}><TrashIcon /> Delete task</button>
      </RowActions>
    </article>
  )
}
