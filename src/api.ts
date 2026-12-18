import type { Action } from './state/types'

// Фейковый бэкенд: задержка 300–800 мс и 20% случайных ошибок
export const FAIL_RATE = 0.2

export function saveAction(action: Action): Promise<{ ok: true }> {
  const delay = 300 + Math.random() * 500
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (Math.random() < FAIL_RATE) reject(new Error(`Сервер не принял изменение (${action.type})`))
      else resolve({ ok: true })
    }, delay)
  })
}
