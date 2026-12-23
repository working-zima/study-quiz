import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { DrillRunner } from '../components/DrillRunner'
import { useSubject } from '../hooks/useSubject'
import { DRILL_SET_SIZE, DRILL_TITLES, parseDrillKind } from '../lib/drill'
import { buildIpSet } from '../lib/ip-drill'
import { buildPortSet } from '../lib/port-drill'
import { shuffle } from '../lib/shuffle'
import type { DrillItem, DrillKind } from '../types/drill'

// 반복 연습(ADR-061). 세트를 만들고, 회차가 끝나면 틀린 문제 다시 풀기·새 세트를 고르게 한다.
// 세트·결과는 이 화면의 state에만 있고 어디에도 저장하지 않는다.
interface DrillPageProps {
  rng?: () => number
}

interface Round {
  items: DrillItem[]
  retry: boolean // 직전 회차에서 틀린 문항을 다시 푸는 회차인가
  key: number // 회차마다 DrillRunner를 새로 마운트하는 열쇠
}

const primaryButtonClass = 'inline-flex min-h-[44px] items-center rounded-md bg-neutral-100 px-4 py-2 text-neutral-900 transition-colors hover:bg-white'
const ghostButtonClass = 'inline-flex min-h-[44px] items-center rounded-md px-4 py-2 text-neutral-400 transition-colors hover:text-neutral-100'

export function DrillPage({ rng = Math.random }: DrillPageProps) {
  const subject = useSubject()
  const kind = parseDrillKind(useParams().kind)
  const ports = subject.drill?.ports ?? []
  const buildSet = (drillKind: DrillKind) => drillKind === 'ip'
    ? buildIpSet(rng, DRILL_SET_SIZE)
    : buildPortSet(ports, rng, DRILL_SET_SIZE)
  const [round, setRound] = useState<Round>(() => ({ items: kind ? buildSet(kind) : [], retry: false, key: 0 }))

  if (kind === null) {
    return <Navigate replace to={`/${subject.id}/drill`} />
  }

  const title = round.retry ? '틀린 문제 다시 풀기' : DRILL_TITLES[kind]
  const notebook = subject.id === 'network' && kind === 'ip'
  // 숫자를 새로 뽑는 것은 새 세트뿐이다.
  const startNewSet = () => setRound((current) => ({ items: buildSet(kind), retry: false, key: current.key + 1 }))
  // 직전 회차에서 틀린 문항을 그대로, 순서만 섞어 낸다. IP 주소·접두사 길이·포트의 질문 방향이 같다.
  const retryWrong = (wrong: DrillItem[]) => setRound((current) => ({ items: shuffle(wrong, rng), retry: true, key: current.key + 1 }))

  return (
    <DrillRunner
      items={round.items}
      key={round.key}
      notebook={notebook}
      renderComplete={(results) => {
        const wrong = round.items.filter((_, index) => !results[index])
        return (
          <section className={`max-w-2xl space-y-8 break-keep break-anywhere${notebook ? ' notebook' : ''}`}>
            <div className="space-y-3">
              <h1 className="notebook-title text-2xl font-semibold text-title">{title} 완료</h1>
              {/* 방금 끝난 회차의 점수만 보인다. 앞 회차 점수를 이어 붙이지 않는다. */}
              <p className="notebook-writing text-[15px] leading-7 text-neutral-300">맞힌 개수 {results.length - wrong.length} / {results.length}</p>
            </div>
            {/* 마지막 문항의 Enter가 버튼을 누르지 않게, 완료 화면의 버튼에는 초점을 주지 않는다. */}
            <nav aria-label="반복 연습 완료 후 이동" className="flex flex-wrap gap-3">
              {wrong.length > 0 && (
                <button className={`notebook-action ${primaryButtonClass}`} onClick={() => retryWrong(wrong)} type="button">
                  <span>틀린 문제 다시 풀기 ({wrong.length})</span>
                </button>
              )}
              <button className={`notebook-action ${wrong.length > 0 ? ghostButtonClass : primaryButtonClass}`} onClick={startNewSet} type="button">
                <span>새 세트</span>
              </button>
              <Link className={`notebook-action ${ghostButtonClass}`} to={`/${subject.id}`}><span>주제 목록으로</span></Link>
            </nav>
          </section>
        )
      }}
      title={title}
    />
  )
}
