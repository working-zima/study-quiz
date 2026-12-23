import { describe, expect, it } from 'vitest'
import type { DrillAnswer } from '../types/drill'
import { DRILL_KINDS, DRILL_SET_SIZE, drillKindForTopic, gradeDrillInput, parseDrillKind } from './drill'

describe('DRILL_SET_SIZE', () => {
  it('한 세트는 10문제다', () => {
    expect(DRILL_SET_SIZE).toBe(10)
  })
})

describe('parseDrillKind', () => {
  it('허용값만 받는다', () => {
    expect(DRILL_KINDS).toEqual(['ip', 'ports'])
    expect(parseDrillKind('ip')).toBe('ip')
    expect(parseDrillKind('ports')).toBe('ports')
    expect(parseDrillKind('xyz')).toBeNull()
    expect(parseDrillKind('IP')).toBeNull()
    expect(parseDrillKind(undefined)).toBeNull()
  })
})

describe('drillKindForTopic', () => {
  it('반복 연습이 다루는 주제만 그 연습 종류를 돌려준다', () => {
    expect(drillKindForTopic('ip-addressing')).toBe('ip')
    expect(drillKindForTopic('ports')).toBe('ports')
    expect(drillKindForTopic('ip-address-types')).toBeNull()
    expect(drillKindForTopic(undefined)).toBeNull()
  })
})

describe('gradeDrillInput', () => {
  const address: DrillAnswer = { kind: 'ipv4', value: 0xc0000240 } // 192.0.2.64
  const count: DrillAnswer = { kind: 'number', value: 62 }
  const service: DrillAnswer = { kind: 'service', value: 'Telnet' }

  it('주소는 32비트 값으로 견준다', () => {
    expect(gradeDrillInput(address, '192.0.2.64')).toBe('correct')
    expect(gradeDrillInput(address, ' 192.0.2.64 ')).toBe('correct')
    expect(gradeDrillInput(address, '192.0.2.65')).toBe('wrong')
  })

  it('점으로 나눈 0~255 숫자 넷이 아닌 주소는 채점하지 않는다', () => {
    for (const raw of ['', '   ', '192.0.2', '192.0.2.256', '192.0.2.64/26', 'abc']) {
      expect(gradeDrillInput(address, raw), raw).toBe('invalid')
    }
  })

  it('숫자 사이에 공백이 낀 주소는 붙여 읽어 채점하지 않는다', () => {
    // 붙여 읽으면 193.0.2.64가 되어 정답으로 채점된다.
    expect(gradeDrillInput({ kind: 'ipv4', value: 0xc1000240 }, '19 3.0.2.64')).toBe('invalid')
    expect(gradeDrillInput(address, '192.0.2.6 4')).toBe('invalid')
  })

  it('수는 숫자만 받는다', () => {
    expect(gradeDrillInput(count, '62')).toBe('correct')
    expect(gradeDrillInput(count, ' 62 ')).toBe('correct')
    expect(gradeDrillInput(count, '64')).toBe('wrong')
    for (const raw of ['', '6 2', '62개', '-62', '6.2']) {
      expect(gradeDrillInput(count, raw), raw).toBe('invalid')
    }
  })

  it('서비스 이름은 대소문자와 앞뒤 공백을 가리지 않는다', () => {
    expect(gradeDrillInput(service, 'Telnet')).toBe('correct')
    expect(gradeDrillInput(service, ' telnet ')).toBe('correct')
    expect(gradeDrillInput(service, 'TELNET')).toBe('correct')
    expect(gradeDrillInput(service, 'SSH')).toBe('wrong')
    expect(gradeDrillInput({ kind: 'service', value: 'HTTPS' }, 'HTTP')).toBe('wrong')
  })

  it('빈 서비스 이름은 채점하지 않는다', () => {
    expect(gradeDrillInput(service, '')).toBe('invalid')
    expect(gradeDrillInput(service, '   ')).toBe('invalid')
  })
})
