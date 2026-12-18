import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { saveAction } from '../api'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { createState, reducer } from './reducer'
import { demoData } from './demo'
import type { Action, State } from './types'

const STORAGE_KEY = 'kanban-data'
const CHANNEL = 'kanban-sync'

type Toast = { id: number; text: string }

type Store = {
  state: State
  run: (action: Action) => void
  undo: () => void
  redo: () => void
}

const StoreContext = createContext<Store | null>(null)
const ToastContext = createContext<(text: string) => void>(() => {})

export function StoreProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useLocalStorage(STORAGE_KEY, demoData)
  const [state, dispatch] = useReducer(reducer, saved, createState)
  const [toasts, setToasts] = useState<Toast[]>([])
  const stateRef = useRef(state)
  stateRef.current = state

  const showToast = useCallback((text: string) => {
    const id = Date.now() + Math.random()
    setToasts((list) => [...list, { id, text }])
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 3500)
  }, [])

  // Оптимистичное обновление: меняем UI сразу, при ошибке сервера откатываем
  // shortcut: откат возвращает снимок до действия и теряет изменения, сделанные во время запроса;
  // для настоящего бэкенда нужна очередь запросов или обратные операции
  const run = useCallback((action: Action) => {
    const before = stateRef.current.present
    dispatch(action)
    saveAction(action).catch((error: Error) => {
      dispatch({ type: 'ROLLBACK', data: before })
      showToast(`${error.message}. Изменение отменено.`)
    })
  }, [showToast])

  const undo = useCallback(() => dispatch({ type: 'UNDO' }), [])
  const redo = useCallback(() => dispatch({ type: 'REDO' }), [])

  // сохранение в localStorage (с дебаунсом внутри хука)
  useEffect(() => setSaved(state.present), [state.present, setSaved])

  // синхронизация между вкладками
  const channel = useRef<BroadcastChannel | null>(null)
  const fromOtherTab = useRef(false)
  const firstRender = useRef(true)

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const bc = new BroadcastChannel(CHANNEL)
    bc.onmessage = (event) => {
      fromOtherTab.current = true
      dispatch({ type: 'REPLACE', data: event.data })
    }
    channel.current = bc
    return () => bc.close()
  }, [])

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    if (fromOtherTab.current) {
      fromOtherTab.current = false
      return
    }
    channel.current?.postMessage(state.present)
  }, [state.present])

  const store = useMemo(() => ({ state, run, undo, redo }), [state, run, undo, redo])

  return (
    <StoreContext.Provider value={store}>
      <ToastContext.Provider value={showToast}>
        {children}
        <div className="toasts" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className="toast">{t.text}</div>
          ))}
        </div>
      </ToastContext.Provider>
    </StoreContext.Provider>
  )
}

export function useStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore нужно вызывать внутри StoreProvider')
  return store
}

export const useToast = () => useContext(ToastContext)

export const newId = () => crypto.randomUUID()
