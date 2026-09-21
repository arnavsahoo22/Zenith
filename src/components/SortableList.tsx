import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { createPortal } from 'react-dom'
import {
  createContext,
  useContext,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react'

interface SortableItemContextValue {
  attributes: ReturnType<typeof useSortable>['attributes']
  listeners: ReturnType<typeof useSortable>['listeners']
  setActivatorNodeRef: ReturnType<typeof useSortable>['setActivatorNodeRef']
}

const SortableItemContext = createContext<SortableItemContextValue | null>(null)

const DROP_ANIMATION = {
  duration: 200,
  easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
}

interface DragHandleProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
}

export function DragHandle({ label, className = '', ...props }: DragHandleProps) {
  const sortable = useContext(SortableItemContext)

  return (
    <button
      type="button"
      ref={sortable?.setActivatorNodeRef}
      className={`drag-handle ${className}`.trim()}
      aria-label={label}
      {...sortable?.attributes}
      {...sortable?.listeners}
      {...props}
    >
      <span aria-hidden="true"><i /><i /><i /><i /><i /><i /></span>
    </button>
  )
}

interface SortableItemProps<T> {
  item: T & { id: string }
  dropPosition: 'before' | 'after' | null
  children: (item: T) => ReactNode
}

function SortableItem<T>({ item, dropPosition, children }: SortableItemProps<T>) {
  const sortable = useSortable({ id: item.id })
  const style = {
    transform: CSS.Transform.toString(sortable.transform),
    transition: sortable.transition,
  }
  const classes = [
    'sortable-item',
    sortable.isDragging ? 'sortable-item--dragging' : '',
    dropPosition ? `sortable-item--drop-${dropPosition}` : '',
  ].filter(Boolean).join(' ')

  return (
    <SortableItemContext.Provider value={sortable}>
      <div ref={sortable.setNodeRef} className={classes} style={style}>
        {children(item)}
      </div>
    </SortableItemContext.Provider>
  )
}

interface SortableListProps<T extends { id: string }> {
  items: T[]
  className: string
  onReorder: (fromIndex: number, toIndex: number) => void
  children: (item: T) => ReactNode
  renderOverlay: (item: T) => ReactNode
  footer?: ReactNode
}

function haptic() {
  if ('vibrate' in navigator) navigator.vibrate(10)
}

export function SortableList<T extends { id: string }>({
  items,
  className,
  onReorder,
  children,
  renderOverlay,
  footer,
}: SortableListProps<T>) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const activeIndex = activeId ? items.findIndex((item) => item.id === activeId) : -1
  const overIndex = overId ? items.findIndex((item) => item.id === overId) : -1
  const activeItem = activeId ? items.find((item) => item.id === activeId) : undefined

  const handleDragStart = ({ active }: DragStartEvent) => {
    setActiveId(String(active.id))
    setOverId(String(active.id))
    haptic()
  }

  const handleDragOver = ({ over }: DragOverEvent) => {
    setOverId(over ? String(over.id) : null)
  }

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null)
    setOverId(null)
    if (over && active.id !== over.id) {
      const fromIndex = items.findIndex((item) => item.id === active.id)
      const toIndex = items.findIndex((item) => item.id === over.id)
      if (fromIndex >= 0 && toIndex >= 0) onReorder(fromIndex, toIndex)
    }
    haptic()
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      autoScroll={{
        threshold: { x: 0.08, y: 0.2 },
        acceleration: 12,
        interval: 5,
        layoutShiftCompensation: { x: false, y: true },
      }}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragCancel={() => {
        setActiveId(null)
        setOverId(null)
      }}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
        <div className={className}>
          {items.map((item, index) => {
            const dropPosition = item.id === overId && item.id !== activeId
              ? (activeIndex < index ? 'after' : 'before')
              : null
            return (
              <SortableItem key={item.id} item={item} dropPosition={dropPosition}>
                {children}
              </SortableItem>
            )
          })}
          {footer}
        </div>
      </SortableContext>
      {typeof document !== 'undefined' && createPortal(
        <DragOverlay adjustScale={false} dropAnimation={DROP_ANIMATION}>
          {activeItem ? <div className="sortable-overlay" aria-hidden="true">{renderOverlay(activeItem)}</div> : null}
        </DragOverlay>,
        document.body,
      )}
    </DndContext>
  )
}
