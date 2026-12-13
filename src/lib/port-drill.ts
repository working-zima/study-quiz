import type { DrillItem, PortDrillEntry } from '../types/drill'
import { shuffle } from './shuffle'

// 반복 연습의 포트 세트(ADR-061). 짝을 섞어 세트 크기만큼 고르고, 그 절반은 서비스 → 번호, 나머지는 번호 → 서비스로 묻는다.
// 한 짝은 한 세트에 한 번만 나오므로, 같은 짝을 두 방향으로 물어 답을 알려 주는 일이 없다.
export function buildPortSet(entries: PortDrillEntry[], rng: () => number, size: number): DrillItem[] {
  const chosen = shuffle(entries, rng).slice(0, size)
  const half = Math.floor(chosen.length / 2)
  return shuffle(chosen.map((entry, index) => index < half ? serviceToPort(entry) : portToService(entry)), rng)
}

function serviceToPort(entry: PortDrillEntry): DrillItem {
  return {
    prompt: entry.servicePrompt,
    answer: { kind: 'number', value: entry.port },
    answerText: String(entry.port),
    explanation: entry.explanation,
  }
}

function portToService(entry: PortDrillEntry): DrillItem {
  return {
    prompt: entry.portPrompt,
    answer: { kind: 'service', value: entry.service },
    answerText: entry.service,
    explanation: entry.explanation,
  }
}
