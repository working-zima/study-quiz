import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { ConceptList } from '../components/ConceptList'
import { NotebookBook } from '../components/NotebookBook'
import { NotebookSuperscripts } from '../components/NotebookSuperscripts'
import { useProgress } from '../hooks/useProgress'
import { useSubject } from '../hooks/useSubject'
import { adjacentTopics, followReadLink, tableShortcutButtonId, tableShortcutListId } from '../lib/navigation'
import type { Question, Topic } from '../types/content'

interface ConceptReadPageProps {
  topics?: Topic[]
  questions?: Question[]
  markRead?: (topicId: string) => void
}

const previousIcon = (
  <svg aria-hidden="true" fill="none" height="20" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" width="20">
    <path d="M15 19l-7-7 7-7" />
  </svg>
)

const nextIcon = (
  <svg aria-hidden="true" fill="none" height="20" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" width="20">
    <path d="M9 5l7 7-7 7" />
  </svg>
)

const primaryButtonClass = 'inline-flex min-h-[44px] items-center rounded-md bg-neutral-100 px-4 py-2 text-neutral-900 transition-colors hover:bg-white'

const ghostLinkClass = 'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md px-3 py-2 text-neutral-400 transition-colors hover:text-neutral-100 sm:px-4'
const bookmarkLinkClass = 'inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-center'

// 감싼 줄의 -ml-4가 px-4를 상쇄해 첫 링크 글이 제목과 같은 세로선에 선다(UI_GUIDE 「돌아가기」와 같은 셈).
const shortcutLinkClass = 'inline-flex min-h-[44px] items-center rounded-md px-4 py-2 text-sm text-neutral-400 transition-colors hover:text-neutral-100'

const importanceLabel = {
  3: { label: '★★★', className: 'text-importance-high' },
  2: { label: '★★☆', className: 'text-importance-medium' },
} as const

