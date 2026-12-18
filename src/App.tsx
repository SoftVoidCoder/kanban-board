import { lazy, Suspense } from 'react'
import { Link, Navigate, Route, Routes, useParams } from 'react-router-dom'
import { ErrorBoundary } from './components/ErrorBoundary'
import { useTheme } from './hooks/useTheme'

const BoardsPage = lazy(() => import('./pages/BoardsPage'))
const BoardPage = lazy(() => import('./pages/BoardPage'))
const NotFound = lazy(() => import('./pages/NotFound'))

function BoardRoute() {
  const { id } = useParams()
  // key — чтобы при переходе на другую доску ошибка сбрасывалась
  return (
    <ErrorBoundary key={id}>
      <BoardPage />
    </ErrorBoundary>
  )
}

export default function App() {
  const { theme, toggle } = useTheme()

  return (
    <>
      <header className="app-header">
        <Link to="/boards" className="logo">Kanban</Link>
        <button onClick={toggle} aria-label="Переключить тему">{theme === 'dark' ? '☀ Светлая' : '☾ Тёмная'}</button>
      </header>
      <main>
        <Suspense fallback={<p className="page">Загрузка…</p>}>
          <Routes>
            <Route path="/" element={<Navigate to="/boards" replace />} />
            <Route path="/boards" element={<BoardsPage />} />
            <Route path="/boards/:id" element={<BoardRoute />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
    </>
  )
}
