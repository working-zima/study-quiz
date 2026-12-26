import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { visualsByTopicId } from '../../data/azure'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { AvailabilitySetDomainsDiagram } from './AvailabilitySetDomainsDiagram'

const text = () => visualsByTopicId['azure-compute'].diagrams['availability-domains']
// 본문의 예와 같은 배치. 세로 칸은 장애 도메인, 가로 띠는 업데이트 도메인이다.
const faultDomains: Record<string, string[]> = { 'fd-a': ['vm-1', 'vm-4'], 'fd-b': ['vm-2'], 'fd-c': ['vm-3'] }
const updateDomains: Record<string, string[]> = { 'ud-x': ['vm-1', 'vm-3'], 'ud-y': ['vm-2', 'vm-4'] }
const vms = ['vm-1', 'vm-2', 'vm-3', 'vm-4']

const diagram = () => screen.getByRole('img')
function rectBox(rect: Element, id = ''): SvgBox {
  return { id, x: Number(rect.getAttribute('x')), y: Number(rect.getAttribute('y')), width: Number(rect.getAttribute('width')), height: Number(rect.getAttribute('height')) }
}
const groupBox = (id: string) => rectBox(diagram().querySelector(`[data-group="${id}"]`)!, id)
const nodeBox = (id: string) => rectBox(diagram().querySelector(`[data-node="${id}"] > rect`)!, id)
const inside = (a: SvgBox, b: SvgBox) => a.x > b.x && a.y > b.y && a.x + a.width < b.x + b.width && a.y + a.height < b.y + b.height
const overlaps = (a: SvgBox, b: SvgBox) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
function textBox(el: Element): SvgBox {
  const width = estimateTextWidth(el.textContent!, 9) * 1.15
  const x = Number(el.getAttribute('x'))
  return { id: el.textContent!, x: el.getAttribute('text-anchor') === 'middle' ? x - width / 2 : x, y: Number(el.getAttribute('y')) - 9, width, height: 9 }
}

