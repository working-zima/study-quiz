import { describe, expect, it } from 'vitest'
import portDrill from '../data/network/port-drill.json'
import type { DrillItem, PortDrillEntry } from '../types/drill'
import { buildPortSet } from './port-drill'

const entries: PortDrillEntry[] = portDrill

// mulberry32. 시드를 1씩 늘린 LCG는 같은 자리의 난수가 시드마다 거의 같아, 「세트마다 달라진다」를 볼 수 없다.
function mulberry32(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

// 문항이 어느 짝의 어느 방향인지 문제문으로 찾는다.
function locate(item: DrillItem) {
  const servicePrompt = entries.find((entry) => entry.servicePrompt === item.prompt)
  if (servicePrompt) return { entry: servicePrompt, direction: 'service-to-port' as const }
  const portPrompt = entries.find((entry) => entry.portPrompt === item.prompt)
  if (portPrompt) return { entry: portPrompt, direction: 'port-to-service' as const }
  throw new Error(`데이터에 없는 문제문: ${item.prompt}`)
}

describe('buildPortSet', () => {
  it('짝 10개를 한 번씩 내고, 서비스 → 번호 5개와 번호 → 서비스 5개다', () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const items = buildPortSet(entries, mulberry32(seed), 10)
      expect(items).toHaveLength(10)
      const located = items.map(locate)
      expect(new Set(located.map(({ entry }) => entry)).size).toBe(10)
      expect(located.filter(({ direction }) => direction === 'service-to-port')).toHaveLength(5)
      expect(located.filter(({ direction }) => direction === 'port-to-service')).toHaveLength(5)
    }
  })

  it('서비스 → 번호는 번호를, 번호 → 서비스는 서비스 이름을 답으로 받는다', () => {
    for (const item of buildPortSet(entries, mulberry32(7), 10)) {
      const { entry, direction } = locate(item)
      expect(item.explanation).toBe(entry.explanation)
      if (direction === 'service-to-port') {
        expect(item.answer).toEqual({ kind: 'number', value: entry.port })
        expect(item.answerText).toBe(String(entry.port))
      } else {
        expect(item.answer).toEqual({ kind: 'service', value: entry.service })
        expect(item.answerText).toBe(entry.service)
      }
    }
  })

  it('세트마다 짝의 방향이 달라진다', () => {
    const seen = new Map<PortDrillEntry, Set<string>>()
    for (let seed = 1; seed <= 50; seed += 1) {
      for (const { entry, direction } of buildPortSet(entries, mulberry32(seed), 10).map(locate)) {
        seen.set(entry, (seen.get(entry) ?? new Set()).add(direction))
      }
    }
    for (const entry of entries) {
      expect(seen.get(entry)?.size, `${entry.service} ${entry.port}`).toBe(2)
    }
  })

  it('두 방향이 섞여 나온다 — 앞 다섯과 뒤 다섯으로 갈리지 않는다', () => {
    const firstHalfDirections = new Set<string>()
    for (let seed = 1; seed <= 20; seed += 1) {
      for (const item of buildPortSet(entries, mulberry32(seed), 10).slice(0, 5)) firstHalfDirections.add(locate(item).direction)
    }
    expect(firstHalfDirections.size).toBe(2)
  })
})
