import type { DrillAnswer, DrillKind } from '../types/drill'
import { parseIpv4 } from './ipv4'

// 반복 연습(ADR-061)의 공통 규칙. 시작 화면은 이 상수로 버튼을 그리고, 연습 화면은 같은 파서로 주소를 검증한다.

export const DRILL_SET_SIZE = 10

export const DRILL_KINDS: DrillKind[] = ['ip', 'ports']

export const DRILL_TITLES: Record<DrillKind, string> = {
  ip: 'IP 계산',
  ports: '포트 번호',
}

export function parseDrillKind(value: string | undefined): DrillKind | null {
  return DRILL_KINDS.find((kind) => kind === value) ?? null
}

// 노트의 연습 책갈피가 가리키는 연습. 그 연습이 다루는 개념을 읽는 주제에만 단다.
const DRILL_TOPICS: Record<DrillKind, string> = {
  ip: 'ip-addressing',
  ports: 'ports',
}

export function drillKindForTopic(topicId: string | undefined): DrillKind | null {
  return DRILL_KINDS.find((kind) => DRILL_TOPICS[kind] === topicId) ?? null
}

// invalid는 형식이 틀린 입력이다. 오타가 오답으로 남지 않게 채점하지 않고, 화면은 안내만 보인 채 그 문항에 머문다.
export type DrillGrade = 'correct' | 'wrong' | 'invalid'

export function gradeDrillInput(answer: DrillAnswer, raw: string): DrillGrade {
  if (answer.kind === 'ipv4') {
    const value = parseIpv4(raw)
    if (value === null) return 'invalid'
    return value === answer.value ? 'correct' : 'wrong'
  }

  const text = raw.trim()
  if (answer.kind === 'number') {
    if (!/^\d+$/.test(text)) return 'invalid'
    return Number(text) === answer.value ? 'correct' : 'wrong'
  }

  if (text === '') return 'invalid'
  return text.toUpperCase() === answer.value.toUpperCase() ? 'correct' : 'wrong'
}
