import type { Data } from './types'

export const demoData: Data = {
  boardOrder: ['b1'],
  boards: { b1: { id: 'b1', title: 'Учёба', columnIds: ['c1', 'c2', 'c3'] } },
  columns: {
    c1: { id: 'c1', boardId: 'b1', title: 'Нужно сделать', cardIds: ['k1', 'k2'] },
    c2: { id: 'c2', boardId: 'b1', title: 'В работе', cardIds: ['k3'] },
    c3: { id: 'c3', boardId: 'b1', title: 'Готово', cardIds: ['k4'] },
  },
  cards: {
    k1: { id: 'k1', columnId: 'c1', title: 'Подготовиться к КТ', description: '', tags: ['учёба'] },
    k2: { id: 'k2', columnId: 'c1', title: 'Сдать лабу по сетям', description: 'Packet Tracer', tags: ['учёба', 'срочно'] },
    k3: { id: 'k3', columnId: 'c2', title: 'Kanban-доска на React', description: '', tags: ['react'] },
    k4: { id: 'k4', columnId: 'c3', title: 'Задание по ООП', description: '', tags: ['js'] },
  },
}
