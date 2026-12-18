import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { CardModal } from '../components/CardModal'
import { ColumnView } from '../components/ColumnView'
import { EditableTitle } from '../components/EditableTitle'
import { newId, useStore } from '../state/store'
import type { Card } from '../state/types'

type Focus = { column: number; index: number }

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)
}

export default function BoardPage() {
  const { id = '' } = useParams()
  const { state, run, undo, redo } = useStore()
  const data = state.present
  const board = data.boards[id]

  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const selectedTags = useMemo(() => (searchParams.get('tags') ?? '').split(',').filter(Boolean), [searchParams])

  const [focus, setFocus] = useState<Focus | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [columnTitle, setColumnTitle] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)

  const columns = useMemo(() => (board ? board.columnIds.map((cid) => data.columns[cid]).filter(Boolean) : []), [board, data.columns])

  // фильтр по тексту и тегам
  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return columns.map((column) =>
      column.cardIds
        .map((cid) => data.cards[cid])
        .filter((card): card is Card => {
          if (!card) return false
          if (query && !`${card.title} ${card.description}`.toLowerCase().includes(query)) return false
          if (selectedTags.length && !selectedTags.some((t) => card.tags.includes(t))) return false
          return true
        }),
    )
  }, [columns, data.cards, q, selectedTags])

  const allTags = useMemo(() => {
    const set = new Set<string>()
    // для 10 000 карточек хватит первых 500 на колонку, теги генератора одинаковые
    columns.forEach((c) => c.cardIds.slice(0, 500).forEach((cid) => data.cards[cid]?.tags.forEach((t) => set.add(t))))
    selectedTags.forEach((t) => set.add(t))
    return [...set].sort()
  }, [columns, data.cards, selectedTags])

  function updateParams(nextQ: string, nextTags: string[]) {
    const params = new URLSearchParams()
    if (nextQ) params.set('q', nextQ)
    if (nextTags.length) params.set('tags', nextTags.join(','))
    setSearchParams(params, { replace: true })
  }

  function toggleTag(tag: string) {
    updateParams(q, selectedTags.includes(tag) ? selectedTags.filter((t) => t !== tag) : [...selectedTags, tag])
  }

  const addCard = useCallback((columnId: string) => {
    const card: Card = { id: newId(), columnId, title: 'Новая карточка', description: '', tags: [] }
    run({ type: 'ADD_CARD', card })
    setEditingId(card.id)
  }, [run])

  function generate() {
    const column = columns[0]
    if (!column) return
    const cards: Card[] = Array.from({ length: 10000 }, (_, i) => ({
      id: newId(),
      columnId: column.id,
      title: `Сгенерированная карточка ${i + 1}`,
      description: '',
      tags: [i % 3 === 0 ? 'тест' : 'генерация'],
    }))
    run({ type: 'ADD_CARDS', columnId: column.id, cards })
  }

  const onFocusCard = useCallback((column: number, index: number) => setFocus({ column, index }), [])
  const onRename = useCallback((cid: string, title: string) => run({ type: 'RENAME_COLUMN', id: cid, title }), [run])
  const onDelete = useCallback((cid: string) => run({ type: 'DELETE_COLUMN', id: cid }), [run])
  const onDropCard = useCallback(
    (cardId: string, toColumnId: string, toIndex: number) => run({ type: 'MOVE_CARD', id: cardId, toColumnId, toIndex }),
    [run],
  )

  // горячие клавиши
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (editingId) return
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.code === 'KeyZ') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
        return
      }
      if (isTyping(e.target) || mod || e.altKey) return

      if (e.key === '/') {
        e.preventDefault()
        searchRef.current?.focus()
      } else if (e.key === 'n' || e.key === 'т') {
        e.preventDefault()
        const column = columns[focus?.column ?? 0]
        if (column) addCard(column.id)
      } else if (e.key.startsWith('Arrow')) {
        if (!filtered.some((list) => list.length)) return
        e.preventDefault()
        const current = focus ?? { column: filtered.findIndex((l) => l.length), index: -1 }
        let { column, index } = current
        if (e.key === 'ArrowDown') index++
        if (e.key === 'ArrowUp') index--
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          const step = e.key === 'ArrowLeft' ? -1 : 1
          let next = column + step
          while (next >= 0 && next < filtered.length && !filtered[next].length) next += step
          if (next >= 0 && next < filtered.length) column = next
        }
        const list = filtered[column] ?? []
        index = Math.max(0, Math.min(list.length - 1, index))
        setFocus({ column, index })
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [editingId, undo, redo, columns, filtered, focus, addCard])

  if (!board) {
    return (
      <div className="page">
        <h1>Доска не найдена</h1>
        <Link to="/boards">К списку досок</Link>
      </div>
    )
  }

  const editingCard = editingId ? data.cards[editingId] : null

  return (
    <div className="board-page">
      <div className="toolbar">
        <Link to="/boards">← Доски</Link>
        <h1>
          <EditableTitle value={board.title} label={board.title} onSave={(t) => run({ type: 'RENAME_BOARD', id, title: t })} />
        </h1>
        <input
          ref={searchRef}
          type="search"
          placeholder="Поиск ( / )"
          aria-label="Поиск по карточкам"
          value={q}
          onChange={(e) => updateParams(e.target.value, selectedTags)}
        />
        <button onClick={undo} disabled={!state.past.length} title="Ctrl+Z">↶ Отменить</button>
        <button onClick={redo} disabled={!state.future.length} title="Ctrl+Shift+Z">↷ Повторить</button>
        <button onClick={generate} disabled={!columns.length}>Сгенерировать 10 000 карточек</button>
      </div>

      {allTags.length > 0 && (
        <div className="tag-filter" aria-label="Фильтр по тегам">
          {allTags.map((tag) => (
            <button
              key={tag}
              className={selectedTags.includes(tag) ? 'tag active' : 'tag'}
              aria-pressed={selectedTags.includes(tag)}
              onClick={() => toggleTag(tag)}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      <div className="columns">
        {columns.map((column, i) => (
          <ColumnView
            key={column.id}
            column={column}
            cards={filtered[i]}
            columnIndex={i}
            focusIndex={focus?.column === i ? focus.index : null}
            onFocusCard={onFocusCard}
            onOpenCard={setEditingId}
            onAddCard={addCard}
            onRename={onRename}
            onDelete={onDelete}
            onDropCard={onDropCard}
          />
        ))}

        <form
          className="new-column"
          onSubmit={(e) => {
            e.preventDefault()
            if (!columnTitle.trim()) return
            run({ type: 'ADD_COLUMN', id: newId(), boardId: id, title: columnTitle.trim() })
            setColumnTitle('')
          }}
        >
          <input value={columnTitle} onChange={(e) => setColumnTitle(e.target.value)} placeholder="Новая колонка" aria-label="Название колонки" />
          <button>Добавить колонку</button>
        </form>
      </div>

      <p className="hint">n — новая карточка, / — поиск, стрелки — перемещение по карточкам, Enter — открыть, Ctrl+Z / Ctrl+Shift+Z — отмена / повтор. Карточки можно перетаскивать.</p>

      {editingCard && (
        <CardModal
          card={editingCard}
          onSave={(changes) => run({ type: 'UPDATE_CARD', id: editingCard.id, changes })}
          onDelete={() => run({ type: 'DELETE_CARD', id: editingCard.id })}
          onClose={() => setEditingId(null)}
        />
      )}
    </div>
  )
}
