import { describe, expect, it } from 'vitest'
import { createState, dataReducer, emptyData, HISTORY_LIMIT, reducer } from './reducer'
import type { Action, Card, Data, State } from './types'

const card = (id: string, columnId = 'c1', tags: string[] = []): Card => ({ id, columnId, title: id, description: '', tags })

function setup(): State {
  let s = createState(emptyData)
  const actions: Action[] = [
    { type: 'ADD_BOARD', id: 'b1', title: 'Доска' },
    { type: 'ADD_COLUMN', id: 'c1', boardId: 'b1', title: 'A' },
    { type: 'ADD_COLUMN', id: 'c2', boardId: 'b1', title: 'B' },
    { type: 'ADD_CARD', card: card('k1') },
    { type: 'ADD_CARD', card: card('k2') },
    { type: 'ADD_CARD', card: card('k3') },
  ]
  actions.forEach((a) => { s = reducer(s, a) })
  return createState(s.present)
}

const ids = (d: Data, col: string) => d.columns[col].cardIds

describe('доски', () => {
  it('ADD_BOARD добавляет доску в порядок и словарь', () => {
    const s = reducer(createState(emptyData), { type: 'ADD_BOARD', id: 'b1', title: 'Новая' })
    expect(s.present.boardOrder).toEqual(['b1'])
    expect(s.present.boards.b1).toEqual({ id: 'b1', title: 'Новая', columnIds: [] })
  })

  it('RENAME_BOARD переименовывает, несуществующую — игнорирует', () => {
    const s = setup()
    expect(reducer(s, { type: 'RENAME_BOARD', id: 'b1', title: 'X' }).present.boards.b1.title).toBe('X')
    expect(reducer(s, { type: 'RENAME_BOARD', id: 'nope', title: 'X' })).toBe(s)
  })

  it('DELETE_BOARD удаляет доску вместе с колонками и карточками', () => {
    const s = reducer(setup(), { type: 'DELETE_BOARD', id: 'b1' })
    expect(s.present).toEqual(emptyData)
    expect(reducer(s, { type: 'DELETE_BOARD', id: 'b1' })).toBe(s)
  })
})

describe('колонки', () => {
  it('ADD_COLUMN добавляет колонку в доску; в несуществующую — нет', () => {
    const s = setup()
    expect(s.present.boards.b1.columnIds).toEqual(['c1', 'c2'])
    expect(reducer(s, { type: 'ADD_COLUMN', id: 'c9', boardId: 'nope', title: 'X' })).toBe(s)
  })

  it('RENAME_COLUMN', () => {
    const s = setup()
    expect(reducer(s, { type: 'RENAME_COLUMN', id: 'c2', title: 'Готово' }).present.columns.c2.title).toBe('Готово')
    expect(reducer(s, { type: 'RENAME_COLUMN', id: 'nope', title: 'X' })).toBe(s)
  })

  it('DELETE_COLUMN удаляет колонку и её карточки', () => {
    const s = reducer(setup(), { type: 'DELETE_COLUMN', id: 'c1' })
    expect(s.present.boards.b1.columnIds).toEqual(['c2'])
    expect(s.present.cards).toEqual({})
    expect(reducer(s, { type: 'DELETE_COLUMN', id: 'c1' })).toBe(s)
  })
})

describe('карточки', () => {
  it('ADD_CARD добавляет в конец колонки; в несуществующую — нет', () => {
    const s = setup()
    expect(ids(s.present, 'c1')).toEqual(['k1', 'k2', 'k3'])
    expect(reducer(s, { type: 'ADD_CARD', card: card('x', 'nope') })).toBe(s)
  })

  it('ADD_CARDS добавляет пачку карточек', () => {
    const s = reducer(setup(), { type: 'ADD_CARDS', columnId: 'c2', cards: [card('a', 'c2'), card('b', 'c2')] })
    expect(ids(s.present, 'c2')).toEqual(['a', 'b'])
    expect(s.present.cards.b.columnId).toBe('c2')
  })

  it('UPDATE_CARD меняет поля', () => {
    const s = reducer(setup(), { type: 'UPDATE_CARD', id: 'k1', changes: { title: 'Новое', tags: ['x'] } })
    expect(s.present.cards.k1).toMatchObject({ title: 'Новое', tags: ['x'], columnId: 'c1' })
    expect(reducer(s, { type: 'UPDATE_CARD', id: 'nope', changes: {} })).toBe(s)
  })

  it('DELETE_CARD удаляет карточку из колонки и словаря', () => {
    const s = reducer(setup(), { type: 'DELETE_CARD', id: 'k2' })
    expect(ids(s.present, 'c1')).toEqual(['k1', 'k3'])
    expect(s.present.cards.k2).toBeUndefined()
    expect(reducer(s, { type: 'DELETE_CARD', id: 'k2' })).toBe(s)
  })
})

