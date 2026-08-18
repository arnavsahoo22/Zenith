import type { Goal, NowTask } from '../types'
import { ArrowRightIcon, CheckIcon, EditIcon, TrashIcon } from './Icons'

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
        className={`task-check ${task.pinned ? 'task-check--diamond' : ''}`}
        onClick={onToggle}
        aria-label={task.done ? `Mark ${task.title} incomplete` : `Complete ${task.title}`}
      >
        {task.done && !task.pinned && <CheckIcon />}
      </button>

      <button type="button" className="task-copy" onClick={onEdit} aria-label={`Edit ${task.title}`}>
        <span className="task-title">{task.title}</span>
        {goal && (
          <span className="goal-tag">
            <span className="goal-tag__dot" style={{ background: goal.color }} />
            {goal.name}
          </span>
        )}
      </button>

      <div className="task-actions">
        <button
          type="button"
          className={`task-action task-action--pin ${task.pinned ? 'is-active' : ''}`}
          onClick={onPin}
          aria-label={task.pinned ? 'Unpin the one thing' : 'Make this the one thing'}
          title="The one thing"
        >
          <span>◆</span>
        </button>
        <button type="button" className="task-action" onClick={onMove} aria-label="Push to Future" title="Push to Future">
          <ArrowRightIcon />
        </button>
        <button type="button" className="task-action task-action--delete" onClick={onDelete} aria-label="Delete task" title="Delete">
          <TrashIcon />
        </button>
      </div>

      <span className="task-row__edit-hint" aria-hidden="true"><EditIcon /></span>
    </article>
  )
}
