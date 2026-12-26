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

  it('remeasures and clamps the page when content is revealed and removed', () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const hasExplanation = this.parentElement?.querySelector('[data-explanation]')
      return new DOMRect(this.classList.contains('notebook-book-last') && hasExplanation ? 320 : 0)
    })

    const { rerender } = render(<NotebookBook anchor="" navigationKey="quiz"><p>문제</p></NotebookBook>)
    const next = screen.getByRole('button', { name: '다음 쪽' })
    expect(next).toHaveAttribute('aria-disabled', 'true')

    rerender(<NotebookBook anchor="" navigationKey="quiz"><p>문제</p><p data-explanation>해설</p></NotebookBook>)
    expect(next).toHaveAttribute('aria-disabled', 'false')
    fireEvent.click(next)
    expect(screen.getByRole('status')).toHaveTextContent('2 / 2쪽')

    rerender(<NotebookBook anchor="" navigationKey="quiz"><p>문제</p></NotebookBook>)
    expect(screen.getByRole('status')).toHaveTextContent('1 / 1쪽')
  })

  // transform(translate 포함)은 안쪽의 position: fixed를 화면이 아니라 자기에게 붙인다. 약어 풀이 쪽지가 화면 밖으로 나가지 않게
  // 본문은 상대 위치(left)로만 옮긴다. 옮김은 애니메이션 없이 바로 끝난다.
  it('moves the pages by relative position, not by a transform that would capture fixed tooltips', () => {
    renderBook()
    const flow = document.querySelector<HTMLElement>('.notebook-book-flow')!

    fireEvent.click(screen.getByRole('button', { name: /다음 쪽/ }))
    expect(flow.style.getPropertyValue('--notebook-spread')).toBe('1')
    expect(flow.style.translate).toBe('')
    expect(flow.style.transform).toBe('')
    expect(flow.style.transition).toBe('')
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

  // 도식 종이는 한 장이라 한 쪽에 맞춰 줄이지만, 표는 줄 단위로 다음 쪽에 이어져야 글자가 작아지지 않는다.
  it('shrinks a diagram sheet taller than a page but leaves a tall table to run on to the next page', () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400)
    const realStyle = window.getComputedStyle
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
      const style = realStyle(element, pseudo)
      return element.classList.contains('notebook-book-flow')
        ? { ...style, lineHeight: '26px', columnCount: '1' } as CSSStyleDeclaration
        : style
    })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains('notebook-book-figure')) {
        return new DOMRect(0, 0, 320, 600 * Number(this.style.getPropertyValue('--notebook-figure-zoom') || 1))
      }
      return new DOMRect(this.classList.contains('notebook-book-last') ? 640 : 0)
    })

    render(
      <NotebookBook anchor="" navigationKey="read">
        <div className="notebook-book-figure"><figure className="diagram-frame" /></div>
        <div className="notebook-book-figure"><figure className="table-frame" /></div>
      </NotebookBook>,
    )

    const [diagram, table] = Array.from(document.querySelectorAll<HTMLElement>('.notebook-book-figure'))
    expect(Number(diagram.style.getPropertyValue('--notebook-figure-zoom'))).toBeLessThan(1)
    expect(diagram.getBoundingClientRect().height).toBeLessThanOrEqual(400)
    expect(table.style.getPropertyValue('--notebook-figure-zoom')).toBe('')
  })

  // 세로로 긴 도식을 한 쪽에 맞추면 글자가 읽을 수 없게 작아진다. 그때는 그림을 한 쪽에 그대로 두고 해설을 다음 쪽으로 잇는다.
  it('keeps a tall drawing at a readable size and lets its caption run on instead of shrinking the whole sheet', () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400)
    const realStyle = window.getComputedStyle
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
      const style = realStyle(element, pseudo)
      return element.classList.contains('notebook-book-flow')
        ? { ...style, lineHeight: '26px', columnCount: '1' } as CSSStyleDeclaration
        : style
    })
    const zoomOf = (element: Element) => Number((element.closest('.notebook-book-figure') as HTMLElement | null)
      ?.style.getPropertyValue('--notebook-figure-zoom') || 1)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains('notebook-book-figure')) return new DOMRect(0, 0, 320, 500 * zoomOf(this))
      return new DOMRect(this.classList.contains('notebook-book-last') ? 640 : 0)
    })
    // 그림은 종이 폭에 맞춰 그려지지만 높이 상한 300에 걸린다. 그래서 세로로 긴 viewBox일수록 작게 그려진다.
    // data-head는 그림 위(스티커 여백·물음·단추)의 높이다.
    vi.spyOn(SVGElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: SVGElement) {
      return new DOMRect(0, Number(this.getAttribute('data-head') ?? 0), 300 * zoomOf(this), 300 * zoomOf(this))
    })

    render(
      <NotebookBook anchor="" navigationKey="read">
        <div className="notebook-book-figure">
          <figure className="diagram-frame"><svg role="img" viewBox="0 0 280 100" /></figure>
        </div>
        <div className="notebook-book-figure">
          <figure className="diagram-frame"><svg role="img" viewBox="0 0 280 500" /></figure>
        </div>
        <div className="notebook-book-figure">
          <figure className="diagram-frame"><svg data-head="200" role="img" viewBox="0 0 280 500" /></figure>
        </div>
      </NotebookBook>,
    )

    const [short, tall, crowded] = Array.from(document.querySelectorAll<HTMLElement>('.notebook-book-figure'))
    expect(Number(short.style.getPropertyValue('--notebook-figure-zoom'))).toBeLessThan(1)
    expect(short).not.toHaveAttribute('data-flow')
    expect(tall.style.getPropertyValue('--notebook-figure-zoom')).toBe('')
    expect(tall).toHaveAttribute('data-flow', 'true')
    // 그림 위(스티커 여백·물음·단추)와 종이 아래 여백(여기서는 반올림 여유 4)과 함께 한 쪽(400)에 드는 높이까지만 그림을 키운다.
    expect(tall.style.getPropertyValue('--notebook-figure-drawing-max')).toBe('396px')
    expect(short.style.getPropertyValue('--notebook-figure-drawing-max')).toBe('')
    // 단추가 많아 그 쪽에 남는 자리(400 - 200 - 4)로는 읽을 만큼 그릴 수 없으면 그림만 다음 쪽 한 면에 둔다.
    expect(crowded).toHaveAttribute('data-flow', 'page')
    expect(crowded.style.getPropertyValue('--notebook-figure-drawing-max')).toBe('396px')
  })

  // 휴대폰에서는 줄인 도표를 눌러 전체 화면으로 본다. 그래서 글자가 작아져도 다음 쪽으로 잇지 않는다(ADR-065).
  it('fits tall drawings and tables on one page on a phone', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(max-width: 899.98px)' }))
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400)
    const realStyle = window.getComputedStyle
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
      const style = realStyle(element, pseudo)
      return element.classList.contains('notebook-book-flow')
        ? { ...style, lineHeight: '26px', columnCount: '1' } as CSSStyleDeclaration
        : style
    })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains('notebook-book-figure')) {
        return new DOMRect(0, 0, 320, 2000 * Number(this.style.getPropertyValue('--notebook-figure-zoom') || 1))
      }
      return new DOMRect(this.classList.contains('notebook-book-last') ? 640 : 0)
    })
    vi.spyOn(SVGElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 50, 50))

    render(
      <NotebookBook anchor="" navigationKey="read">
        <div className="notebook-book-figure">
          <figure className="diagram-frame"><svg role="img" viewBox="0 0 280 500" /></figure>
        </div>
        <div className="notebook-book-figure"><figure className="table-frame" /></div>
      </NotebookBook>,
    )

    for (const figure of document.querySelectorAll<HTMLElement>('.notebook-book-figure')) {
      expect(figure.getBoundingClientRect().height).toBeLessThanOrEqual(384)
      expect(figure).not.toHaveAttribute('data-flow')
    }
    vi.unstubAllGlobals()
  })

  it('fills the space below a step figure so the next line starts on a rule', () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400)
    const realStyle = window.getComputedStyle
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
      const style = realStyle(element, pseudo)
      return element.classList.contains('notebook-book-flow')
        ? { ...style, lineHeight: '26px', columnCount: '1' } as CSSStyleDeclaration
        : style
    })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return new DOMRect(0, 0, 200, this.tagName === 'FIGURE' ? 100 : 0)
    })

    render(
      <NotebookBook anchor="" navigationKey="read">
        <div className="concept-list"><ol><li>단계<figure /></li></ol></div>
      </NotebookBook>,
    )

    // 그림 100 + 위아래 숨 쉴 자리 8을 담는 가장 작은 괘선 칸은 다섯(130)이다.
    expect(document.querySelector('figure')!.style.getPropertyValue('--notebook-figure-rest')).toBe('30px')
  })

  it('stops claiming arrow keys after it unmounts', () => {
    const { unmount } = renderBook()
    expect(fireEvent.keyDown(document.body, { key: 'ArrowRight' })).toBe(false)

    unmount()
    expect(fireEvent.keyDown(document.body, { key: 'ArrowRight' })).toBe(true)
  })
})
