import { useEffect, useRef, type ReactNode } from 'react'
import { CloseIcon } from './Icons'

interface SheetProps {
  open: boolean
  title: string
  eyebrow?: string
  onClose: () => void
  children: ReactNode
  className?: string
}

export function Sheet({ open, title, eyebrow, onClose, children, className = '' }: SheetProps) {
  const titleId = useRef(`sheet-${Math.random().toString(36).slice(2)}`)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="sheet-layer" role="presentation">
      <button className="sheet-backdrop" aria-label="Close" onClick={onClose} />
      <section className={`sheet ${className}`} role="dialog" aria-modal="true" aria-labelledby={titleId.current}>
        <div className="sheet__handle" />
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
