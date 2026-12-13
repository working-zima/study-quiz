import { Link } from 'react-router-dom'
import { useSubject } from '../hooks/useSubject'
import { DRILL_KINDS, DRILL_TITLES } from '../lib/drill'

// 반복 연습(ADR-061) 시작 화면. 버튼은 랜덤 문제 시작 화면과 같은 모양이고, 둘을 같은 스타일로 둔다.
const kindLinkClass = 'inline-flex min-h-[44px] items-center rounded-md border border-neutral-800 bg-[#141414] px-4 py-2 text-neutral-300 transition-colors hover:border-neutral-700 hover:text-neutral-100'

export function DrillStartPage() {
  const subject = useSubject()
  return (
    <section className="max-w-2xl space-y-8 break-keep break-anywhere">
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold text-title">반복 연습</h1>
        <p className="text-[15px] leading-7 text-neutral-300">
          답을 직접 입력해 10문제를 풀고, 틀린 문제는 끝난 뒤 다시 풉니다.
        </p>
      </div>
      <nav aria-label="반복 연습 종류" className="flex flex-wrap gap-3">
        {DRILL_KINDS.map((kind) => (
          <Link className={kindLinkClass} key={kind} to={`/${subject.id}/drill/${kind}`}>
            {DRILL_TITLES[kind]}
          </Link>
        ))}
      </nav>
    </section>
  )
}
