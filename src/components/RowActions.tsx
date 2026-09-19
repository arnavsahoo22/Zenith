import { useId, useRef, type ReactNode } from 'react'
import { MoreIcon } from './Icons'

/** Native top-layer popovers stay clear of the scrolling, sortable lists. */
export function RowActions({ label, children }: { label: string; children: ReactNode }) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)

  const positionPanel = () => {
    if (!trigger.current || !panel.current) return
    const anchor = trigger.current.getBoundingClientRect()
    const menu = panel.current.getBoundingClientRect()
    panel.current.style.left = `${Math.max(12, Math.min(anchor.right - menu.width, window.innerWidth - menu.width - 12))}px`
    panel.current.style.top = `${Math.max(12, Math.min(anchor.bottom + 4, window.innerHeight - menu.height - 12))}px`
  }

  return (
    <>
      <button ref={trigger} type="button" className="row-more" popoverTarget={id} aria-label={label}>
        <MoreIcon />
      </button>
      <div ref={panel} id={id} popover="auto" className="row-popover" aria-label={label}
        onToggle={(event) => { if (event.newState === 'open') positionPanel() }}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest('button')) panel.current?.hidePopover()
        }}>
        {children}
      </div>
    </>
  )
}
