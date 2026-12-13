// 반복 연습(ADR-061)의 타입. 문제 은행의 Question(content.ts)과 섞지 않는다 —
// 연습 문항에는 id·근거 개념이 없고 진행률·복습 목록에 남지 않는다.

export type DrillKind = 'ip' | 'ports'

// 채점에 쓰는 정답. 주소·마스크는 32비트 부호 없는 정수로 들고 비교한다.
export type DrillAnswer =
  | { kind: 'ipv4'; value: number }
  | { kind: 'number'; value: number }
  | { kind: 'service'; value: string }

export interface DrillItem {
  prompt: string // 백틱 표기는 고정폭 글꼴로 그린다(EmphasizedText)
  answer: DrillAnswer
  answerText: string // 화면에 보이는 정답
  explanation: string
}

export type IpQuestionType =
  | 'subnet-mask'
  | 'network-address'
  | 'broadcast-address'
  | 'first-host'
  | 'last-host'
  | 'host-count'

// 포트 표(visuals/ports.json의 well-known-ports)의 (서비스, 포트) 짝 하나. 번호를 둘 쓰는 서비스는 짝도 둘이다.
export interface PortDrillEntry {
  service: string
  port: number
  transport: string // 표의 칸 그대로. 'TCP'·'UDP'·'UDP · TCP'
  servicePrompt: string // 서비스 → 번호 문제문
  portPrompt: string // 번호 → 서비스 문제문
  explanation: string
}

export interface SubjectDrill {
  ports: PortDrillEntry[]
}
