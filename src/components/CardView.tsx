import { memo, useEffect, useRef } from 'react'
import type { Card } from '../state/types'

type Props = {
  card: Card
  index: number
  top: number
  focused: boolean
  onFocus: (index: number) => void
  onOpen: (id: string) => void
}

export const CARD_HEIGHT = 64
export const ITEM_HEIGHT = 72 // карточка + отступ

export const CardView = memo(function CardView({ card, index, top, focused, onFocus, onOpen }: Props) {
  const ref = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (focused && document.activeElement !== ref.current) ref.current?.focus()
  }, [focused])

  return (
    <button
      ref={ref}
      className="card"
      style={{ top, height: CARD_HEIGHT }}
      draggable
      data-testid={`card-${card.id}`}
      tabIndex={focused ? 0 : -1}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', card.id)
        e.dataTransfer.effectAllowed = 'move'
      }}
      onFocus={() => onFocus(index)}
      onClick={() => onOpen(card.id)}
    >
      <span className="card-title">{card.title}</span>
      <span className="tags">
        {card.tags.map((tag) => (
          <span key={tag} className="tag">#{tag}</span>
        ))}
      </span>
    </button>
  )
})
