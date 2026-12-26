import { Fragment } from 'react'
import { createPortal } from 'react-dom'
import { Link, useOutletContext } from 'react-router-dom'
import { NotebookBook } from '../components/NotebookBook'
import { useProgress } from '../hooks/useProgress'
import { useSubject } from '../hooks/useSubject'
import { overallPercent, topicStats } from '../lib/stats'
import type { Question, Topic } from '../types/content'
import type { Progress } from '../types/progress'

interface TopicListPageProps {
  topics?: Topic[]
  questions?: Question[]
  progress?: Progress
}

const importanceLabel = {
  3: { label: '★★★', className: 'text-importance-high' },
  2: { label: '★★☆', className: 'text-importance-medium' },
} as const

// 가운뎃점으로 이은 긴 이름(ElastiCache·DAX·Neptune…)은 좁은 카드에서 낱말 가운데가 끊기기 쉽다. 가운뎃점 뒤에서 먼저 줄을 바꾼다.
// <wbr>을 이름 계산에서 띄어쓰기로 읽는 환경이 있어, 제목에는 원래 이름을 aria-label로 단다.
function breakAfterMiddleDots(title: string) {
  return title.split('·').map((part, index) => (
    <Fragment key={index}>{index > 0 && <>·<wbr /></>}{part}</Fragment>
  ))
}

export function TopicListPage({
  topics: providedTopics,
  questions: providedQuestions,
  progress: providedProgress,
}: TopicListPageProps) {
  const subject = useSubject()
  const topics = providedTopics ?? subject.topics
  const questions = providedQuestions ?? subject.questions
  const { progress: storedProgress } = useProgress()
  const progress = providedProgress ?? storedProgress
  const stats = topicStats(topics, questions, progress)
  const percent = overallPercent(stats)
  const notebookBookmarkSlot = useOutletContext<HTMLDivElement | null>()

  return (
    <section className="notebook notebook-reading list-book break-keep break-anywhere">
      {/* 첫 화면(과목 목록)으로 가는 길은 머리의 책갈피 자리에 꽂는다. 과목 이름 책갈피 바로 옆에 선다. */}
      {notebookBookmarkSlot && createPortal(
        <nav aria-label="노트 책갈피" className="notebook-bookmarks">
          <div>
            <Link className="notebook-bookmark-subjects inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-center" to="/">
              모든 과목
            </Link>
          </div>
        </nav>,
        notebookBookmarkSlot,
      )}
      <NotebookBook anchor="" navigationKey="topics">
        <div className="list-book-title notebook-line">
          <h1 className="notebook-title text-2xl font-semibold text-title">주제 목록</h1>
          <span className="text-muted">{percent}%</span>
        </div>
        <div className="list-book-progress">
          <div
            aria-label={`전체 진행률 ${percent}%`}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={percent}
            className="h-1 rounded-full bg-neutral-800"
            role="progressbar"
          >
            <div className="h-full rounded-full bg-neutral-300" style={{ width: `${percent}%` }} />
          </div>
        </div>

        <div className="list-book-section notebook-cards">
          <Link className="notebook-card" to={`/${subject.id}/random`}>
            <span className="notebook-card-title">랜덤 문제</span>
            <span className="notebook-card-meta"><span>전체 {questions.length}문항</span></span>
          </Link>
          {/* 반복 연습(ADR-061)은 문제 은행 밖이라 문항 수를 적지 않는다. */}
          {subject.drill && (
            <Link className="notebook-card" to={`/${subject.id}/drill`}>
              <span className="notebook-card-title">반복 연습</span>
              <span className="notebook-card-meta"><span>IP 계산 · 포트 번호</span></span>
            </Link>
          )}
        </div>

        {topics.length === 0 ? (
          <p className="list-book-section text-muted">표시할 학습 주제가 없습니다.</p>
        ) : (
          <div className="list-book-section notebook-cards notebook-cards-tall">
            {topics.map((topic, index) => {
              const stat = stats[index]
              const importance = topic.importance === 0 ? null : importanceLabel[topic.importance]
              const progressStatus = stat.answered > 0
                ? `정답 ${stat.correct}/${stat.total}`
                : stat.read ? '읽음' : null
              // 개념은 들어왔지만 확인 문제가 아직 없는 주제가 있다. 목록에서 미리 알려 주지 않으면
              // 학습자가 개념을 다 읽고 나서야 확인 문제가 없다는 것을 발견한다.
              const status = stat.total === 0
                ? [progressStatus, '확인 문제 준비 중'].filter(Boolean).join(' · ')
                : progressStatus

              return (
                <Link className="notebook-card" key={topic.id} to={`/${subject.id}/topic/${topic.id}`}>
                  <h2 aria-label={topic.title} className="notebook-card-title">{breakAfterMiddleDots(topic.title)}</h2>
                  <span className="notebook-card-meta">
                    <span className={importance?.className}>{importance?.label}</span>
                    {status && <span>{status}</span>}
                  </span>
                </Link>
              )
            })}
          </div>
        )}
      </NotebookBook>
    </section>
  )
}
