import { createEvent, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NotebookBook } from './NotebookBook'

function renderBook(outside?: ReactNode) {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return new DOMRect(this.classList.contains('notebook-book-last') ? 640 : 0)
  })

  return render(<>{outside}<NotebookBook anchor="" navigationKey="read"><p>개념 본문</p></NotebookBook></>)
}

// 가운데 쪽에서는 두 방향이 다 넘어갈 수 있어서, 무시해야 할 키가 정말 무시됐는지 가려낼 수 있다.
function openMiddlePage() {
  fireEvent.click(screen.getByRole('button', { name: /다음 쪽/ }))
  expect(screen.getByRole('status')).toHaveTextContent('2 / 3쪽')
}

function expectArrowsIgnored(target: Element, init: Record<string, boolean> = {}) {
  for (const key of ['ArrowLeft', 'ArrowRight']) {
    expect(fireEvent.keyDown(target, { ...init, key })).toBe(true)
    expect(screen.getByRole('status')).toHaveTextContent('2 / 3쪽')
  }
}

// 같은 자리에서 아무것도 붙지 않은 키는 넘어가야, 무시 검사가 헛돌지 않았다고 말할 수 있다.
function expectPlainArrowToTurn() {
  expect(fireEvent.keyDown(document.body, { key: 'ArrowRight' })).toBe(false)
  expect(screen.getByRole('status')).toHaveTextContent('3 / 3쪽')
}

