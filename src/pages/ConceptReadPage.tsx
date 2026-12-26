import { Fragment, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { ConceptList } from '../components/ConceptList'
import { NotebookBook } from '../components/NotebookBook'
import { NotebookSuperscripts } from '../components/NotebookSuperscripts'
import { useProgress } from '../hooks/useProgress'
import { useSubject } from '../hooks/useSubject'
import { DRILL_TITLES, drillKindForTopic } from '../lib/drill'
import { adjacentTopics, followReadLink, tableShortcutButtonId, tableShortcutListId } from '../lib/navigation'
import type { Question, Topic } from '../types/content'
import type { DrillKind } from '../types/drill'

interface ConceptReadPageProps {
  topics?: Topic[]
  questions?: Question[]
  markRead?: (topicId: string) => void
}

const primaryButtonClass = 'inline-flex min-h-[44px] items-center rounded-md bg-neutral-100 px-4 py-2 text-neutral-900 transition-colors hover:bg-white'

const bookmarkLinkClass = 'inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-center'

// 900px 아래의 연습 책갈피 글. 책갈피 일곱 장이 한 줄에 들도록 짧게 쓰고, 넓은 화면에서만 나머지(「번호」·「연습하기」)를 붙인다.
const drillBookmarkShortLabels: Record<DrillKind, string> = {
  ip: 'IP 계산',
  ports: '포트',
}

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
  const { prev, next } = adjacentTopics(topics, topicId)

  useEffect(() => {
    if (topicId && topic) markRead(topicId)
  }, [markRead, topic, topicId])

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
  // 반복 연습이 다루는 개념을 읽는 주제에는 그 연습으로 가는 책갈피를 하나 더 단다(ADR-061).
  const drillKind = subject.drill ? drillKindForTopic(topic.id) : null

  const primaryLink = (
    <Link
      className={bookmarkLinkClass}
      id={hasQuestions ? 'read-quiz-link' : undefined}
      onClick={(event) => {
        if (hasQuestions) followReadLink(event, navigate, primaryAction.to, key)
      }}
      to={primaryAction.to}
    >
      {hasQuestions ? (
        <span><span className="hidden min-[900px]:inline">확인 </span>문제 풀기</span>
      ) : primaryAction.label}
    </Link>
  )

  // 주제 머리는 책 본문의 첫머리에 쓴다. 책 위쪽에 따로 두면 쪽을 넘겨도 제목이 남는다.
  const contents = (
    <>
      <header className="concept-book-head">
        <div className="flex items-start justify-between gap-3">
          <h1 className="notebook-title text-2xl font-semibold text-title">
            {/* 크게 쓴 노트 제목은 좁은 쪽에서 줄이 바뀐다. 가운뎃점으로 이은 영문 이름이 낱말 가운데에서 끊기지 않게 점 뒤에 자리를 둔다. */}
            {topic.title.split(/(?<=·)/).map((part, index) => (
              <Fragment key={index}>{index > 0 && <wbr />}{part}</Fragment>
            ))}
          </h1>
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

      <ConceptList book concepts={topic.concepts} glossary={subject.visualsByTopicId[topic.id]?.glossary} headingLevel={2} />

      {!hasQuestions && (
        <p className="text-[15px] leading-7 text-muted">이 주제의 확인 문제는 준비 중입니다.</p>
      )}
    </>
  )

  return (
    <section className="notebook notebook-reading concept-book max-w-2xl space-y-4 break-keep break-anywhere sm:space-y-8">
      {notebookBookmarkSlot && createPortal(
        <nav aria-label="노트 책갈피" className="notebook-bookmarks">
          <div className="notebook-study-bookmarks">
            {drillKind && (
              <Link className={`${bookmarkLinkClass} notebook-bookmark-practice`} to={`/${subject.id}/drill/${drillKind}`}>
                <span>
                  {drillBookmarkShortLabels[drillKind]}
                  <span className="hidden min-[900px]:inline">
                    {DRILL_TITLES[drillKind].slice(drillBookmarkShortLabels[drillKind].length)} 연습하기
                  </span>
                </span>
              </Link>
            )}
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
      <NotebookSuperscripts>
        <NotebookBook anchor={hash} navigationKey={key}>{contents}</NotebookBook>
      </NotebookSuperscripts>
    </section>
  )
}
