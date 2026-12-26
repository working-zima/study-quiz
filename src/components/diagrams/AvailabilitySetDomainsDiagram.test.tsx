import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { visualsByTopicId } from '../../data/azure'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { AvailabilitySetDomainsDiagram } from './AvailabilitySetDomainsDiagram'

const text = () => visualsByTopicId['azure-compute'].diagrams['availability-domains']
// 본문의 예와 같은 배치. 장애 도메인 A는 VM 1·VM 4, 재시작 그룹 X는 VM 1·VM 3이다.
const membership: Record<string, string[]> = { 'fd-a': ['vm-1', 'vm-4'], 'fd-b': ['vm-2'], 'fd-c': ['vm-3'] }
const tagOf: Record<string, string> = { 'vm-1': 'tag-x', 'vm-3': 'tag-x', 'vm-2': 'tag-y', 'vm-4': 'tag-y' }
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
  expect(Array.from(diagram().querySelectorAll('[data-group]'), (g) => g.getAttribute('data-group'))).toEqual(['fd-a', 'fd-b', 'fd-c'])
  const groupIds = Object.keys(membership)
  for (const a of groupIds) for (const b of groupIds) if (a < b) expect(overlaps(groupBox(a), groupBox(b)), `${a} ↔ ${b}`).toBe(false)

  // VM 카드는 하나씩만 있고, 자기 장애 도메인 상자 안에만 있다.
  for (const vm of vms) {
    expect(diagram().querySelectorAll(`[data-node="${vm}"]`)).toHaveLength(1)
    const name = diagram().querySelector(`[data-node="${vm}"] > text`)!
    expect(name).toHaveTextContent(text().nodes[vm])
    for (const [group, members] of Object.entries(membership)) {
      expect(inside(nodeBox(vm), groupBox(group)), `${vm} in ${group}`).toBe(members.includes(vm))
      if (!members.includes(vm)) expect(overlaps(nodeBox(vm), groupBox(group)), `${vm} ↔ ${group}`).toBe(false)
    }
    // 카드 안의 이름표가 재시작 그룹을 보인다. 이름표는 카드 안에 들고 VM 이름 아래에 있다.
    const tag = diagram().querySelector(`[data-node="${vm}"] [data-tag]`)!
    expect(tag.getAttribute('data-tag')).toBe(tagOf[vm])
    expect(tag).toHaveTextContent(text().notes![tagOf[vm]])
    const tagRect = rectBox(tag.querySelector('rect')!)
    expect(inside(tagRect, nodeBox(vm))).toBe(true)
    expect(estimateTextWidth(tag.textContent!, 9) * 1.15 + 8, tag.textContent!).toBeLessThanOrEqual(tagRect.width)
    expect(Number(name.getAttribute('y')) + 5).toBeLessThanOrEqual(tagRect.y)
  }

  // 장애 도메인 A의 VM 1·VM 4는 서버 두 대에 있고, 두 서버가 장비 하나를 함께 쓴다는 선이 장비에 닿는다.
  const equipment = nodeBox('equipment')
  expect(inside(equipment, groupBox('fd-a'))).toBe(true)
  const lines = Array.from(diagram().querySelectorAll('[data-link]'))
  expect(lines.map((line) => line.getAttribute('data-link')).sort()).toEqual(['vm-1', 'vm-4'])
  for (const line of lines) {
    const vm = nodeBox(line.getAttribute('data-link')!)
    expect(Number(line.getAttribute('y1'))).toBe(vm.y + vm.height)
    expect(Number(line.getAttribute('y2'))).toBe(equipment.y)
    expect(Number(line.getAttribute('x1'))).toBe(vm.x + vm.width / 2)
  }
  for (const [note, vm] of [['server-1', 'vm-1'], ['server-2', 'vm-4']]) {
    const el = diagram().querySelector(`[data-note="${note}"]`)!
    expect(el).toHaveTextContent(text().notes![note])
    const box = textBox(el)
    expect(inside(box, groupBox('fd-a'))).toBe(true)
    expect(box.y + box.height).toBeLessThan(nodeBox(vm).y)
  }

  // 라벨은 자기 상자 안에 들어가고, 글끼리·노드와 겹치지 않는다.
  for (const id of [...vms, 'equipment']) {
    const label = diagram().querySelector(`[data-node="${id}"] > text`)!.textContent!
    expect(estimateTextWidth(label, 10) * 1.15 + 12, label).toBeLessThanOrEqual(nodeBox(id).width)
  }
  for (const el of diagram().querySelectorAll('[data-group-label]')) {
    const id = el.getAttribute('data-group-label')!
    expect(el).toHaveTextContent(text().groups![id])
    expect(inside(textBox(el), groupBox(id)), id).toBe(true)
  }
  const nodes = [...vms, 'equipment'].map(nodeBox)
  const boxes = Array.from(diagram().querySelectorAll('[data-group-label], [data-note]'), textBox)
  boxes.forEach((box, i) => {
    for (const n of nodes) expect(overlaps(box, n), box.id).toBe(false)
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
  it('세로형: A를 위에, B와 C를 그 아래에 나란히 둔다', () => {
    expectLayout(280, 256)
    expect(groupBox('fd-b').y).toBeGreaterThan(groupBox('fd-a').y + groupBox('fd-a').height)
    expect(groupBox('fd-c').x).toBeGreaterThan(groupBox('fd-b').x + groupBox('fd-b').width)
  })
  describe('가로형 (768px 이상)', () => {
    beforeEach(() => {
      vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, media: WIDE_DIAGRAM_QUERY, addEventListener() {}, removeEventListener() {} })))
    })
    afterEach(() => { vi.unstubAllGlobals() })
    it('A를 왼쪽에, B와 C를 오른쪽에 쌓는다', () => {
      expectLayout(440, 176)
      expect(groupBox('fd-b').x).toBeGreaterThan(groupBox('fd-a').x + groupBox('fd-a').width)
      expect(groupBox('fd-c').y).toBeGreaterThan(groupBox('fd-b').y + groupBox('fd-b').height)
      expect(diagram().parentElement).toHaveAttribute('class', 'w-full')
    })
  })
})