describe('NotebookBook', () => {
  afterEach(() => { vi.restoreAllMocks() })

  it('moves one page at a time and stops at both ends', () => {
    renderBook()

    const previous = screen.getByRole('button', { name: /이전 쪽/ })
    const next = screen.getByRole('button', { name: /다음 쪽/ })
    expect(previous).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('status')).toHaveTextContent('1 / 3쪽')
    fireEvent.click(next)
    expect(screen.getByRole('status')).toHaveTextContent('2 / 3쪽')
    fireEvent.keyDown(screen.getByRole('region', { name: '책 본문' }), { key: 'ArrowRight' })
    expect(next).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(next)
    expect(screen.getByRole('status')).toHaveTextContent('3 / 3쪽')
    fireEvent.click(previous)
    expect(screen.getByRole('status')).toHaveTextContent('2 / 3쪽')
  })

  it('turns pages with arrow keys pressed on the page body', () => {
    renderBook()

    fireEvent.keyDown(document.body, { key: 'ArrowRight' })
    expect(screen.getByRole('status')).toHaveTextContent('2 / 3쪽')
    fireEvent.keyDown(document.body, { key: 'ArrowLeft' })
    expect(screen.getByRole('status')).toHaveTextContent('1 / 3쪽')
  })

  it('claims only the arrow keys that actually turn a page', () => {
    renderBook()

    expect(fireEvent.keyDown(document.body, { key: 'ArrowLeft' })).toBe(true)
    expect(screen.getByRole('status')).toHaveTextContent('1 / 3쪽')
    expect(fireEvent.keyDown(document.body, { key: 'ArrowRight' })).toBe(false)
    expect(screen.getByRole('status')).toHaveTextContent('2 / 3쪽')
    expect(fireEvent.keyDown(document.body, { key: 'ArrowRight' })).toBe(false)
    expect(screen.getByRole('status')).toHaveTextContent('3 / 3쪽')
    expect(fireEvent.keyDown(document.body, { key: 'ArrowRight' })).toBe(true)
    expect(screen.getByRole('status')).toHaveTextContent('3 / 3쪽')
    expect(fireEvent.keyDown(document.body, { key: 'ArrowLeft' })).toBe(false)
    expect(screen.getByRole('status')).toHaveTextContent('2 / 3쪽')
  })

  it('keeps the same rule, one page per key, while the book region has focus', () => {
    renderBook()
    const book = screen.getByRole('region', { name: '책 본문' })
    book.focus()

    expect(fireEvent.keyDown(book, { key: 'ArrowLeft' })).toBe(true)
    expect(screen.getByRole('status')).toHaveTextContent('1 / 3쪽')
    expect(fireEvent.keyDown(book, { key: 'ArrowRight' })).toBe(false)
    expect(screen.getByRole('status')).toHaveTextContent('2 / 3쪽')
    expect(fireEvent.keyDown(book, { key: 'ArrowRight' })).toBe(false)
    expect(screen.getByRole('status')).toHaveTextContent('3 / 3쪽')
    expect(fireEvent.keyDown(book, { key: 'ArrowRight' })).toBe(true)
    expect(screen.getByRole('status')).toHaveTextContent('3 / 3쪽')
  })

  it('leaves arrow keys to a focused search field', () => {
    renderBook(<input aria-label="검색" type="search" />)
    openMiddlePage()
    const search = screen.getByRole('searchbox', { name: '검색' })
    search.focus()
    expect(search).toHaveFocus()

    expectArrowsIgnored(search)

    search.blur()
    expectPlainArrowToTurn()
  })

  it('leaves arrow keys that reach the body alone while a search field holds focus', () => {
    renderBook(<input aria-label="검색" type="search" />)
    openMiddlePage()
    const search = screen.getByRole('searchbox', { name: '검색' })
    search.focus()
    expect(search).toHaveFocus()

    expectArrowsIgnored(document.body)

    search.blur()
    expectPlainArrowToTurn()
  })

  it('leaves arrow keys pressed during IME composition', () => {
    renderBook()
    openMiddlePage()

    expectArrowsIgnored(document.body, { isComposing: true })

    expectPlainArrowToTurn()
  })

  it.each(['altKey', 'ctrlKey', 'metaKey', 'shiftKey'] as const)('leaves arrow keys held with %s to the browser', (modifier) => {
    renderBook()
    openMiddlePage()

    expectArrowsIgnored(document.body, { [modifier]: true })

    expectPlainArrowToTurn()
  })

  it('leaves arrow keys that something else already claimed', () => {
    renderBook()
    openMiddlePage()

    // 먼저 받은 쪽이 기본 동작을 막은 채로 문서까지 올라온 키다.
    for (const key of ['ArrowLeft', 'ArrowRight']) {
      const claimed = createEvent.keyDown(document.body, { key })
      claimed.preventDefault()
      expect(claimed.defaultPrevented).toBe(true)
      fireEvent(document.body, claimed)
      expect(screen.getByRole('status')).toHaveTextContent('2 / 3쪽')
    }

    expectPlainArrowToTurn()
  })

  // 실제 Chromium에서 2쪽의 평범한 글자를 누르면 tabIndex=-1인 article이 포커스를 받는데,
  // 그 article의 첫 조각이 1쪽에 있다고 1쪽으로 넘어가면 안 된다.
  function renderFocusBook() {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.id === 'notebook-book') return new DOMRect(0, 0, 320, 400)
      return new DOMRect(this.classList.contains('notebook-book-last') ? 640 : 0)
    })
    render(
      <NotebookBook anchor="" navigationKey="read">
        <article data-testid="article" tabIndex={-1}><p>개념 본문</p></article>
        <button type="button">뒤쪽 단추</button>
      </NotebookBook>,
    )
    const article = screen.getByTestId('article')
    // 첫 조각은 화면 왼쪽 밖(1쪽), 둘째 조각은 지금 보이는 쪽 안에 있다.
    vi.spyOn(article, 'getClientRects').mockReturnValue(
      [new DOMRect(-320, 0, 300, 400), new DOMRect(10, 0, 300, 400)] as unknown as DOMRectList,
    )
    const offspread = screen.getByRole('button', { name: '뒤쪽 단추' })
    vi.spyOn(offspread, 'getClientRects').mockReturnValue(
      [new DOMRect(650, 10, 80, 30)] as unknown as DOMRectList,
    )
    return { article, offspread }
  }

  it('keeps the current page when focus lands on content already partly visible', () => {
    const { article } = renderFocusBook()
    openMiddlePage()

    fireEvent.focus(article)
    expect(screen.getByRole('status')).toHaveTextContent('2 / 3쪽')
  })

  it('still reveals a focused control that lies wholly outside the current page', () => {
    const { offspread } = renderFocusBook()
    openMiddlePage()

    fireEvent.focus(offspread)
    expect(screen.getByRole('status')).toHaveTextContent('3 / 3쪽')
  })

  it('stops claiming arrow keys after it unmounts', () => {
    const { unmount } = renderBook()
    expect(fireEvent.keyDown(document.body, { key: 'ArrowRight' })).toBe(false)

    unmount()
    expect(fireEvent.keyDown(document.body, { key: 'ArrowRight' })).toBe(true)
  })
})
