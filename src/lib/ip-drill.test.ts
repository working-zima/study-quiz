import { describe, expect, it } from 'vitest'
import type { DrillItem, IpQuestionType } from '../types/drill'
import {
  buildIpItem,
  buildIpSet,
  IP_DRILL_NETWORKS,
  IP_DRILL_PREFIXES,
  IP_QUESTION_TYPES,
  pickIpQuestionTypes,
} from './ip-drill'
import { broadcastAddress, formatIpv4, networkAddress, parseIpv4, prefixToMask, usableHostCount } from './ipv4'

// mulberry32. 시드를 1씩 늘린 LCG는 같은 자리의 난수가 시드마다 거의 같아 고르는 주소가 몰린다.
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

// 정해 둔 값을 차례로 돌려주는 난수. 문제를 하나 골라 문장을 그대로 단언할 때 쓴다.
function sequence(...values: number[]) {
  let index = 0
  return () => values[index++]
}

// 문제문의 `주소/접두사 길이`를 읽는다. 문제문이 그 주소를 실제로 보여 주는지도 함께 확인된다.
function readQuestion(item: DrillItem) {
  const match = /`(\d+\.\d+\.\d+\.\d+)\/(\d+)`/.exec(item.prompt)
  if (!match) throw new Error(`문제문에 주소가 없다: ${item.prompt}`)
  const address = parseIpv4(match[1])
  if (address === null) throw new Error(`문제문의 주소가 잘못됐다: ${match[1]}`)
  return { address, prefix: Number(match[2]) }
}

function expectedAnswer(type: IpQuestionType, address: number, prefix: number): number {
  switch (type) {
    case 'subnet-mask': return prefixToMask(prefix)
    case 'network-address': return networkAddress(address, prefix)
    case 'broadcast-address': return broadcastAddress(address, prefix)
    case 'first-host': return networkAddress(address, prefix) + 1
    case 'last-host': return broadcastAddress(address, prefix) - 1
    case 'host-count': return usableHostCount(prefix)
  }
}

describe('IP_DRILL_NETWORKS', () => {
  it('앞 세 옥텟은 문서용 주소 셋이다', () => {
    expect(IP_DRILL_NETWORKS.map(formatIpv4)).toEqual(['192.0.2.0', '198.51.100.0', '203.0.113.0'])
  })
})

describe('pickIpQuestionTypes', () => {
  it('10문제에 유형 여섯을 2·2·2·2·1·1로 나눈다', () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const types = pickIpQuestionTypes(mulberry32(seed), 10)
      expect(types).toHaveLength(10)
      const counts = IP_QUESTION_TYPES.map((type) => types.filter((candidate) => candidate === type).length)
      expect([...counts].sort()).toEqual([1, 1, 2, 2, 2, 2])
    }
  })

  it('한 문제씩인 유형은 세트마다 달라진다', () => {
    const singles = new Set<string>()
    for (let seed = 1; seed <= 50; seed += 1) {
      const types = pickIpQuestionTypes(mulberry32(seed), 10)
      for (const type of IP_QUESTION_TYPES) {
        if (types.filter((candidate) => candidate === type).length === 1) singles.add(type)
      }
    }
    expect(singles.size).toBe(IP_QUESTION_TYPES.length)
  })
})

