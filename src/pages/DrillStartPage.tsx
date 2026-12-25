import { Link } from 'react-router-dom'
import { NotebookBook } from '../components/NotebookBook'
import { useSubject } from '../hooks/useSubject'
import { DRILL_KINDS, DRILL_TITLES } from '../lib/drill'

// 반복 연습(ADR-061) 시작 화면. 카드는 랜덤 문제 시작 화면과 같은 모양이고, 둘을 같은 스타일로 둔다.
const kindLinkClass = 'notebook-card notebook-card-choice min-h-[44px]'

export function DrillStartPage() {
  const subject = useSubject()
  return (
    <section className="notebook notebook-reading list-book break-keep break-anywhere">
      <NotebookBook anchor="" navigationKey="drill">
        <div className="list-book-title notebook-line">
          <h1 className="notebook-title text-2xl font-semibold text-title">반복 연습</h1>
        </div>
        <p className="list-book-section">답을 직접 입력해 10문제를 풀고, 틀린 문제는 끝난 뒤 다시 풉니다.</p>
        <nav aria-label="반복 연습 종류" className="list-book-section notebook-cards notebook-cards-3">
          {DRILL_KINDS.map((kind) => (
            <Link className={kindLinkClass} key={kind} to={`/${subject.id}/drill/${kind}`}>
              {DRILL_TITLES[kind]}
            </Link>
          ))}
        </nav>
      </NotebookBook>
    </section>
  )
}
