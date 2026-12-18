import { useState } from 'react'
import { Link } from 'react-router-dom'
import { EditableTitle } from '../components/EditableTitle'
import { newId, useStore } from '../state/store'

export default function BoardsPage() {
  const { state, run } = useStore()
  const { boardOrder, boards, columns } = state.present
  const [title, setTitle] = useState('')

  function addBoard(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    run({ type: 'ADD_BOARD', id: newId(), title: title.trim() })
    setTitle('')
  }

  return (
    <div className="page">
      <h1>Мои доски</h1>
      <form className="inline-form" onSubmit={addBoard}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Название доски" aria-label="Название доски" />
        <button className="primary">Создать доску</button>
      </form>

      {boardOrder.length === 0 && <p className="muted">Досок пока нет</p>}

      <ul className="boards">
        {boardOrder.map((id) => {
          const board = boards[id]
          const cardsCount = board.columnIds.reduce((sum, cid) => sum + (columns[cid]?.cardIds.length ?? 0), 0)
          return (
            <li key={id} className="board-item">
              <EditableTitle value={board.title} label={board.title} onSave={(t) => run({ type: 'RENAME_BOARD', id, title: t })} />
              <span className="muted">{board.columnIds.length} колонок, {cardsCount} карточек</span>
              <Link to={`/boards/${id}`}>Открыть</Link>
              <button className="icon" aria-label={`Удалить доску ${board.title}`} onClick={() => run({ type: 'DELETE_BOARD', id })}>
                🗑
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
