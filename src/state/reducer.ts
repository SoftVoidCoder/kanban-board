import type { Action, Data, State } from './types'

export const HISTORY_LIMIT = 100

export const emptyData: Data = { boardOrder: [], boards: {}, columns: {}, cards: {} }

export function createState(data: Data): State {
  return { past: [], present: data, future: [] }
}

function without<T>(obj: Record<string, T>, ids: string[]): Record<string, T> {
  const copy = { ...obj }
  ids.forEach((id) => delete copy[id])
  return copy
}

// Изменения данных без учёта истории
export function dataReducer(data: Data, action: Action): Data {
  switch (action.type) {
    case 'ADD_BOARD':
      return {
        ...data,
        boardOrder: [...data.boardOrder, action.id],
        boards: { ...data.boards, [action.id]: { id: action.id, title: action.title, columnIds: [] } },
      }

    case 'RENAME_BOARD': {
      const board = data.boards[action.id]
      if (!board) return data
      return { ...data, boards: { ...data.boards, [action.id]: { ...board, title: action.title } } }
    }

    case 'DELETE_BOARD': {
      const board = data.boards[action.id]
      if (!board) return data
      const cardIds = board.columnIds.flatMap((cid) => data.columns[cid]?.cardIds ?? [])
      return {
        boardOrder: data.boardOrder.filter((id) => id !== action.id),
        boards: without(data.boards, [action.id]),
        columns: without(data.columns, board.columnIds),
        cards: without(data.cards, cardIds),
      }
    }

    case 'ADD_COLUMN': {
      const board = data.boards[action.boardId]
      if (!board) return data
      return {
        ...data,
        boards: { ...data.boards, [board.id]: { ...board, columnIds: [...board.columnIds, action.id] } },
        columns: {
          ...data.columns,
          [action.id]: { id: action.id, boardId: board.id, title: action.title, cardIds: [] },
        },
      }
    }

    case 'RENAME_COLUMN': {
      const column = data.columns[action.id]
      if (!column) return data
      return { ...data, columns: { ...data.columns, [action.id]: { ...column, title: action.title } } }
    }

    case 'DELETE_COLUMN': {
      const column = data.columns[action.id]
      if (!column) return data
      const board = data.boards[column.boardId]
      return {
        ...data,
        boards: {
          ...data.boards,
          [board.id]: { ...board, columnIds: board.columnIds.filter((id) => id !== action.id) },
        },
        columns: without(data.columns, [action.id]),
        cards: without(data.cards, column.cardIds),
      }
    }

    case 'ADD_CARD':
    case 'ADD_CARDS': {
      const cards = action.type === 'ADD_CARD' ? [action.card] : action.cards
      const columnId = action.type === 'ADD_CARD' ? action.card.columnId : action.columnId
      const column = data.columns[columnId]
      if (!column) return data
      const newCards = { ...data.cards }
      cards.forEach((card) => { newCards[card.id] = { ...card, columnId } })
      return {
        ...data,
        columns: { ...data.columns, [columnId]: { ...column, cardIds: [...column.cardIds, ...cards.map((c) => c.id)] } },
        cards: newCards,
      }
    }

    case 'UPDATE_CARD': {
      const card = data.cards[action.id]
      if (!card) return data
      return { ...data, cards: { ...data.cards, [action.id]: { ...card, ...action.changes } } }
    }

    case 'DELETE_CARD': {
      const card = data.cards[action.id]
      if (!card) return data
      const column = data.columns[card.columnId]
      return {
        ...data,
        columns: {
          ...data.columns,
          [column.id]: { ...column, cardIds: column.cardIds.filter((id) => id !== action.id) },
        },
        cards: without(data.cards, [action.id]),
      }
    }

    case 'MOVE_CARD': {
      const card = data.cards[action.id]
      const to = data.columns[action.toColumnId]
      if (!card || !to) return data
      const from = data.columns[card.columnId]
      const fromIndex = from.cardIds.indexOf(card.id)
      // toIndex — позиция в целевом списке до удаления карточки из исходного
      let toIndex = Math.max(0, Math.min(action.toIndex, to.cardIds.length))
      if (from.id === to.id && fromIndex < toIndex) toIndex--
      if (from.id === to.id && fromIndex === toIndex) return data

      const fromIds = from.cardIds.filter((id) => id !== card.id)
      const toIds = from.id === to.id ? fromIds : [...to.cardIds]
      toIds.splice(toIndex, 0, card.id)

      return {
        ...data,
        columns: {
          ...data.columns,
          [from.id]: { ...from, cardIds: fromIds },
          [to.id]: { ...to, cardIds: toIds },
        },
        cards: { ...data.cards, [card.id]: { ...card, columnId: to.id } },
      }
    }

    default:
      return data
  }
}

// Редьюсер с историей для Undo/Redo
export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'UNDO': {
      if (!state.past.length) return state
      const previous = state.past[state.past.length - 1]
      return { past: state.past.slice(0, -1), present: previous, future: [state.present, ...state.future] }
    }

    case 'REDO': {
      if (!state.future.length) return state
      const [next, ...rest] = state.future
      return { past: [...state.past, state.present], present: next, future: rest }
    }

    // откат неудачного запроса и данные из другой вкладки в историю не попадают
    case 'ROLLBACK':
    case 'REPLACE':
      return { ...state, present: action.data }

    default: {
      const present = dataReducer(state.present, action)
      if (present === state.present) return state
      return {
        past: [...state.past, state.present].slice(-HISTORY_LIMIT),
        present,
        future: [],
      }
    }
  }
}
