import { useCallback, useEffect, useRef, useState } from 'react'

export function readLocalStorage<T>(key: string, initialValue: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? initialValue : (JSON.parse(raw) as T)
  } catch {
    return initialValue
  }
}

// Значение в state, запись в localStorage с дебаунсом
export function useLocalStorage<T>(key: string, initialValue: T, delay = 400) {
  const [value, setValue] = useState<T>(() => readLocalStorage(key, initialValue))
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const latest = useRef(value)

  useEffect(() => {
    latest.current = value
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify(value))
      } catch {
        // переполнение хранилища — данные останутся в памяти
      }
    }, delay)
  }, [key, value, delay])

  // при закрытии вкладки пишем сразу, чтобы не потерять последние изменения
  useEffect(() => {
    const flush = () => localStorage.setItem(key, JSON.stringify(latest.current))
    window.addEventListener('beforeunload', flush)
    return () => {
      clearTimeout(timer.current)
      window.removeEventListener('beforeunload', flush)
    }
  }, [key])

  return [value, useCallback((v: T) => setValue(v), [])] as const
}
