import { useEffect, useRef, useState } from 'react'
import type { Card, Column } from '../state/types'
import { CardView, ITEM_HEIGHT } from './CardView'
import { EditableTitle } from './EditableTitle'

const OVERSCAN = 5

type Props = {
  column: Column
  cards: Card[] // карточки после фильтра
  columnIndex: number
  focusIndex: number | null
  onFocusCard: (columnIndex: number, index: number) => void
  onOpenCard: (id: string) => void
  onAddCard: (columnId: string) => void
  onRename: (id: string, title: string) => void
  onDelete: (id: string) => void
  onDropCard: (cardId: string, columnId: string, index: number) => void
}

export function ColumnView(props: Props) {
  const { column, cards, columnIndex, focusIndex } = props
  const listRef = useRef<HTMLDivElement>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const [viewHeight, setViewHeight] = useState(500)
  const [dropIndex, setDropIndex] = useState<number | null>(null)

  useEffect(() => {
    const el = listRef.current!
    const update = () => setViewHeight(el.clientHeight || 500)
    update()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // при навигации стрелками прокручиваем список к нужной карточке
  useEffect(() => {
    const el = listRef.current
    if (focusIndex === null || !el) return
    const top = focusIndex * ITEM_HEIGHT
    if (top < el.scrollTop) el.scrollTop = top
    else if (top + ITEM_HEIGHT > el.scrollTop + viewHeight) el.scrollTop = top + ITEM_HEIGHT - viewHeight
    setScrollTop(el.scrollTop)
  }, [focusIndex, viewHeight])

  // виртуализация: рендерим только видимые карточки
  const start = Math.max(0, Math.floor(scrollTop / ITEM_HEIGHT) - OVERSCAN)
  const end = Math.min(cards.length, Math.ceil((scrollTop + viewHeight) / ITEM_HEIGHT) + OVERSCAN)
  const visible = cards.slice(start, end)

  function indexFromEvent(e: React.DragEvent) {
    const rect = listRef.current!.getBoundingClientRect()
    const y = (e.clientY || 0) - rect.top + listRef.current!.scrollTop // в jsdom у DragEvent нет clientY
    return Math.max(0, Math.min(cards.length, Math.round(y / ITEM_HEIGHT)))
  }

  // индекс среди отфильтрованных → индекс в полном списке колонки
  function realIndex(index: number) {
    if (index < cards.length) return column.cardIds.indexOf(cards[index].id)
    if (cards.length) return column.cardIds.indexOf(cards[cards.length - 1].id) + 1
    return column.cardIds.length
  }

  return (
    <section className="column" aria-label={`Колонка ${column.title}`}>
      <header className="column-header">
        <EditableTitle value={column.title} label={column.title} onSave={(t) => props.onRename(column.id, t)} />
        <span className="count">{cards.length}</span>
        <button className="icon" aria-label={`Удалить колонку ${column.title}`} onClick={() => props.onDelete(column.id)}>
          🗑
        </button>
      </header>

      <div
        ref={listRef}
        className="card-list"
        data-testid={`list-${column.id}`}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
        onDragOver={(e) => {
          e.preventDefault()
          e.dataTransfer.dropEffect = 'move'
          setDropIndex(indexFromEvent(e))
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setDropIndex(null)
        }}
        onDrop={(e) => {
          e.preventDefault()
          const cardId = e.dataTransfer.getData('text/plain')
          const index = indexFromEvent(e)
          setDropIndex(null)
          if (cardId) props.onDropCard(cardId, column.id, realIndex(index))
        }}
      >
        <div style={{ height: Math.max(cards.length * ITEM_HEIGHT, 40), position: 'relative' }}>
          {visible.map((card, i) => (
            <CardView
              key={card.id}
              card={card}
              index={start + i}
              top={(start + i) * ITEM_HEIGHT}
              focused={focusIndex === start + i}
              onFocus={(index) => props.onFocusCard(columnIndex, index)}
              onOpen={props.onOpenCard}
            />
          ))}
          {dropIndex !== null && <div className="drop-line" style={{ top: dropIndex * ITEM_HEIGHT - 5 }} />}
        </div>
      </div>

      <button className="add-card" onClick={() => props.onAddCard(column.id)}>+ Карточка</button>
    </section>
  )
}
