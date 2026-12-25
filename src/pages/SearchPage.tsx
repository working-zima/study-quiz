import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { BackButton } from '../components/BackButton'
import { NotebookBook } from '../components/NotebookBook'
import { useSubject } from '../hooks/useSubject'
import { searchContent, splitBodyOnly, stripEmphasis } from '../lib/search'
import type { SearchHit } from '../lib/search'
import type { Topic } from '../types/content'

interface SearchPageProps {
  topics?: Topic[]
}

const cardClass = 'notebook-card notebook-card-wide notebook-card-taped'
const toggleClass = 'notebook-text-action notebook-text-muted min-h-[44px]'
const bodyHitsPanelId = 'search-body-hits'

const chevronDownIcon = (
  <svg aria-hidden="true" fill="none" height="20" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" width="20">
    <path d="M6 9l6 6 6-6" />
  </svg>
)

const chevronUpIcon = (
  <svg aria-hidden="true" fill="none" height="20" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" width="20">
    <path d="M18 15l-6-6-6 6" />
  </svg>
)

export function SearchPage({ topics: providedTopics }: SearchPageProps) {
  const subject = useSubject()
  const topics = providedTopics ?? subject.topics
  const { state } = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const hasQuery = query.trim().length > 0
  const hits = searchContent(topics, query)
  const { primary, bodyOnly } = splitBodyOnly(hits, query)
  // 접는 목적은 이름·요약 히트를 본문 히트 위에 남기는 것이다. 남길 것이 없으면
  // 접지 않는다 — 빈 목록과 펼치기만 남으면 결과가 없는 것처럼 보인다.
  const shownHits = primary.length > 0 ? primary : bodyOnly
  const foldedHits = primary.length > 0 ? bodyOnly : []
  // 펼친 질의를 들고 있는다. 질의가 바뀌면 앞 질의에서 펼친 상태가 남지 않는다
  // (UI_GUIDE "개념 펼치기"가 문항을 옮길 때 닫는 것과 같은 규칙이다).
  const [openedFor, setOpenedFor] = useState<string | null>(null)
  const foldedOpen = openedFor === query

  function renderHit(hit: SearchHit) {
    return hit.kind === 'concept' ? (
      <Link
        className={cardClass}
        key={hit.concept.id}
        to={`/${subject.id}/topic/${hit.topic.id}#${hit.concept.id}`}
      >
        <span className="notebook-card-title">{hit.concept.name}</span>
        <span className="notebook-card-sub">{hit.topic.title}</span>
        <span className="notebook-card-summary">{stripEmphasis(hit.concept.summary)}</span>
      </Link>
    ) : (
      <Link className={cardClass} key={hit.topic.id} to={`/${subject.id}/topic/${hit.topic.id}`}>
        <span className="notebook-card-title">{hit.topic.title}</span>
        <span className="notebook-card-sub">주제</span>
      </Link>
    )
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.value
    // replace가 없으면 글자 수만큼 히스토리가 쌓여 뒤로 가기가 한 글자씩 되감긴다.
    setSearchParams(next === '' ? {} : { q: next }, { replace: true, state })
  }

  return (
    <section className="notebook notebook-reading list-book break-keep break-anywhere">
      <NotebookBook anchor="" navigationKey="search">
        <div className="list-book-back"><BackButton /></div>
        <div className="list-book-title notebook-line">
          <h1 className="notebook-title text-2xl font-semibold text-title">검색</h1>
          {hasQuery && <span className="text-muted">결과 {hits.length}개</span>}
        </div>
        {/* 테두리 없이 괘선 위에 쓰고, 그 괘선만 진하게 그어 밑줄로 삼는다. */}
        <div className="list-book-search notebook-line">
          <input
            aria-label="개념·주제 검색"
            autoFocus
            onChange={handleChange}
            placeholder="개념·주제 검색"
            type="text"
            value={query}
          />
        </div>

        {!hasQuery ? (
          <p className="list-book-section text-muted">
            개념 이름이나 주제 이름을 입력하면 결과가 여기에 나옵니다.
          </p>
        ) : hits.length === 0 ? (
          <p className="list-book-section text-muted">검색 결과가 없습니다.</p>
        ) : (
          <div className="list-book-section">
            {shownHits.map(renderHit)}
            {foldedHits.length > 0 && (
              <>
                <div className="notebook-line">
                  <button
                    aria-controls={bodyHitsPanelId}
                    aria-expanded={foldedOpen}
                    className={toggleClass}
                    onClick={() => setOpenedFor(foldedOpen ? null : query)}
                    type="button"
                  >
                    {foldedOpen ? chevronUpIcon : chevronDownIcon}
                    본문에서 {foldedHits.length}개 더 찾음
                  </button>
                </div>
                {foldedOpen && (
                  <div id={bodyHitsPanelId}>
                    {foldedHits.map(renderHit)}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </NotebookBook>
    </section>
  )
}
