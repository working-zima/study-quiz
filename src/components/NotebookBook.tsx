import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal, flushSync } from 'react-dom'

// 도식 노드 글자(viewBox 단위 17)가 화면에서 12px 남짓 아래로 작아지지 않는 배율. 그보다 작아질 도식은 해설을 줄여 그림에 자리를 준다.
const READABLE_DRAWING_SCALE = 0.66
// 그때 해설을 줄이는 하한. 캡션 24px이 14px 남짓이 된다.
const SMALLEST_CAPTION_ZOOM = 0.6

// src/notebook.css에서 책이 한 쪽짜리 휴대폰 배치가 되는 폭과 같다.
const PHONE_BOOK_QUERY = '(max-width: 899.98px)'

// 도식 종이 안의 그림과 그 viewBox 크기. 그림이 없거나 viewBox를 읽을 수 없으면 null이다.
function drawingOf(sheet: Element) {
  const svg = sheet.querySelector('svg[role=img]')
  const [, , width, height] = (svg?.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number)
  return svg && width && height ? { svg, width, height } : null
}

export function NotebookBook({ anchor, children, navigationKey }: {
  anchor: string
  children: ReactNode
  navigationKey: string
}) {
  const viewport = useRef<HTMLDivElement>(null)
  const flow = useRef<HTMLDivElement>(null)
  const end = useRef<HTMLSpanElement>(null)
  const touch = useRef<{ x: number; y: number }>()
  const [layout, setLayout] = useState({ pages: 1, pagesPerSpread: 1 })
  const [spread, setSpread] = useState(0)
  const [bookHost, setBookHost] = useState<HTMLElement | null>(null)
  const turnRef = useRef<(direction: -1 | 1) => boolean>(() => false)

  const showElement = useCallback((element: Element) => {
    const width = viewport.current?.clientWidth
    const start = flow.current?.getBoundingClientRect().left
    const firstFragment = element.getClientRects()[0]
    if (!width || start === undefined || !firstFragment) return
    setSpread(Math.max(0, Math.floor((firstFragment.left - start + 1) / width)))
  }, [])

  // 포커스가 지금 펼침 안에 조금이라도 보이면 쪽을 그대로 두고, 완전히 밖에 있을 때만 그쪽으로 넘긴다.
  // 평범한 글자를 눌러 tabIndex=-1 article이 포커스를 받아도 쪽이 바뀌지 않게 하려는 것이다.
  const revealFocus = useCallback((element: Element) => {
    const box = viewport.current?.getBoundingClientRect()
    const visible = !!box && Array.from(element.getClientRects()).some((fragment) =>
      Math.min(fragment.right, box.right) > Math.max(fragment.left, box.left)
      && Math.min(fragment.bottom, box.bottom) > Math.max(fragment.top, box.top))
    if (!visible) showElement(element)
  }, [showElement])

  // 채점 해설처럼 내용이 바뀌면 쪽을 다시 재고 새 도식도 관찰한다.
  useLayoutEffect(() => {
    const windowOfPages = viewport.current
    setBookHost(windowOfPages?.closest('.notebook-reading')?.parentElement ?? null)
    const columns = flow.current
    const last = end.current
    if (!windowOfPages || !columns || !last) return

    function measure(changedSheets?: Set<Element>) {
      if (!windowOfPages || !columns || !last || !windowOfPages.clientWidth) return
      // 도식 종이를 통째로 맞춘 뒤 남는 간격을 괘선 칸에 맞춘다.
      const step = parseFloat(getComputedStyle(columns).lineHeight)
      const pageHeight = windowOfPages.clientHeight
      const phone = window.matchMedia?.(PHONE_BOOK_QUERY).matches ?? false
      if (step > 0 && pageHeight > step) {
        columns.querySelectorAll<HTMLElement>('.notebook-book-figure').forEach((figure) => {
          const sheet = figure.firstElementChild
          if (!(sheet instanceof HTMLElement) || (changedSheets && !changedSheets.has(sheet))) return
          const maxHeight = pageHeight - 16
          figure.style.removeProperty('--notebook-figure-zoom')
          figure.style.removeProperty('--notebook-figure-drawing-max')
          // 휴대폰에서는 모든 도표를, 넓은 화면에서는 줄여도 작은 도표만 눌러서 크게 본다(NotebookFigure).
          figure.toggleAttribute('data-enlarge', phone)
          // 도식도 표도 다음 쪽으로 나누지 않고 한 쪽에 맞춘다(ADR-066).
          if (figure.getBoundingClientRect().height > maxHeight) {
            // zoom은 종이 폭을 채우면서 해설의 줄과 버튼을 다시 배치한다.
            let fits = 0
            let tooLarge = 1
            for (let attempt = 0; attempt < 7; attempt++) {
              const zoom = (fits + tooLarge) / 2
              figure.style.setProperty('--notebook-figure-zoom', String(zoom))
              if (figure.getBoundingClientRect().height <= maxHeight) fits = zoom
              else tooLarge = zoom
            }
            figure.style.setProperty('--notebook-figure-zoom', String(fits))
            const drawing = phone ? null : drawingOf(sheet)
            const drawn = drawing?.svg.getBoundingClientRect()
            // 높이 상한(max-height)에 걸리면 폭이 남아도 작게 그려지므로 배율은 폭과 높이 가운데 작은 쪽이다.
            let scale = drawing && drawn ? Math.min(drawn.width / drawing.width, drawn.height / drawing.height) : fits
            if (drawing && scale < READABLE_DRAWING_SCALE) {
              // 종이를 조금씩 더 줄이면서, 그림을 접어 잰 나머지 자리를 모두 그림에 준다. 읽을 만해지면 멈춘다.
              for (let percent = 100; percent >= SMALLEST_CAPTION_ZOOM * 100 && scale < READABLE_DRAWING_SCALE; percent -= 5) {
                const zoom = percent / 100
                figure.style.setProperty('--notebook-figure-zoom', String(zoom))
                figure.style.setProperty('--notebook-figure-drawing-max', '0px')
                const room = Math.max(0, maxHeight - figure.getBoundingClientRect().height - 4)
                scale = Math.min(drawing.svg.getBoundingClientRect().width / drawing.width, room / drawing.height)
                figure.style.setProperty('--notebook-figure-drawing-max', `${room / zoom}px`)
              }
            }
            if (scale < READABLE_DRAWING_SCALE) figure.toggleAttribute('data-enlarge', true)
          }

          const { height } = figure.getBoundingClientRect()
          const rest = Math.min(Math.ceil(height / step - 0.01) * step, maxHeight) - height
          figure.style.setProperty('--notebook-figure-rest', `${Math.max(0, rest)}px`)
        })
        // 단계 그림(ADR-050)은 줄이지 않고, 위아래를 합쳐 8px 이상 띄우는 괘선 칸을 채운다. 띄운 자리는 CSS가 위아래로 나눈다.
        columns.querySelectorAll<HTMLElement>('.concept-list li figure').forEach((figure) => {
          const { height } = figure.getBoundingClientRect()
          figure.style.setProperty('--notebook-figure-rest', `${Math.ceil((height + 8) / step) * step - height}px`)
        })
      }
      const pagesPerSpread = Number(getComputedStyle(columns).columnCount) || 1
      const columnWidth = windowOfPages.clientWidth / pagesPerSpread
      const offset = last.getBoundingClientRect().left - columns.getBoundingClientRect().left
      const pages = Math.max(1, Math.floor((offset + 1) / columnWidth) + 1)
      setLayout((previous) => previous.pages === pages && previous.pagesPerSpread === pagesPerSpread
        ? previous
        : { pages, pagesPerSpread })
      setSpread((previous) => Math.min(previous, Math.ceil(pages / pagesPerSpread) - 1))
    }

    const measureAll = () => measure()
    measureAll()
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver((entries) => {
      const targets = new Set(entries.map(({ target }) => target))
      measure(targets.has(windowOfPages) ? undefined : targets)
      const focused = document.activeElement
      if (focused && entries.some(({ target }) => target !== windowOfPages && target.contains(focused))) {
        revealFocus(focused)
      }
    })
    observer?.observe(windowOfPages)
    columns.querySelectorAll('.notebook-book-figure > *')
      .forEach((element) => observer?.observe(element))
    document.fonts?.addEventListener('loadingdone', measureAll)
    window.addEventListener('resize', measureAll)
    return () => {
      observer?.disconnect()
      document.fonts?.removeEventListener('loadingdone', measureAll)
      window.removeEventListener('resize', measureAll)
    }
  }, [children, revealFocus])

  useLayoutEffect(() => {
    if (!anchor) return
    let id: string
    try {
      id = decodeURIComponent(anchor.slice(1))
    } catch {
      return
    }
    const target = document.getElementById(id)
    if (!target) return
    if (flow.current?.contains(target)) {
      showElement(target)
      if (document.fonts?.status === 'loading') {
        void document.fonts.ready.then(() => {
          if (document.activeElement === target) showElement(target)
        })
      }
    } else {
      target.scrollIntoView()
    }
    target.focus({ preventScroll: true })
  }, [anchor, navigationKey, showElement])

  const firstPage = spread * layout.pagesPerSpread + 1
  const lastPage = Math.min(layout.pages, firstPage + layout.pagesPerSpread - 1)
  const pageLabel = firstPage === lastPage ? firstPage : `${firstPage}–${lastPage}`
  const lastSpread = Math.ceil(layout.pages / layout.pagesPerSpread) - 1

  function turn(direction: -1 | 1): boolean {
    const target = spread + direction
    if (target < 0 || target > lastSpread) return false

    flushSync(() => setSpread(target))
    return true
  }

  function clickTurn(button: HTMLButtonElement, direction: -1 | 1) {
    if (!turn(direction) || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    button.firstElementChild?.animate?.([
      { backgroundColor: 'var(--turn-button-pressed-fill)' },
      { backgroundColor: 'var(--turn-button-fill)' },
    ], { duration: 150, easing: 'ease-out' })
  }

  useLayoutEffect(() => {
    turnRef.current = turn
  })

  useEffect(() => {
    function isEditable(node: EventTarget | Element | null): boolean {
      if (!(node instanceof Element)) return false
      if (node.closest('input, textarea, select')) return true
      const editable = node.closest('[contenteditable]')
      return !!editable && editable.getAttribute('contenteditable')?.toLowerCase() !== 'false'
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      if (event.defaultPrevented || event.isComposing) return
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (isEditable(event.target) || isEditable(document.activeElement)) return
      if (turnRef.current(event.key === 'ArrowLeft' ? -1 : 1)) event.preventDefault()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  const stationaryLayers = (
    <>
      <div aria-hidden="true" className="notebook-book-frame">
        <div className="notebook-book-base">
          <span className="notebook-book-spine" />
          <span className="notebook-book-cover" />
          <span className="notebook-book-cover notebook-book-cover-back" />
        </div>
        <div className="notebook-book-roll" />
      </div>
      <nav aria-label="쪽 넘기기" className="notebook-book-controls">
        <button aria-controls="notebook-book" aria-disabled={spread === 0} aria-label="이전 쪽" onClick={(event) => clickTurn(event.currentTarget, -1)} type="button">
          <span aria-hidden="true" className="notebook-turn-button-face" />
        </button>
        <output aria-live="polite" className="notebook-count sr-only">{pageLabel} / {layout.pages}쪽</output>
        <button aria-controls="notebook-book" aria-disabled={spread === lastSpread} aria-label="다음 쪽" onClick={(event) => clickTurn(event.currentTarget, 1)} type="button">
          <span aria-hidden="true" className="notebook-turn-button-face" />
        </button>
      </nav>
    </>
  )

  return (
    <>
      <div aria-hidden="true" className="notebook-book-paper" />
      <div
        aria-label="책 본문"
        className="notebook-book-viewport"
        id="notebook-book"
        onFocus={(event) => {
          if (event.target !== event.currentTarget) revealFocus(event.target)
        }}
        onTouchCancel={() => { touch.current = undefined }}
        onTouchEnd={(event) => {
          const start = touch.current
          touch.current = undefined
          if (!start || event.touches.length) return
          const { clientX, clientY } = event.changedTouches[0]
          const distance = clientX - start.x
          if (Math.abs(distance) > 50 && Math.abs(distance) > 1.5 * Math.abs(clientY - start.y)) {
            turn(distance > 0 ? -1 : 1)
          }
        }}
        onTouchStart={(event) => {
          const { clientX, clientY } = event.touches[0]
          touch.current = event.touches.length === 1 ? { x: clientX, y: clientY } : undefined
        }}
        ref={viewport}
        role="region"
        tabIndex={0}
      >
        {/* translate 같은 transform은 안쪽 position: fixed(약어 풀이 쪽지)를 자기에게 붙이므로 상대 위치로 옮긴다. */}
        <div className="notebook-book-flow" ref={flow} style={{ '--notebook-spread': spread } as CSSProperties}>
          {children}
          <span aria-hidden="true" className="notebook-book-last" ref={end} />
        </div>
      </div>
      {bookHost ? createPortal(stationaryLayers, bookHost) : stationaryLayers}
      <div className="notebook-book-footer">
        <span aria-hidden="true" className="notebook-book-page-left">{firstPage} / {layout.pages}</span>
        {lastPage > firstPage && (
          <span aria-hidden="true" className="notebook-book-page-right">{lastPage} / {layout.pages}</span>
        )}
        <span className="notebook-book-credit sr-only">글꼴: 산돌 미생체</span>
      </div>
    </>
  )
}
