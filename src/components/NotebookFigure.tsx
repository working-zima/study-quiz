import { useLayoutEffect, useRef, useState, type ReactNode, type SyntheticEvent } from 'react'
import { createPortal } from 'react-dom'

const keepInside = (event: SyntheticEvent) => event.stopPropagation()

// 책 안의 도식·표 한 장. NotebookBook이 한 쪽에 맞춰 줄인다. 휴대폰 폭(900px 미만)의 도표와 줄여서 그림이 작아진 도표(data-enlarge)는
// 누르면 전체 화면 창에 원래 크기로 연다(ADR-065·ADR-066). 여는 단추는 종이 전체를 덮고, 나머지 도표에서는 CSS가 감춘다.
// 창에는 도표를 새로 그리므로 시나리오 단추도 그 안에서 눌러 볼 수 있다.
export function NotebookFigure({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    if (open) dialog.current?.showModal()
  }, [open])

  return (
    <div className="notebook-book-figure">
      {children}
      <button aria-label="도표 크게 보기" className="notebook-figure-open" onClick={() => setOpen(true)} type="button">
        <span aria-hidden="true">크게 보기</span>
      </button>
      {open && createPortal(
        // React 이벤트는 portal 밖의 책(NotebookBook)까지 올라가므로 여기서 멈춘다. 안 그러면 창을 밀 때 뒤의 쪽이 넘어간다.
        <dialog
          aria-label="도표 크게 보기"
          className="notebook notebook-figure-dialog"
          onClose={() => setOpen(false)}
          onFocus={keepInside}
          onKeyDown={keepInside}
          onTouchCancel={keepInside}
          onTouchEnd={keepInside}
          onTouchStart={keepInside}
          ref={dialog}
        >
          <div className="notebook-figure-bar">
            <button onClick={() => dialog.current?.close()} type="button">닫기</button>
          </div>
          {children}
        </dialog>,
        document.body,
      )}
    </div>
  )
}
