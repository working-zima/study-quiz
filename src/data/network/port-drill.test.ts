import { describe, expect, it } from 'vitest'
import type { PortDrillEntry } from '../../types/drill'
import portDrill from './port-drill.json'
import portsVisuals from './visuals/ports.json'

// 반복 연습의 포트 데이터는 포트 표를 따라간다(ADR-061). 표가 기준이고, 표를 고치면 이 파일도 함께 고쳐야 여기가 지난다.
const entries: PortDrillEntry[] = portDrill

const tableNodes: Record<string, string> = portsVisuals.diagrams['well-known-ports'].nodes
const tableRows = Object.keys(tableNodes)
  .filter((key) => key.endsWith('-name'))
  .map((key) => {
    const id = key.slice(0, -'-name'.length)
    return {
      service: tableNodes[`${id}-name`],
      ports: tableNodes[`${id}-port`].split(' · ').map(Number),
      transport: tableNodes[`${id}-transport`],
    }
  })

describe('port-drill.json — 포트 표와 맞대기', () => {
  it('표는 서비스 여덟이고 번호는 열이다', () => {
    expect(tableRows).toHaveLength(8)
    expect(tableRows.flatMap((row) => row.ports)).toHaveLength(10)
  })

  it('짝마다 서비스·번호·전송 프로토콜이 표의 한 줄과 같다', () => {
    for (const entry of entries) {
      const row = tableRows.find((candidate) => candidate.service === entry.service)
      expect(row, entry.service).toBeDefined()
      expect(row?.ports, `${entry.service} ${entry.port}`).toContain(entry.port)
      expect(entry.transport, entry.service).toBe(row?.transport)
    }
  })

  it('표의 번호는 모두 한 번씩 짝으로 있다', () => {
    for (const row of tableRows) {
      for (const port of row.ports) {
        const matches = entries.filter((entry) => entry.service === row.service && entry.port === port)
        expect(matches, `${row.service} ${port}`).toHaveLength(1)
      }
    }
    expect(entries).toHaveLength(10)
  })

  it('번호가 겹치지 않아 번호 → 서비스의 답이 하나다', () => {
    const ports = entries.map((entry) => entry.port)
    expect(new Set(ports).size).toBe(ports.length)
  })
})

describe('port-drill.json — 문제문과 해설', () => {
  it('두 문제문은 물음표로 끝난다', () => {
    for (const entry of entries) {
      expect(entry.servicePrompt.endsWith('?'), entry.servicePrompt).toBe(true)
      expect(entry.portPrompt.endsWith('?'), entry.portPrompt).toBe(true)
    }
  })

  it('서비스 → 번호 문제문에는 번호가, 번호 → 서비스 문제문에는 서비스 이름이 없다', () => {
    for (const entry of entries) {
      expect(entry.servicePrompt, entry.servicePrompt).not.toContain(String(entry.port))
      expect(entry.servicePrompt, entry.servicePrompt).toContain(entry.service)
      expect(entry.portPrompt, entry.portPrompt).toContain(String(entry.port))
      expect(entry.portPrompt.toUpperCase(), entry.portPrompt).not.toContain(entry.service.toUpperCase())
    }
  })

  it('FTP 20번은 두 문제문 모두 능동 모드를 적는다', () => {
    const ftpData = entries.find((entry) => entry.service === 'FTP' && entry.port === 20)
    expect(ftpData?.servicePrompt).toContain('능동 모드')
    expect(ftpData?.portPrompt).toContain('능동 모드')
  })

  it('해설은 그 번호를 적는다', () => {
    for (const entry of entries) {
      expect(entry.explanation, `${entry.service} ${entry.port}`).toContain(String(entry.port))
    }
  })
})
