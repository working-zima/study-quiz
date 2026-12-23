import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { NavLink, Outlet, useLocation, useMatch, useNavigate, useNavigationType } from 'react-router-dom'
import { useOptionalSubject } from '../hooks/useSubject'
import { registerLogoTap } from '../lib/keyword-quiz'
import { followReadLink, tableShortcutButtonId, tableShortcutListId, type ReadNavigationOrigin } from '../lib/navigation'

const linkClassName = ({ isActive }: { isActive: boolean }, compact: boolean) =>
  `inline-flex min-h-[44px] items-center whitespace-nowrap px-4 py-2 text-sm transition-colors hover:text-title ${isActive ? 'text-title' : 'text-muted'}${compact ? ' max-sm:px-2.5' : ''}`

export function Layout() {
  const { hash, key, pathname, search, state } = useLocation()
  const navigationType = useNavigationType()
  const navigate = useNavigate()
  const logoTaps = useRef<number[]>([])
  const previousReadOrigin = useRef<ReadNavigationOrigin>()
  const [notebookBookmarkSlot, setNotebookBookmarkSlot] = useState<HTMLDivElement | null>(null)
  // 과목 컨텍스트로 공용 링크를 정한다. 모바일 표 버튼은 바로 가기가 있는 읽기 화면에서만 보인다.
  const subject = useOptionalSubject()
  const topicId = useMatch('/:subjectId/topic/:topicId')?.params.topicId
  const notebookTopic = useMatch('/network/topic/ip-addressing/*')
  const notebookDrill = useMatch('/network/drill/ip')
  const hasTableShortcuts = !!topicId && Object.values(subject?.visualsByTopicId[topicId]?.tables ?? {}).some(({ shortcut }) => shortcut)

  useEffect(() => {
    const origin = previousReadOrigin.current
    previousReadOrigin.current = state?.readOrigin
    if (navigationType === 'POP') {
      // 바로 떠난 기록이 현재 읽기 기록을 출발점으로 가리킬 때 복원한다.
      if (origin?.key === key) {
        window.scrollTo(0, origin.scrollY)
        document.getElementById(origin.focusId)?.focus({ preventScroll: true })
      }
      return
    }
    // 목적지가 앵커를 지정했으면 스크롤 주인은 그 화면이다(ADR-020).
    // 여기서 0으로 되돌리면 착지 직후 개념 위치가 지워진다.
    if (hash) return

    window.scrollTo(0, 0)
  }, [hash, key, navigationType, state])

  // 로고 연속 탭은 숨은 키워드 퀴즈의 유일한 입구다(ADR-040). 그 밖의 탭은 평소처럼 로고 링크로 간다.
  // 키워드 퀴즈가 없는 과목과 과목 밖에서는 탭을 세지 않는다.
  function handleLogoClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!subject?.hasKeywordQuiz) return
    const { taps, unlocked } = registerLogoTap(logoTaps.current, Date.now())
    logoTaps.current = taps
    if (!unlocked) return
    event.preventDefault()
    navigate(`/${subject.id}/keywords`)
  }

  return (
    <div className={`min-h-screen bg-page text-body${notebookTopic || notebookDrill ? ' notebook-page' : ''}`}>
      <header className="sticky top-0 border-b border-border bg-page">
        <div className="px-5 py-4 sm:px-8">
          <div className="mx-auto flex max-w-3xl items-center justify-between">
            <NavLink className="inline-flex min-h-[44px] items-center whitespace-nowrap text-base font-medium text-title" onClick={handleLogoClick} to={subject ? `/${subject.id}` : '/'}>
              {notebookTopic && topicId ? (
                <>
                  <span className="hidden min-[900px]:inline">{subject?.title}</span>
                  <span className="min-[900px]:hidden">목록</span>
                </>
              ) : (subject?.title ?? 'Study Quiz')}
            </NavLink>
            {/* 검색·복습은 과목 안의 기능이라 과목 목록 화면에는 갈 곳이 없다. */}
            {subject && (
              <nav aria-label="주요 내비게이션" className="flex items-center gap-1">
                {hasTableShortcuts && (
                  <button
                    aria-controls={tableShortcutListId}
                    aria-label="표 바로 가기 목록"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-sm text-muted hover:text-title sm:hidden"
                    id={tableShortcutButtonId}
                    onClick={() => {
                      const listHash = `#${tableShortcutListId}`
                      const fromMobileList = hash === listHash && state?.readOrigin?.focusId === tableShortcutButtonId
                      const readOrigin: ReadNavigationOrigin = fromMobileList
                        ? state.readOrigin
                        : { key, scrollY: window.scrollY, focusId: tableShortcutButtonId }
                      navigate({ pathname, search, hash: listHash }, {
                        replace: fromMobileList,
                        state: { readOrigin },
                      })
                    }}
                    type="button"
                  >
                    표
                  </button>
                )}
                <NavLink
                  className={(state) => linkClassName(state, hasTableShortcuts)}
                  id="subject-search-link"
                  onClick={(event) => {
                    if (topicId) followReadLink(event, navigate, `/${subject.id}/search`, key)
                  }}
                  to={`/${subject.id}/search`}
                >
                  검색
                </NavLink>
                <NavLink
                  className={(state) => linkClassName(state, hasTableShortcuts)}
                  id="subject-review-link"
                  onClick={(event) => {
                    if (topicId) followReadLink(event, navigate, `/${subject.id}/review`, key)
                  }}
                  to={`/${subject.id}/review`}
                >
                  복습
                </NavLink>
              </nav>
            )}
            {notebookTopic && <div className="notebook-bookmark-slot" hidden={!topicId} ref={setNotebookBookmarkSlot} />}
          </div>
        </div>
      </header>
      <main className="px-5 py-8 sm:px-8">
        <div className="mx-auto max-w-3xl"><Outlet context={notebookBookmarkSlot} /></div>
      </main>
    </div>
  )
}
