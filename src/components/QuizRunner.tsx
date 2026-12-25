import { useState, type ReactNode } from 'react'
import { choiceLabels, isCorrect } from '../lib/grading'
import type { Question } from '../types/content'
import { NotebookBook } from './NotebookBook'

interface QuizRunnerProps {
  title: string
  questions: Question[]
  answer: (questionId: string, correct: boolean) => void
  review: Record<string, true>
  setInReview: (questionId: string, marked: boolean) => void
  renderComplete: (correctCount: number, total: number) => ReactNode
}

const bookClass = 'notebook notebook-reading quiz-book break-keep break-anywhere'
const choiceClass = 'quiz-choice w-full rounded-md border text-left text-neutral-300'
const ghostLinkClass = 'inline-flex min-h-[44px] items-center rounded-md px-4 py-2 text-neutral-400 transition-colors hover:text-neutral-100'
const toggleClass = 'inline-flex min-h-[44px] items-center gap-2 text-xl text-neutral-400 transition-colors hover:text-neutral-100'

const reviewOffIcon = (
  <svg aria-hidden="true" fill="none" height="20" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" width="20">
    <rect height="16" rx="2" width="16" x="4" y="4" />
  </svg>
)

const reviewOnIcon = (
  <svg aria-hidden="true" fill="none" height="20" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" width="20">
    <rect height="16" rx="2" width="16" x="4" y="4" />
    <path d="M8 12l3 3 5-6" />
  </svg>
)

export function QuizRunner({ title, questions, answer, review, setInReview, renderComplete }: QuizRunnerProps) {
  const [questionIndex, setQuestionIndex] = useState(0)
  const [selections, setSelections] = useState<(number | null)[]>(() => questions.map(() => null))
  const [complete, setComplete] = useState(false)
  const correctCount = selections.filter(
    (selection, index) => selection !== null && isCorrect(questions[index], selection),
  ).length

  if (complete) {
    return (
      <section className={`${bookClass} quiz-book-complete`}>
        <NotebookBook anchor="" navigationKey="complete">
          {renderComplete(correctCount, questions.length)}
        </NotebookBook>
      </section>
    )
  }

  const question = questions[questionIndex]
  const selectedChoice = selections[questionIndex]
  const revealed = selectedChoice !== null
  const advanceInstructionId = `quiz-advance-instruction-${question.id}`
  const inReview = question.id in review
  // 형식은 문항이 정하지만 배치는 같다. 예/아니요도 4지선다처럼 왼쪽 정렬 세로 번호 목록으로 둔다.
  // 채점과 문구는 grading.ts에서 온다.

  function selectChoice(choiceIndex: number) {
    if (revealed) return
    const correct = isCorrect(question, choiceIndex)
    setSelections((currentSelections) => currentSelections.map(
      (selection, index) => index === questionIndex ? choiceIndex : selection,
    ))
    answer(question.id, correct)
  }

  function advance() {
    if (questionIndex === questions.length - 1) {
      setComplete(true)
      return
    }
    setQuestionIndex((index) => index + 1)
  }

  return (
    <section className={bookClass}>
      <header>
        <div className="quiz-book-header flex min-h-[44px] flex-nowrap items-center justify-between gap-x-2">
          <div className="quiz-book-heading flex min-h-[44px] min-w-0 flex-1 flex-nowrap items-center gap-x-4">
            <h1 className="notebook-title min-w-0 font-semibold text-title">{title}</h1>
            {/* 틀렸다고 저절로 넣지 않는다. 무엇을 복습할지는 학습자가 정한다 (ADR-032). 채점은 넣지도 빼지도 않는다.
                라벨은 켜져 있어도 그대로다. 상태는 체크 표시와 aria-pressed가 전한다.
                답을 고르기 전부터 보이고 누를 수 있다. 채점 전후로 같은 단추가 같은 자리에 있어 머리 높이와 보기 위치가 그대로다. */}
            <button
              aria-pressed={inReview}
              className={`quiz-review-toggle ${toggleClass}`}
              onClick={() => setInReview(question.id, !inReview)}
              type="button"
            >
              {inReview ? reviewOnIcon : reviewOffIcon}
              복습에 넣기
            </button>
          </div>
          <div className="quiz-book-controls ml-auto flex shrink-0 items-center gap-1">
            {questionIndex > 0 && (
              <button
                aria-label="이전 문제"
                className={`quiz-book-previous ${ghostLinkClass}`}
                onClick={() => setQuestionIndex((index) => index - 1)}
                type="button"
              >
                <svg aria-hidden="true" fill="none" height="20" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" width="20">
                  <path d="M15 19l-7-7 7-7" />
                </svg>
              </button>
            )}
            <output aria-label="문제 진행" className="quiz-book-guide">{questionIndex + 1} / {questions.length}</output>
          </div>
        </div>
      </header>

      <NotebookBook anchor="" key={questionIndex} navigationKey={question.id}>
        <h2 className="quiz-book-prompt font-medium text-neutral-100">{question.prompt}</h2>
        <ol className={`quiz-choice-list list-decimal pl-5 space-y-3`}>
          {choiceLabels(question).map((choice, choiceIndex) => {
            const correctChoice = revealed && isCorrect(question, choiceIndex)
            const selectedIncorrectChoice = revealed && selectedChoice === choiceIndex && !correctChoice
            const grade = correctChoice ? 'correct' : selectedIncorrectChoice ? 'incorrect' : undefined
            return (
              <li key={`${question.id}-${choiceIndex}`}>
                <button
                  aria-describedby={correctChoice ? advanceInstructionId : undefined}
                  className={choiceClass}
                  data-grade={grade}
                  disabled={revealed && !correctChoice}
                  onClick={() => revealed ? advance() : selectChoice(choiceIndex)}
                  type="button"
                >
                  {choice}
                  {correctChoice && <span aria-hidden="true" className="quiz-choice-correct-mark" />}
                </button>
              </li>
            )
          })}
        </ol>

        <div aria-live="polite" className="sr-only">
          {revealed && (isCorrect(question, selectedChoice) ? '정답입니다.' : '오답입니다.')}
        </div>
        {/* 채점하면 마지막 보기에서 한 줄 띄워 안내를, 다시 한 줄 띄워 해설을 쓴다. 보기 아래에만 붙으므로 보기 위치는 그대로다. */}
        <div className="quiz-book-response" data-revealed={revealed}>
          {revealed && (
            <>
              <p className="quiz-book-advance">
                <span className="quiz-book-guide" id={advanceInstructionId}>
                  {questionIndex === questions.length - 1
                    ? '정답을 한 번 더 누르면 결과를 봅니다'
                    : '정답을 한 번 더 누르면 다음 문제로 넘어갑니다'}
                </span>
              </p>
              <p className="quiz-book-explanation text-neutral-300">{question.explanation}</p>
            </>
          )}
        </div>
      </NotebookBook>
    </section>
  )
}
