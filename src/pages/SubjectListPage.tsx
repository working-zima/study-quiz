import { Link } from 'react-router-dom'
import { NotebookBook } from '../components/NotebookBook'
import { subjects as defaultSubjects } from '../data'
import type { Subject } from '../types/subject'

export function SubjectListPage({ subjects = defaultSubjects }: { subjects?: Subject[] }) {
  return (
    <section className="notebook notebook-reading list-book break-keep break-anywhere">
      <NotebookBook anchor="" navigationKey="subjects">
        <div className="list-book-title notebook-line">
          <h1 className="notebook-title text-2xl font-semibold text-title">과목</h1>
        </div>
        <div className="list-book-section notebook-cards notebook-cards-tall">
          {subjects.map((subject) => (
            <Link className="notebook-card" key={subject.id} to={`/${subject.id}`}>
              <h2 className="notebook-card-title">{subject.title}</h2>
              <span className="notebook-card-meta">
                <span>주제 {subject.topics.length}개 · 문항 {subject.questions.length}개</span>
              </span>
            </Link>
          ))}
        </div>
      </NotebookBook>
    </section>
  )
}
