import type { DrillItem, IpQuestionType } from '../types/drill'
import { broadcastAddress, formatIpv4, networkAddress, prefixToMask, usableHostCount } from './ipv4'
import { shuffle } from './shuffle'

// 반복 연습의 IP 계산 문제(ADR-061). 문제는 데이터가 아니라 이 계산 규칙이 만든다.

export const IP_DRILL_PREFIXES = [24, 25, 26, 27, 28, 29, 30]

export const IP_QUESTION_TYPES: IpQuestionType[] = [
  'subnet-mask',
  'network-address',
  'broadcast-address',
  'first-host',
  'last-host',
  'host-count',
]

// 192.0.2.0 · 198.51.100.0 · 203.0.113.0 — 문서의 예로 쓰라고 남겨 둔 주소다. 이 과목의 개념 글도 이 범위를 예로 쓴다.
export const IP_DRILL_NETWORKS = [0xc0000200, 0xc6336400, 0xcb007100]

const QUESTIONS: Record<IpQuestionType, string> = {
  'subnet-mask': '서브넷 마스크를 점 10진 표기로 적으면?',
  'network-address': '이 호스트가 속한 네트워크의 네트워크 주소는?',
  'broadcast-address': '이 호스트가 속한 네트워크의 브로드캐스트 주소는?',
  'first-host': '이 호스트가 속한 네트워크에서 호스트에 붙일 수 있는 첫 주소는?',
  'last-host': '이 호스트가 속한 네트워크에서 호스트에 붙일 수 있는 마지막 주소는?',
  'host-count': '이 호스트가 속한 네트워크에서 호스트에 붙일 수 있는 주소는 몇 개일까?',
}

const SUPERSCRIPT_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹'

function pick<T>(items: T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)]
}

// 한 세트의 유형. 여섯을 섞은 순서대로 돌려 담으므로 10문제면 2·2·2·2·1·1이 되고, 한 문제씩인 두 유형은 세트마다 다르다.
export function pickIpQuestionTypes(rng: () => number, size: number): IpQuestionType[] {
  const order = shuffle(IP_QUESTION_TYPES, rng)
  return shuffle(Array.from({ length: size }, (_, index) => order[index % order.length]), rng)
}

export function buildIpSet(rng: () => number, size: number): DrillItem[] {
  return pickIpQuestionTypes(rng, size).map((type) => buildIpItem(type, pick(IP_DRILL_PREFIXES, rng), rng))
}

// 난수는 문서용 /24 하나 → 그 안의 서브넷 하나 → 그 서브넷의 호스트 주소 하나 차례로 쓴다.
export function buildIpItem(type: IpQuestionType, prefix: number, rng: () => number): DrillItem {
  const blockSize = 2 ** (32 - prefix)
  const network = pick(IP_DRILL_NETWORKS, rng) + Math.floor(rng() * (256 / blockSize)) * blockSize
  const broadcast = network + blockSize - 1
  // 첫·마지막 호스트를 물을 때 그 주소를 문제에 내면 답을 보여 주는 셈이라 뺀다.
  const excluded = type === 'first-host' ? network + 1 : type === 'last-host' ? broadcast - 1 : null
  const hosts = Array.from({ length: blockSize - 2 }, (_, index) => network + 1 + index)
    .filter((host) => host !== excluded)
  const address = pick(hosts, rng)

  const prompt = `호스트 주소가 \`${formatIpv4(address)}/${prefix}\`일 때, ${QUESTIONS[type]}`
  if (type === 'host-count') {
    const count = usableHostCount(prefix)
    return { prompt, answer: { kind: 'number', value: count }, answerText: String(count), explanation: explainHostCount(prefix) }
  }

  const answer = type === 'subnet-mask' ? prefixToMask(prefix)
    : type === 'network-address' ? networkAddress(address, prefix)
    : type === 'broadcast-address' ? broadcastAddress(address, prefix)
    : type === 'first-host' ? networkAddress(address, prefix) + 1
    : broadcastAddress(address, prefix) - 1
  const explanation = type === 'subnet-mask' ? explainMask(prefix) : explainRange(type, address, prefix)
  return { prompt, answer: { kind: 'ipv4', value: answer }, answerText: formatIpv4(answer), explanation }
}

// 해설의 숫자 뒤에는 「이다」「이면」처럼 받침과 상관없는 꼴만 붙인다. 「은/는」「이/가」는 숫자를 읽는 소리에 따라 갈린다.

function explainMask(prefix: number): string {
  const mask = `\`${formatIpv4(prefixToMask(prefix))}\``
  const ones = prefix - 24
  if (ones === 0) {
    return `접두사 길이가 ${prefix}이면 앞 ${prefix}비트가 1이고 넷째 옥텟 8비트는 모두 0이다. 그래서 마스크는 ${mask}이다.`
  }
  const bits = '1'.repeat(ones) + '0'.repeat(8 - ones)
  const octet = prefixToMask(prefix) & 255
  return `접두사 길이가 ${prefix}이면 앞 ${prefix}비트가 1이다. 앞 세 옥텟은 255이고, 넷째 옥텟은 앞 ${ones}비트만 1인 \`${bits}\`, `
    + `곧 ${octet}이므로 마스크는 ${mask}이다.`
}

function explainRange(type: IpQuestionType, address: number, prefix: number): string {
  const hostBits = 32 - prefix
  const network = networkAddress(address, prefix)
  const broadcast = broadcastAddress(address, prefix)
  const lead = `접두사 길이가 ${prefix}이면 호스트 부분이 ${hostBits}비트라 주소가 ${2 ** hostBits}개씩 한 구간이다. `
    + `넷째 옥텟이 ${address & 255}이면 ${network & 255}~${broadcast & 255} 구간에 든다.`
  const code = (value: number) => `\`${formatIpv4(value)}\``
  const conclusion = type === 'network-address' ? `네트워크 주소는 호스트 부분이 모두 0인 구간의 첫 주소 ${code(network)}이다.`
    : type === 'broadcast-address' ? `브로드캐스트 주소는 호스트 부분이 모두 1인 구간의 마지막 주소 ${code(broadcast)}이다.`
    : type === 'first-host' ? `첫 호스트 주소는 네트워크 주소 ${code(network)} 바로 다음인 ${code(network + 1)}이다.`
    : `마지막 호스트 주소는 브로드캐스트 주소 ${code(broadcast)} 바로 앞인 ${code(broadcast - 1)}이다.`
  return `${lead} ${conclusion}`
}

function explainHostCount(prefix: number): string {
  const hostBits = 32 - prefix
  return `접두사 길이가 ${prefix}이면 호스트 부분이 ${hostBits}비트라 주소가 2${SUPERSCRIPT_DIGITS[hostBits]} = ${2 ** hostBits}개다. `
    + `네트워크 주소와 브로드캐스트 주소 둘을 빼면 호스트에 붙일 수 있는 주소는 ${usableHostCount(prefix)}개다.`
}