function expectLayout(width: number, height: number) {
  render(<AvailabilitySetDomainsDiagram />)
  expect(diagram()).toHaveAttribute('viewBox', `0 0 ${width} ${height}`)
  expect(boxesOutsideViewBox(Array.from(diagram().querySelectorAll('rect'), (r) => rectBox(r)), [0, 0, width, height])).toEqual([])

  // 가용성 집합 상자가 두 가지 도메인과 VM을 모두 감싼다.
  for (const id of [...Object.keys(faultDomains), ...Object.keys(updateDomains)]) {
    expect(inside(groupBox(id), groupBox('availability-set')), id).toBe(true)
  }
  // 노트 스타일이 묶음 상자를 점선으로 물려줘도 띠만 점선이다.
  for (const id of ['availability-set', ...Object.keys(faultDomains)]) expect(diagram().querySelector(`[data-group="${id}"]`)).toHaveAttribute('stroke-dasharray', 'none')
  for (const id of Object.keys(updateDomains)) expect(diagram().querySelector(`[data-group="${id}"]`)).toHaveAttribute('stroke-dasharray', '4 3')
  // 같은 종류의 도메인끼리는 겹치지 않는다.
  for (const domains of [faultDomains, updateDomains]) {
    const ids = Object.keys(domains)
    for (const a of ids) for (const b of ids) if (a < b) expect(overlaps(groupBox(a), groupBox(b)), `${a} ↔ ${b}`).toBe(false)
  }
  // VM은 하나씩만 있고, 자기 장애 도메인 칸과 자기 업데이트 도메인 띠에만 들어 있다.
  for (const vm of vms) {
    expect(diagram().querySelectorAll(`[data-node="${vm}"]`)).toHaveLength(1)
    const label = diagram().querySelector(`[data-node="${vm}"] > text`)!
    expect(label).toHaveTextContent(text().nodes[vm])
    expect(estimateTextWidth(label.textContent!, 10) * 1.15 + 12).toBeLessThanOrEqual(nodeBox(vm).width)
    for (const [id, members] of Object.entries({ ...faultDomains, ...updateDomains })) {
      expect(inside(nodeBox(vm), groupBox(id)), `${vm} in ${id}`).toBe(members.includes(vm))
      if (!members.includes(vm)) expect(overlaps(nodeBox(vm), groupBox(id)), `${vm} ↔ ${id}`).toBe(false)
    }
  }

  // 이름은 자기 상자 안에 있고, 글끼리·VM과 겹치지 않는다. 띠의 이름은 어느 장애 도메인 칸에도 걸치지 않는다.
  const names = Array.from(diagram().querySelectorAll('[data-group-label]'))
  for (const id of ['availability-set', ...Object.keys(faultDomains), ...Object.keys(updateDomains)]) {
    const lines = names.filter((el) => el.getAttribute('data-group-label') === id)
    expect(lines.map((el) => el.textContent).join(' ')).toBe(text().groups![id])
    for (const el of lines) {
      expect(inside(textBox(el), groupBox(id)), id).toBe(true)
      if (id in updateDomains) for (const fd of Object.keys(faultDomains)) expect(overlaps(textBox(el), groupBox(fd)), `${id} ↔ ${fd}`).toBe(false)
    }
  }
  // 칸마다 함께 쓰는 전원·스위치를 적는다.
  for (const fd of Object.keys(faultDomains)) {
    const power = diagram().querySelector(`[data-note="${fd}-power"]`)!
    expect(power).toHaveTextContent(text().notes![`${fd}-power`])
    expect(inside(textBox(power), groupBox(fd)), fd).toBe(true)
  }
  const boxes = [...names, ...diagram().querySelectorAll('[data-note]')].map(textBox)
  boxes.forEach((box, i) => {
    for (const vm of vms) expect(overlaps(box, nodeBox(vm)), `${box.id} ↔ ${vm}`).toBe(false)
    for (const other of boxes.slice(i + 1)) expect(overlaps(box, other), `${box.id} ↔ ${other.id}`).toBe(false)
  })
}

describe('AvailabilitySetDomainsDiagram', () => {
  it('정적 도식이라 버튼이 없고 문구를 Azure JSON에서 읽는다', () => {
    const { container } = render(<AvailabilitySetDomainsDiagram />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('figure')).toHaveAttribute('aria-label', text().label)
    expect(diagram()).toHaveAttribute('aria-label', text().svgLabel)
    expect(screen.getByText(text().question!).tagName).toBe('P')
    expect(container.querySelector('figcaption')!.textContent).toBe(text().idleCaption)
    expect(text().scenarios).toEqual([])
    expect(diagram().parentElement).toHaveClass('-mx-4', 'w-full', 'max-w-[380px]', 'max-sm:w-[calc(100%+2rem)]', 'sm:mx-0')
  })
  it('큰 글씨 제목에는 짧은 물음만 두고, 나머지 설명은 범례에 둔다', () => {
    render(<AvailabilitySetDomainsDiagram />)
    expect(text().question!.length).toBeLessThanOrEqual(60)
    expect(text().question).toMatch(/\?$/)
    expect(screen.getByText(text().legend!)).toBeInTheDocument()
  })
  it('세로형: 장애 도메인은 세로 칸, 업데이트 도메인은 가로 띠다', () => {
    expectLayout(280, 192)
  })
  describe('가로형 (768px 이상)', () => {
    beforeEach(() => {
      vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, media: WIDE_DIAGRAM_QUERY, addEventListener() {}, removeEventListener() {} })))
    })
    afterEach(() => { vi.unstubAllGlobals() })
    it('같은 격자를 넓게 편다', () => {
      expectLayout(440, 192)
      expect(diagram().parentElement).toHaveAttribute('class', 'w-full')
    })
  })
})
