import { useState } from 'react'
import type { Card } from '../state/types'
import { Modal } from './Modal'

type Props = {
  card: Card
  onSave: (changes: Pick<Card, 'title' | 'description' | 'tags'>) => void
  onDelete: () => void
  onClose: () => void
}

export function CardModal({ card, onSave, onDelete, onClose }: Props) {
  const [title, setTitle] = useState(card.title)
  const [description, setDescription] = useState(card.description)
  const [tags, setTags] = useState(card.tags.join(', '))

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    onSave({
      title: title.trim(),
      description: description.trim(),
      tags: [...new Set(tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))],
    })
    onClose()
  }

  return (
    <Modal title="Редактирование карточки" onClose={onClose}>
      <form className="card-form" onSubmit={submit}>
        <label>
          Название
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
        </label>
        <label>
          Описание
          <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <label>
          Теги (через запятую)
          <input value={tags} onChange={(e) => setTags(e.target.value)} />
        </label>
        <div className="modal-actions">
          <button type="button" className="danger" onClick={() => { onDelete(); onClose() }}>Удалить</button>
          <button type="button" onClick={onClose}>Отмена</button>
          <button type="submit" className="primary">Сохранить</button>
        </div>
      </form>
    </Modal>
  )
}
