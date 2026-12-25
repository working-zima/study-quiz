import { Link } from 'react-router-dom'
import { NotebookBook } from '../components/NotebookBook'
import { useSubject } from '../hooks/useSubject'
import { RANDOM_QUIZ_ALL, RANDOM_QUIZ_COUNTS } from '../lib/random-quiz'
import type { Question } from '../types/content'

interface RandomStartPageProps {
  questions?: Question[]
}

// 반복 연습 시작 화면의 종류 카드와 같은 모양이다.
const countLinkClass = 'notebook-card notebook-card-choice min-h-[44px]'

export function RandomStartPage({ questions: providedQuestions }: RandomStartPageProps) {
  const subject = useSubject()
  const questions = providedQuestions ?? subject.questions
  return (
    <section className="notebook notebook-reading list-book break-keep break-anywhere">
      <NotebookBook anchor="" navigationKey="random">
        <div className="list-book-title notebook-line">
          <h1 className="notebook-title text-2xl font-semibold text-title">랜덤 문제</h1>
        </div>
        <p className="list-book-section">전체 {questions.length}문항에서 풀 문항 수를 고르세요.</p>
        <nav aria-label="랜덤 문제 문항 수" className="list-book-section notebook-cards notebook-cards-3">
          {RANDOM_QUIZ_COUNTS.map((count) => (
            <Link className={countLinkClass} key={count} to={`/${subject.id}/random/${count}`}>
              {count}문항
            </Link>
          ))}
          <Link className={countLinkClass} to={`/${subject.id}/random/${RANDOM_QUIZ_ALL}`}>전체</Link>
        </nav>
      </NotebookBook>
    </section>
  )
}
