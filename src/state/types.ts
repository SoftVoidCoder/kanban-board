export type Card = {
  id: string
  columnId: string
  title: string
  description: string
  tags: string[]
}

export type Column = {
  id: string
  boardId: string
  title: string
  cardIds: string[]
}

export type Board = {
  id: string
  title: string
  columnIds: string[]
}

// Нормализованные данные: объекты по id + массивы порядка
export type Data = {
  boardOrder: string[]
  boards: Record<string, Board>
  columns: Record<string, Column>
  cards: Record<string, Card>
}

export type State = {
  past: Data[]
  present: Data
  future: Data[]
}

export type Action =
  | { type: 'ADD_BOARD'; id: string; title: string }
  | { type: 'RENAME_BOARD'; id: string; title: string }
  | { type: 'DELETE_BOARD'; id: string }
  | { type: 'ADD_COLUMN'; id: string; boardId: string; title: string }
  | { type: 'RENAME_COLUMN'; id: string; title: string }
  | { type: 'DELETE_COLUMN'; id: string }
  | { type: 'ADD_CARD'; card: Card }
  | { type: 'ADD_CARDS'; columnId: string; cards: Card[] }
  | { type: 'UPDATE_CARD'; id: string; changes: Partial<Omit<Card, 'id' | 'columnId'>> }
  | { type: 'DELETE_CARD'; id: string }
  | { type: 'MOVE_CARD'; id: string; toColumnId: string; toIndex: number }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'ROLLBACK'; data: Data }
  | { type: 'REPLACE'; data: Data }
