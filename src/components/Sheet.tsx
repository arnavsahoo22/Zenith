import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { CloseIcon } from './Icons'

interface SheetProps {
  open: boolean
  title: string
  eyebrow?: string
  onClose: () => void
  children: ReactNode
  className?: string
  responsive?: boolean
  swipeToDismiss?: boolean
}

export function Sheet({
  open,
  title,
  eyebrow,
  onClose,
  children,
  className = '',
  responsive = false,
  swipeToDismiss = false,
}: SheetProps) {
  const titleId = useRef(`sheet-${Math.random().toString(36).slice(2)}`)
  const dragStart = useRef<number | null>(null)
  const [dragOffset, setDragOffset] = useState(0)
  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  useEffect(() => {
    if (!open) {
      dragStart.current = null
      setDragOffset(0)
      setIsDragging(false)
    }
  }, [open])

  const startSwipe = (event: PointerEvent<HTMLDivElement>) => {
    if (!swipeToDismiss) return
    dragStart.current = event.clientY
    setIsDragging(true)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const moveSwipe = (event: PointerEvent<HTMLDivElement>) => {
    if (dragStart.current === null) return
    setDragOffset(Math.max(0, event.clientY - dragStart.current))
  }

  const endSwipe = (event: PointerEvent<HTMLDivElement>) => {
    if (dragStart.current === null) return
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    const shouldClose = Math.max(0, event.clientY - dragStart.current) > 72
    dragStart.current = null
    setIsDragging(false)
    setDragOffset(0)
    if (shouldClose) onClose()
  }

  if (!open) return null

  return (
    <div className={`sheet-layer ${responsive ? 'sheet-layer--responsive' : ''}`} role="presentation">
      <button className="sheet-backdrop" aria-label="Close" onClick={onClose} />
      <section
        className={`sheet ${className} ${isDragging ? 'sheet--dragging' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId.current}
        style={dragOffset ? { transform: `translateY(${dragOffset}px)` } : undefined}
      >
        <div
          className={`sheet__handle ${swipeToDismiss ? 'sheet__handle--swipeable' : ''}`}
          onPointerDown={startSwipe}
          onPointerMove={moveSwipe}
          onPointerUp={endSwipe}
          onPointerCancel={endSwipe}
        />
        <header className="sheet__header">
          <div>
            {eyebrow && <div className="eyebrow sheet__eyebrow">{eyebrow}</div>}
            <h2 id={titleId.current}>{title}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
            <CloseIcon />
          </button>
        </header>
        {children}
      </section>
    </div>
  )
}
