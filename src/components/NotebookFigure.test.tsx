import { fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NotebookBook } from './NotebookBook'
import { NotebookFigure } from './NotebookFigure'

function Drawing() {
  const [on, setOn] = useState(false)
  return (
    <figure aria-label="예시 도식" className="diagram-frame">
      <button aria-pressed={on} onClick={() => setOn(!on)} type="button">장애</button>
    </figure>
  )
}

describe('NotebookFigure', () => {
  // jsdom에는 dialog의 showModal·close가 없다.
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function () { this.open = true }
    HTMLDialogElement.prototype.close = function () {
      this.open = false
      this.dispatchEvent(new Event('close'))
    }
  })
  afterEach(() => {
    vi.restoreAllMocks()
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
  })

  it('누르면 같은 도표를 전체 화면 창에 열고, 닫으면 창을 없앤다', () => {
    render(<NotebookFigure><Drawing /></NotebookFigure>)
    expect(screen.queryByRole('dialog')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: '도표 크게 보기' }))
    const dialog = screen.getByRole('dialog', { name: '도표 크게 보기' })
    const button = within(dialog).getByRole('button', { name: '장애' })
    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(within(dialog).getByRole('button', { name: '닫기' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('창 안의 밀기와 화살표 키는 뒤에 있는 책의 쪽을 넘기지 않는다', () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return new DOMRect(this.classList.contains('notebook-book-last') ? 640 : 0)
    })
    render(<NotebookBook anchor="" navigationKey="read"><NotebookFigure><Drawing /></NotebookFigure></NotebookBook>)
    const swipe = (target: Element) => {
      fireEvent.touchStart(target, { touches: [{ clientX: 200, clientY: 0 }] })
      fireEvent.touchEnd(target, { touches: [], changedTouches: [{ clientX: 50, clientY: 0 }] })
    }
    fireEvent.click(screen.getByRole('button', { name: '도표 크게 보기' }))
    const inside = within(screen.getByRole('dialog')).getByRole('button', { name: '장애' })

    swipe(inside)
    fireEvent.keyDown(inside, { key: 'ArrowRight' })
    expect(screen.getByText('1 / 3쪽')).toBeInTheDocument()

    // 창 밖의 줄인 도표 위에서 밀면 예전처럼 쪽이 넘어간다.
    swipe(screen.getAllByRole('button', { name: '도표 크게 보기', hidden: true })[0])
    expect(screen.getByText('2 / 3쪽')).toBeInTheDocument()
  })
})