describe('MOVE_CARD', () => {
  it('вниз внутри колонки', () => {
    const s = reducer(setup(), { type: 'MOVE_CARD', id: 'k1', toColumnId: 'c1', toIndex: 3 })
    expect(ids(s.present, 'c1')).toEqual(['k2', 'k3', 'k1'])
  })

  it('вверх внутри колонки', () => {
    const s = reducer(setup(), { type: 'MOVE_CARD', id: 'k3', toColumnId: 'c1', toIndex: 0 })
    expect(ids(s.present, 'c1')).toEqual(['k3', 'k1', 'k2'])
  })

  it('на то же место — состояние не меняется', () => {
    const s = setup()
    expect(reducer(s, { type: 'MOVE_CARD', id: 'k2', toColumnId: 'c1', toIndex: 1 })).toBe(s)
    expect(reducer(s, { type: 'MOVE_CARD', id: 'k2', toColumnId: 'c1', toIndex: 2 })).toBe(s)
  })

  it('в другую колонку, индекс ограничивается длиной', () => {
    const s = reducer(setup(), { type: 'MOVE_CARD', id: 'k2', toColumnId: 'c2', toIndex: 99 })
    expect(ids(s.present, 'c1')).toEqual(['k1', 'k3'])
    expect(ids(s.present, 'c2')).toEqual(['k2'])
    expect(s.present.cards.k2.columnId).toBe('c2')
  })

  it('несуществующая карточка или колонка', () => {
    const s = setup()
    expect(reducer(s, { type: 'MOVE_CARD', id: 'nope', toColumnId: 'c2', toIndex: 0 })).toBe(s)
    expect(reducer(s, { type: 'MOVE_CARD', id: 'k1', toColumnId: 'nope', toIndex: 0 })).toBe(s)
  })
})

describe('история', () => {
  it('UNDO и REDO', () => {
    const s0 = setup()
    const s1 = reducer(s0, { type: 'RENAME_BOARD', id: 'b1', title: 'X' })
    const undone = reducer(s1, { type: 'UNDO' })
    expect(undone.present).toBe(s0.present)
    const redone = reducer(undone, { type: 'REDO' })
    expect(redone.present.boards.b1.title).toBe('X')
  })

  it('UNDO/REDO без истории ничего не делают', () => {
    const s = setup()
    expect(reducer(s, { type: 'UNDO' })).toBe(s)
    expect(reducer(s, { type: 'REDO' })).toBe(s)
  })

  it('новое действие очищает future', () => {
    let s = reducer(setup(), { type: 'RENAME_BOARD', id: 'b1', title: 'X' })
    s = reducer(s, { type: 'UNDO' })
    s = reducer(s, { type: 'RENAME_BOARD', id: 'b1', title: 'Y' })
    expect(s.future).toEqual([])
  })

  it(`глубина истории ${HISTORY_LIMIT} (не меньше 50)`, () => {
    let s = setup()
    for (let i = 0; i < HISTORY_LIMIT + 20; i++) s = reducer(s, { type: 'RENAME_BOARD', id: 'b1', title: String(i) })
    expect(HISTORY_LIMIT).toBeGreaterThanOrEqual(50)
    expect(s.past).toHaveLength(HISTORY_LIMIT)
    for (let i = 0; i < 60; i++) s = reducer(s, { type: 'UNDO' })
    expect(s.present.boards.b1.title).toBe(String(HISTORY_LIMIT + 19 - 60))
  })

  it('ROLLBACK и REPLACE меняют данные без записи в историю', () => {
    const s0 = setup()
    const s1 = reducer(s0, { type: 'RENAME_BOARD', id: 'b1', title: 'X' })
    const rolled = reducer(s1, { type: 'ROLLBACK', data: s0.present })
    expect(rolled.present).toBe(s0.present)
    expect(rolled.past).toBe(s1.past)
    const replaced = reducer(s1, { type: 'REPLACE', data: emptyData })
    expect(replaced.present).toBe(emptyData)
    expect(replaced.past).toBe(s1.past)
  })

  it('неизвестное для данных действие не создаёт запись в истории', () => {
    const s = setup()
    expect(dataReducer(s.present, { type: 'UNDO' })).toBe(s.present)
  })
})