describe('buildIpItem', () => {
  it('문제문의 주소는 문서용 범위의 호스트 주소이고, 정답은 그 주소로 계산한 값이다', () => {
    let seed = 1
    for (const type of IP_QUESTION_TYPES) {
      for (const prefix of IP_DRILL_PREFIXES) {
        for (let round = 0; round < 40; round += 1) {
          const item = buildIpItem(type, prefix, mulberry32(seed++))
          const question = readQuestion(item)
          expect(question.prefix).toBe(prefix)
          expect(IP_DRILL_NETWORKS).toContain(networkAddress(question.address, 24))
          // 네트워크 주소·브로드캐스트 주소가 아니라 호스트에 붙일 수 있는 주소다.
          expect(question.address).not.toBe(networkAddress(question.address, prefix))
          expect(question.address).not.toBe(broadcastAddress(question.address, prefix))

          const answer = expectedAnswer(type, question.address, prefix)
          expect(item.answer.value).toBe(answer)
          if (type === 'host-count') {
            expect(item.answer.kind).toBe('number')
            expect(item.answerText).toBe(String(answer))
          } else {
            expect(item.answer.kind).toBe('ipv4')
            expect(item.answerText).toBe(formatIpv4(answer))
          }
          // 문제에 낸 주소가 그대로 답인 문항은 없다.
          expect(item.answer.value).not.toBe(question.address)
          expect(item.explanation).toContain(item.answerText)
          expect(item.prompt.endsWith('?')).toBe(true)
        }
      }
    }
  })

  it('/30에서 첫 호스트를 물으면 마지막 호스트 주소를, 마지막 호스트를 물으면 첫 호스트 주소를 낸다', () => {
    for (let seed = 1; seed <= 30; seed += 1) {
      const first = readQuestion(buildIpItem('first-host', 30, mulberry32(seed)))
      expect(first.address).toBe(broadcastAddress(first.address, 30) - 1)
      const last = readQuestion(buildIpItem('last-host', 30, mulberry32(seed)))
      expect(last.address).toBe(networkAddress(last.address, 30) + 1)
    }
  })

  // 192.0.2.0 → 네 구간 가운데 둘째(64~127) → 그 안의 호스트 65~126 가운데 열세째(77)
  const at192_0_2_77_26 = () => sequence(0, 0.3, 12.5 / 62)

  it('네트워크 주소 문제의 문장', () => {
    const item = buildIpItem('network-address', 26, at192_0_2_77_26())
    expect(item.prompt).toBe('호스트 주소가 `192.0.2.77/26`일 때, 이 호스트가 속한 네트워크의 네트워크 주소는?')
    expect(item.answerText).toBe('192.0.2.64')
    expect(item.explanation).toBe(
      '접두사 길이가 26이면 호스트 부분이 6비트라 주소가 64개씩 한 구간이다. 넷째 옥텟이 77이면 64~127 구간에 든다. '
      + '네트워크 주소는 호스트 부분이 모두 0인 구간의 첫 주소 `192.0.2.64`이다.',
    )
  })

  it('첫·마지막 호스트 주소 문제의 해설은 네트워크·브로드캐스트 주소에서 한 칸 옮긴다', () => {
    expect(buildIpItem('first-host', 26, at192_0_2_77_26()).explanation).toContain(
      '첫 호스트 주소는 네트워크 주소 `192.0.2.64` 바로 다음인 `192.0.2.65`이다.',
    )
    expect(buildIpItem('last-host', 26, at192_0_2_77_26()).explanation).toContain(
      '마지막 호스트 주소는 브로드캐스트 주소 `192.0.2.127` 바로 앞인 `192.0.2.126`이다.',
    )
  })

  it('서브넷 마스크 문제의 해설은 넷째 옥텟의 비트를 보인다', () => {
    expect(buildIpItem('subnet-mask', 26, at192_0_2_77_26()).explanation).toBe(
      '접두사 길이가 26이면 앞 26비트가 1이다. 앞 세 옥텟은 255이고, 넷째 옥텟은 앞 2비트만 1인 `11000000`, 곧 192이므로 마스크는 `255.255.255.192`이다.',
    )
    expect(buildIpItem('subnet-mask', 24, sequence(0, 0, 0.5)).explanation).toBe(
      '접두사 길이가 24이면 앞 24비트가 1이고 넷째 옥텟 8비트는 모두 0이다. 그래서 마스크는 `255.255.255.0`이다.',
    )
  })

  it('호스트 수 문제의 해설은 네트워크 주소와 브로드캐스트 주소 둘을 뺀다', () => {
    const item = buildIpItem('host-count', 28, sequence(0, 0, 0))
    expect(item.answerText).toBe('14')
    expect(item.explanation).toBe(
      '접두사 길이가 28이면 호스트 부분이 4비트라 주소가 2⁴ = 16개다. 네트워크 주소와 브로드캐스트 주소 둘을 빼면 호스트에 붙일 수 있는 주소는 14개다.',
    )
  })
})

describe('buildIpSet', () => {
  it('10문제를 만들고, 접두사 길이는 /24~/30에서 고른다', () => {
    const prefixes = new Set<number>()
    for (let seed = 1; seed <= 30; seed += 1) {
      const items = buildIpSet(mulberry32(seed), 10)
      expect(items).toHaveLength(10)
      for (const item of items) prefixes.add(readQuestion(item).prefix)
    }
    expect([...prefixes].sort()).toEqual([...IP_DRILL_PREFIXES])
  })
})
