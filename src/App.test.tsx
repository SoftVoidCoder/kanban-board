import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { StoreProvider } from './state/store'

// бэкенд в тесте всегда отвечает успехом и сразу
vi.mock('./api', () => ({ saveAction: () => Promise.resolve({ ok: true }) }))

function renderBoard() {
  return render(
    <MemoryRouter initialEntries={['/boards/b1']}>
      <StoreProvider>
        <App />
      </StoreProvider>
    </MemoryRouter>,
  )
}

const listIds = (columnId: string) =>
  [...screen.getByTestId(`list-${columnId}`).querySelectorAll('[data-testid^="card-"]')]
    .map((el) => el.getAttribute('data-testid')!.replace('card-', ''))

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('сценарий на доске', () => {
  it('создал карточку, перетащил, нажал undo', async () => {
    renderBoard()
    await screen.findByText('Нужно сделать')

    // создаём карточку в колонке «Готово»
    const addButtons = screen.getAllByText('+ Карточка')
    fireEvent.click(addButtons[2])
    const title = await screen.findByLabelText('Название')
    fireEvent.change(title, { target: { value: 'Тестовая карточка' } })
    fireEvent.click(screen.getByText('Сохранить'))
    expect(screen.queryByRole('dialog')).toBeNull()

    const created = screen.getByText('Тестовая карточка').closest('button')!
    const cardId = created.getAttribute('data-testid')!.replace('card-', '')
    expect(listIds('c3')).toEqual(['k4', cardId])

    // перетаскиваем в начало колонки «Нужно сделать»
    const store: Record<string, string> = {}
    const dataTransfer = {
      setData: (k: string, v: string) => { store[k] = v },
      getData: (k: string) => store[k],
      effectAllowed: '',
      dropEffect: '',
    }
    fireEvent.dragStart(created, { dataTransfer })
    const target = screen.getByTestId('list-c1')
    fireEvent.dragOver(target, { dataTransfer, clientY: 0 })
    fireEvent.drop(target, { dataTransfer, clientY: 0 })

    expect(listIds('c1')).toEqual([cardId, 'k1', 'k2'])
    expect(listIds('c3')).toEqual(['k4'])

    // Ctrl+Z возвращает карточку обратно
    act(() => {
      fireEvent.keyDown(document.body, { key: 'z', code: 'KeyZ', ctrlKey: true })
    })
    expect(listIds('c1')).toEqual(['k1', 'k2'])
    expect(listIds('c3')).toEqual(['k4', cardId])

    // Ctrl+Shift+Z повторяет перенос
    act(() => {
      fireEvent.keyDown(document.body, { key: 'Z', code: 'KeyZ', ctrlKey: true, shiftKey: true })
    })
    expect(listIds('c1')).toEqual([cardId, 'k1', 'k2'])
  })

  it('модалка закрывается по Esc и возвращает фокус на кнопку', async () => {
    renderBoard()
    const card = (await screen.findByText('Подготовиться к КТ')).closest('button')!
    card.focus()
    fireEvent.click(card)
    expect(screen.getByRole('dialog')).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(card)
  })

  it('неизвестный адрес показывает 404', async () => {
    render(
      <MemoryRouter initialEntries={['/nope']}>
        <StoreProvider>
          <App />
        </StoreProvider>
      </MemoryRouter>,
    )
    expect(await screen.findByText('404')).toBeTruthy()
  })
})
