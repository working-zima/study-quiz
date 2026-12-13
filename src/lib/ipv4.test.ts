import { describe, expect, it } from 'vitest'
import {
  broadcastAddress,
  formatIpv4,
  networkAddress,
  parseIpv4,
  prefixToMask,
  usableHostCount,
} from './ipv4'

const ip = (text: string) => {
  const value = parseIpv4(text)
  if (value === null) throw new Error(`테스트 주소가 잘못됐다: ${text}`)
  return value
}

describe('parseIpv4', () => {
  it('점으로 나눈 0~255 숫자 넷을 32비트 부호 없는 정수로 읽는다', () => {
    expect(parseIpv4('0.0.0.0')).toBe(0)
    expect(parseIpv4('192.0.2.1')).toBe(0xc0000201)
    expect(parseIpv4('255.255.255.255')).toBe(0xffffffff)
  })

  it('앞뒤와 점 둘레의 공백은 읽고 넘어간다', () => {
    expect(parseIpv4(' 192.0.2.64 ')).toBe(0xc0000240)
    expect(parseIpv4('192. 0 .2.64')).toBe(0xc0000240)
  })

  it('숫자 사이에 낀 공백은 형식 오류다 — 다른 주소로 붙여 읽지 않는다', () => {
    for (const text of ['19 3.0.2.64', '192.0.2.6 4', '1 9 2.0.2.64', '192.0.2.64 1']) {
      expect(parseIpv4(text), text).toBeNull()
    }
  })

  it('형식이 틀리면 null이다', () => {
    for (const text of ['', '192.0.2', '192.0.2.1.5', '192.0.2.256', '192.0.2.-1', '192.0.2.a', '192..2.1', '1234.0.0.1', '192.0.2.64/26']) {
      expect(parseIpv4(text), text).toBeNull()
    }
  })
})

describe('formatIpv4', () => {
  it('점 10진 표기로 적는다', () => {
    expect(formatIpv4(0)).toBe('0.0.0.0')
    expect(formatIpv4(0xc0000282)).toBe('192.0.2.130')
    expect(formatIpv4(0xffffffff)).toBe('255.255.255.255')
  })

  it('읽은 값을 다시 적으면 같은 글이다', () => {
    for (const text of ['198.51.100.10', '203.0.113.255', '10.0.0.1']) {
      expect(formatIpv4(ip(text))).toBe(text)
    }
  })
})

describe('prefixToMask', () => {
  it('/24~/30의 마스크는 개념 본문(subnet-sizing)의 값과 같다', () => {
    const masks: Record<number, string> = {
      24: '255.255.255.0',
      25: '255.255.255.128',
      26: '255.255.255.192',
      27: '255.255.255.224',
      28: '255.255.255.240',
      29: '255.255.255.248',
      30: '255.255.255.252',
    }
    for (const [prefix, mask] of Object.entries(masks)) {
      expect(formatIpv4(prefixToMask(Number(prefix)))).toBe(mask)
    }
  })

  it('옛 클래스 마스크도 맞는다', () => {
    expect(formatIpv4(prefixToMask(8))).toBe('255.0.0.0')
    expect(formatIpv4(prefixToMask(16))).toBe('255.255.0.0')
    expect(formatIpv4(prefixToMask(19))).toBe('255.255.224.0')
  })
})

describe('networkAddress · broadcastAddress', () => {
  it('개념 본문의 예: 192.0.2.130/26의 네트워크 주소는 192.0.2.128이다', () => {
    expect(formatIpv4(networkAddress(ip('192.0.2.130'), 26))).toBe('192.0.2.128')
    expect(formatIpv4(broadcastAddress(ip('192.0.2.130'), 26))).toBe('192.0.2.191')
  })

  it('같은 /26 안의 주소는 같은 네트워크다', () => {
    expect(formatIpv4(networkAddress(ip('192.0.2.150'), 26))).toBe('192.0.2.128')
    expect(formatIpv4(networkAddress(ip('192.0.2.30'), 26))).toBe('192.0.2.0')
  })

  it('/24와 /30 경계도 맞는다', () => {
    expect(formatIpv4(networkAddress(ip('198.51.100.77'), 24))).toBe('198.51.100.0')
    expect(formatIpv4(broadcastAddress(ip('198.51.100.77'), 24))).toBe('198.51.100.255')
    expect(formatIpv4(networkAddress(ip('203.0.113.78'), 30))).toBe('203.0.113.76')
    expect(formatIpv4(broadcastAddress(ip('203.0.113.78'), 30))).toBe('203.0.113.79')
  })

  it('맨 위 주소에서도 부호가 뒤집히지 않는다', () => {
    expect(broadcastAddress(ip('255.255.255.1'), 24)).toBe(0xffffffff)
    expect(networkAddress(ip('255.255.255.200'), 25)).toBe(0xffffff80)
  })
})

describe('usableHostCount', () => {
  it('호스트 부분이 h비트면 2를 h번 곱한 수에서 2를 뺀다', () => {
    expect([24, 25, 26, 27, 28, 29, 30].map(usableHostCount)).toEqual([254, 126, 62, 30, 14, 6, 2])
  })
})
