// IPv4 주소 계산(반복 연습, ADR-061). 주소는 32비트 부호 없는 정수로 들고 다닌다.
// JavaScript의 비트 연산은 결과를 부호 있는 32비트로 돌려주므로, 연산 뒤에는 늘 `>>> 0`으로 부호 없는 값으로 되돌린다.

const OCTET_PATTERN = /^\d{1,3}$/

// 점으로 나눈 0~255 숫자 넷이 아니면 null이다. 앞뒤와 점 둘레의 공백은 읽고 넘어간다.
// 숫자 사이에 낀 공백은 형식 오류다 — `19 3`을 193으로 붙여 읽으면 오타가 채점된다.
export function parseIpv4(text: string): number | null {
  const parts = text.split('.').map((part) => part.trim())
  if (parts.length !== 4 || parts.some((part) => !OCTET_PATTERN.test(part))) return null
  const octets = parts.map(Number)
  if (octets.some((octet) => octet > 255)) return null
  return octets.reduce((value, octet) => value * 256 + octet, 0)
}

export function formatIpv4(value: number): string {
  return [24, 16, 8, 0].map((shift) => (value >>> shift) & 255).join('.')
}

export function prefixToMask(prefix: number): number {
  // 32비트를 통째로 미는 `<< 32`는 JavaScript에서 `<< 0`과 같아서 /0은 따로 둔다.
  return prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0
}

export function networkAddress(address: number, prefix: number): number {
  return (address & prefixToMask(prefix)) >>> 0
}

export function broadcastAddress(address: number, prefix: number): number {
  return (address | ~prefixToMask(prefix)) >>> 0
}

// 네트워크 주소와 브로드캐스트 주소를 뺀 수. 호스트 부분이 2비트 이상(접두사 30 이하)일 때의 셈이다.
export function usableHostCount(prefix: number): number {
  return 2 ** (32 - prefix) - 2
}
