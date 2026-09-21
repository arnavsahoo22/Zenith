import { useEffect, useRef, useState, type RefObject } from 'react'

interface InlineAddRowProps {
  variant: 'today' | 'later' | 'buy'
  onAdd: (title: string) => boolean
  inputRef: RefObject<HTMLInputElement | null>
}

export function InlineAddRow({ variant, onAdd, inputRef }: InlineAddRowProps) {
  const [text, setText] = useState('')
  const draftRef = useRef('')
  const rowRef = useRef<HTMLDivElement>(null)
  const placeholder = variant === 'buy' ? 'Add an item…' : 'Add a task…'

  const reveal = () => {
    if (document.activeElement === inputRef.current) {
      const viewport = window.visualViewport
      const shell = rowRef.current?.closest<HTMLElement>('.app-shell')
      if (viewport && shell) {
        const keyboardOpen = viewport.scale === 1 && window.innerHeight - viewport.height > 80
        shell.classList.toggle('app-shell--keyboard', keyboardOpen)
        if (keyboardOpen) shell.style.setProperty('--keyboard-height', `${viewport.height}px`)
        else shell.style.removeProperty('--keyboard-height')
      }
      inputRef.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    }
  }

  useEffect(() => {
    const viewport = window.visualViewport
    const shell = rowRef.current?.closest<HTMLElement>('.app-shell')
    viewport?.addEventListener('resize', reveal)
    viewport?.addEventListener('scroll', reveal)
    return () => {
      viewport?.removeEventListener('resize', reveal)
      viewport?.removeEventListener('scroll', reveal)
      shell?.classList.remove('app-shell--keyboard')
      shell?.style.removeProperty('--keyboard-height')
    }
  }, [inputRef])

  const commit = () => {
    const title = draftRef.current.trim()
    if (title && !onAdd(title)) return
    draftRef.current = ''
    setText('')
    requestAnimationFrame(reveal)
  }

  return (
    <div
      ref={rowRef}
      className={`${variant === 'today' ? 'task-row' : 'future-row'} inline-add-row`}
      onClick={() => inputRef.current?.focus()}
    >
      <span className={variant === 'today' ? 'task-check' : 'future-check'} aria-hidden="true" />
      <input
        ref={inputRef}
        value={text}
        placeholder={placeholder}
        aria-label={variant === 'buy' ? 'Add an item to To Buy' : `Add a task to ${variant === 'today' ? 'Today' : 'Later'}`}
        enterKeyHint="enter"
        autoComplete="off"
        onChange={(event) => {
          draftRef.current = event.target.value
          setText(event.target.value)
        }}
        onFocus={() => requestAnimationFrame(reveal)}
        onBlur={() => {
          commit()
          const shell = rowRef.current?.closest<HTMLElement>('.app-shell')
          shell?.classList.remove('app-shell--keyboard')
          shell?.style.removeProperty('--keyboard-height')
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
          event.preventDefault()
          commit()
        }}
      />
    </div>
  )
}
