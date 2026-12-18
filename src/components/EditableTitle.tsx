import { useState } from 'react'

type Props = { value: string; onSave: (value: string) => void; label: string }

// Название, которое по кнопке превращается в поле ввода
export function EditableTitle({ value, onSave, label }: Props) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(value)

  if (!editing) {
    return (
      <span className="title-row">
        <span className="title-text">{value}</span>
        <button className="icon" aria-label={`Переименовать: ${label}`} onClick={() => { setText(value); setEditing(true) }}>
          ✎
        </button>
      </span>
    )
  }

  function save() {
    if (text.trim() && text.trim() !== value) onSave(text.trim())
    setEditing(false)
  }

  return (
    <input
      autoFocus
      aria-label={`Новое название: ${label}`}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={save}
      onKeyDown={(e) => {
        if (e.key === 'Enter') save()
        if (e.key === 'Escape') setEditing(false)
      }}
    />
  )
}
