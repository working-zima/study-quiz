import { Link } from 'react-router-dom'
import { BackButton } from '../components/BackButton'
import { NotebookBook } from '../components/NotebookBook'
import { useProgress } from '../hooks/useProgress'
import { useSubject } from '../hooks/useSubject'
import { reviewQuestions } from '../lib/stats'
import type { Question, Topic } from '../types/content'
import type { Progress } from '../types/progress'

interface ReviewPageProps {
  topics?: Topic[]
  questions?: Question[]
  progress?: Progress
  setInReview?: (questionId: string, marked: boolean) => void
}

// 테두리 없이 괘선에 쓰는 글자 단추. 44px 누름 영역은 위아래 빈 자리로 넘긴다.
const textActionClass = 'notebook-text-action min-h-[44px] shrink-0'
const mutedActionClass = 'notebook-text-action notebook-text-muted min-h-[44px]'

export function ReviewPage({
  topics: providedTopics,
  questions: providedQuestions,
  progress: providedProgress,
  setInReview: providedSetInReview,
}: ReviewPageProps) {
  const subject = useSubject()
  const topics = providedTopics ?? subject.topics
  const questions = providedQuestions ?? subject.questions
  const { progress: storedProgress, setInReview: storedSetInReview } = useProgress()
  const progress = providedProgress ?? storedProgress
  const setInReview = providedSetInReview ?? storedSetInReview
  const reviewList = reviewQuestions(questions, progress)
  const conceptNames = new Map(
    topics.flatMap((topic) => topic.concepts.map((concept) => [concept.id, concept.name] as const)),
  )
  const reviewGroups = topics
    .map((topic) => ({
      topic,
      groupQuestions: reviewList.filter((question) => question.topicId === topic.id),
    }))
    .filter((group) => group.groupQuestions.length > 0)

  return (
    <section className="notebook notebook-reading list-book break-keep break-anywhere">
      <NotebookBook anchor="" navigationKey="review">
        <div className="list-book-back"><BackButton /></div>
        <div className="list-book-title notebook-line">
          <h1 className="notebook-title text-2xl font-semibold text-title">복습</h1>
        </div>

        {reviewGroups.length === 0 ? (
          // 문제를 풀었어도 복습에 넣지 않았으면 목록은 비어 있다. 그때도 넣는 방법을 알린다 (ADR-032).
          <>
            <p className="list-book-section text-body">문제를 푼 뒤 복습에 넣은 문항이 여기에 모입니다.</p>
            <div className="notebook-line">
              <Link className={textActionClass} to={`/${subject.id}`}>주제 목록으로 가기</Link>
            </div>
          </>
        ) : (
          <>
            <div className="list-book-section notebook-line">
              <p className="text-body">복습할 문항 {reviewList.length}개</p>
              <Link className={textActionClass} to={`/${subject.id}/review/quiz`}>전체 다시 풀기</Link>
            </div>

            {reviewGroups.map(({ topic, groupQuestions }) => {
              const headingId = `review-${topic.id}`

              return (
                <section aria-labelledby={headingId} className="list-book-section" key={topic.id}>
                  <div className="list-book-group-head notebook-line">
                    <h2 className="text-[1.5625rem]" id={headingId}>{topic.title}</h2>
                    <Link className={textActionClass} to={`/${subject.id}/review/quiz/${topic.id}`}>
                      다시 풀기
                    </Link>
                  </div>

                  <ul className="list-book-section">
                    {groupQuestions.map((question) => (
                      <li className="notebook-card notebook-card-wide" key={question.id}>
                        <p>{question.prompt}</p>
                        <div className="notebook-line">
                          <Link className={mutedActionClass} to={`/${subject.id}/topic/${question.topicId}`}>
                            근거 개념: {conceptNames.get(question.conceptId)}
                          </Link>
                          {/* 다시 맞혔다고 저절로 빠지지 않는다. 빼는 길은 이 버튼과 문제 화면의 복습에 넣기 스위치다 (ADR-017·ADR-032). */}
                          <button
                            aria-label={`복습 목록에서 지우기: ${question.prompt}`}
                            className={mutedActionClass}
                            onClick={() => setInReview(question.id, false)}
                            type="button"
                          >
                            지우기
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )
            })}
          </>
        )}
      </NotebookBook>
    </section>
  )
}