export function ConceptReadPage({ topics: providedTopics, questions: providedQuestions, markRead: providedMarkRead }: ConceptReadPageProps) {
  const subject = useSubject()
  const topics = providedTopics ?? subject.topics
  const questions = providedQuestions ?? subject.questions
  const { topicId } = useParams()
  const { hash, key, state } = useLocation()
  const navigate = useNavigate()
  const notebookBookmarkSlot = useOutletContext<HTMLDivElement | null>()
  const fromMobileShortcutList = hash === `#${tableShortcutListId}` && state?.readOrigin?.focusId === tableShortcutButtonId
  const { markRead: storedMarkRead } = useProgress()
  const markRead = providedMarkRead ?? storedMarkRead
  const topic = topics.find((candidate) => candidate.id === topicId)
  const notebook = subject.id === 'network' && topic?.id === 'ip-addressing'
  const { prev, next } = adjacentTopics(topics, topicId)

  useEffect(() => {
    if (topicId && topic) markRead(topicId)
  }, [markRead, topic, topicId])

  // 검색 결과가 개념 하나를 지목해 들어오는 경로와, 주제 머리의 표 바로 가기가 같은 화면의 표를 지목하는 경로다(ADR-020).
  // `Layout`은 해시가 있으면 맨 위로 되돌리지 않으므로 여기서 스크롤과 초점을 함께 옮긴다.
  // 같은 바로 가기를 다시 누르면 해시는 그대로이고 key만 바뀐다. 그때도 다시 옮긴다.
  useEffect(() => {
    if (!hash || notebook) return

    // 개념 id는 `aws-core-services.ec2`처럼 점을 품는다. CSS 선택자로 읽으면
    // 점이 클래스 구분자로 해석되므로 getElementById로 찾는다.
    let id: string
    try {
      id = decodeURIComponent(hash.slice(1))
    } catch {
      return
    }
    const target = document.getElementById(id)
    target?.scrollIntoView()
    target?.focus({ preventScroll: true })
  }, [hash, key, notebook])

  // iOS 26 Safari는 툴바가 접혀도 하단 sticky 요소를 따라 내리지 않아 바 밑에 본문이 비친다(ADR-052).
  // 툴바처럼 내릴 때 숨기고 올릴 때 보인다. 맨 위에서 튕기는 스크롤(음수 → 0)은 내림으로 치지 않는다.
  // 들어온 직후의 첫 스크롤은 브라우저·`Layout`이 옮긴 것(뒤로 가기의 위치 복원, 맨 위로, 앵커)이라 기준점으로만 쓴다.
  const [scrollingDown, setScrollingDown] = useState(false)
  useEffect(() => {
    if (notebook) return
    let lastY: number | null = null
    function handleScroll() {
      const y = window.scrollY
      if (lastY !== null && y !== lastY) setScrollingDown(y > 0 && y > lastY)
      lastY = y
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [notebook])

  if (!topic) {
    return (
      <section className="max-w-2xl space-y-8 break-keep break-anywhere">
        <div className="space-y-3">
          <h1 className="text-2xl font-semibold text-title">주제를 찾을 수 없습니다.</h1>
          <p className="text-[15px] leading-7 text-neutral-300">요청한 학습 주제가 존재하지 않습니다.</p>
        </div>
        <Link className={primaryButtonClass} to={`/${subject.id}`}>
          주제 목록으로 돌아가기
        </Link>
      </section>
    )
  }

  const importance = topic.importance === 0 ? null : importanceLabel[topic.importance]

  // 표에 shortcut이 있으면 주제 머리에서 그 표로 바로 가는 링크를 둔다. 주소는 이 주제 그대로에 해시만 붙는다.
  const shortcuts = Object.values(subject.visualsByTopicId[topic.id]?.tables ?? {}).flatMap(({ shortcut }) => (shortcut ? [shortcut] : []))
  // 개념은 들어왔지만 확인 문제가 아직 없는 주제가 있다. 그 주제에서 주 액션을 확인 문제로 두면
  // 개념을 다 읽은 학습자가 "아직 확인 문제가 없습니다" 안내 화면에 갇힌다. 갈 곳을 주 액션으로 둔다.
  const hasQuestions = questions.some((question) => question.topicId === topic.id)
  const onward = next
    ? { to: `/${subject.id}/topic/${next.id}`, label: '다음 주제 이어가기' }
    : { to: `/${subject.id}`, label: '주제 목록으로 돌아가기' }
  const primaryAction = hasQuestions
    ? { to: `/${subject.id}/topic/${topic.id}/quiz`, label: '확인 문제 풀기' }
    : onward

  const primaryLink = (
    <Link
      className={notebook ? bookmarkLinkClass : primaryButtonClass}
      id={hasQuestions ? 'read-quiz-link' : undefined}
      onClick={(event) => {
        if (hasQuestions) followReadLink(event, navigate, primaryAction.to, key)
      }}
      to={primaryAction.to}
    >
      {notebook && hasQuestions ? (
        <span><span className="hidden min-[900px]:inline">확인 </span>문제 풀기</span>
      ) : primaryAction.label}
    </Link>
  )

  const contents = (
    <>
      <ConceptList book={notebook} concepts={topic.concepts} glossary={subject.visualsByTopicId[topic.id]?.glossary} headingLevel={2} />

      {!hasQuestions && (
        <p className="text-[15px] leading-7 text-muted">이 주제의 확인 문제는 준비 중입니다.</p>
      )}

      {!notebook && (
        <div className={`sticky bottom-0 -mx-5 border-t border-border bg-page px-5 py-3 sm:mx-0 sm:px-0 ${scrollingDown ? 'max-sm:static' : ''}`}>
          <div className="flex items-center justify-between gap-3">
            {prev ? (
              <Link aria-label="이전 주제" className={ghostLinkClass} to={`/${subject.id}/topic/${prev.id}`}>
                {previousIcon}
              </Link>
            ) : (
              <span aria-hidden="true" className={`${ghostLinkClass} text-neutral-500`}>
                {previousIcon}
              </span>
            )}
            {primaryLink}
            {next ? (
              <Link aria-label="다음 주제" className={ghostLinkClass} to={`/${subject.id}/topic/${next.id}`}>
                {nextIcon}
              </Link>
            ) : (
              <span aria-hidden="true" className={`${ghostLinkClass} text-neutral-500`}>
                {nextIcon}
              </span>
            )}
          </div>
        </div>
      )}
    </>
  )

  return (
    <section className={`max-w-2xl space-y-4 break-keep break-anywhere sm:space-y-8${notebook ? ' notebook notebook-reading' : ''}`}>
      <header className="space-y-1 sm:space-y-3">
        <div className="flex items-start justify-between gap-3">
          <h1 className="notebook-title text-2xl font-semibold text-title">{topic.title}</h1>
          {importance && <span className={`shrink-0 text-sm ${importance.className}`}>{importance.label}</span>}
        </div>
        {shortcuts.length > 0 && (
          <nav aria-label="표 바로 가기" className="-ml-4 flex scroll-mt-24 flex-wrap" id={tableShortcutListId} tabIndex={-1}>
            {shortcuts.map((shortcut) => {
              const shortcutHash = `#${shortcut.id}`
              const to = `/${subject.id}/topic/${topic.id}${shortcutHash}`
              const keepOrigin = fromMobileShortcutList || hash === shortcutHash
              return (
                <Link
                  className={shortcutLinkClass}
                  id={`table-shortcut-${shortcut.id}`}
                  key={shortcut.id}
                  onClick={(event) => {
                    if (!keepOrigin) followReadLink(event, navigate, to, key)
                  }}
                  replace={keepOrigin}
                  state={keepOrigin ? state : undefined}
                  to={to}
                >
                  {shortcut.label}
                </Link>
              )
            })}
          </nav>
        )}
      </header>

      {notebook && notebookBookmarkSlot && createPortal(
        <nav aria-label="노트 책갈피" className="notebook-bookmarks">
          <div className="notebook-study-bookmarks">
            <Link className={`${bookmarkLinkClass} notebook-bookmark-practice`} to={`/${subject.id}/drill/ip`}>
              <span>IP 계산<span className="hidden min-[900px]:inline"> 연습하기</span></span>
            </Link>
            {(hasQuestions || !next) && primaryLink}
          </div>
          {(prev || next) && (
            <div className="notebook-section-bookmarks">
              {prev && <Link className={bookmarkLinkClass} to={`/${subject.id}/topic/${prev.id}`}>이전 섹션</Link>}
              {next && <Link className={bookmarkLinkClass} to={`/${subject.id}/topic/${next.id}`}>다음 섹션</Link>}
            </div>
          )}
        </nav>,
        notebookBookmarkSlot,
      )}
      {notebook ? (
        <NotebookSuperscripts>
          <NotebookBook anchor={hash} navigationKey={key}>{contents}</NotebookBook>
        </NotebookSuperscripts>
      ) : contents}
    </section>
  )
}
