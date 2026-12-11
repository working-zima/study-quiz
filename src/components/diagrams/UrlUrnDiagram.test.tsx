import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { UrlUrnDiagram, urlUrnScenarios } from './UrlUrnDiagram'

const topicId = 'uri-web-server'
const anchorConceptId = `${topicId}.url-urn`
const labels: Record<string, string> = {
  'url': 'https://www.example.com/docs/guide',
  'urn': 'urn:ietf:rfc:3986',
  'doc-before': 'RFC 3986 문서',
  'doc-after': 'RFC 3986 문서',
}
const groupLabels: Record<string, string> = { 'old-server': '서버 www.example.com', 'new-server': '다른 서버' }
const noteLabels: Record<string, string> = { unreachable: '닿지 못함' }
const noteScenario: Record<string, string> = { unreachable: 'after' }
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
// 위에는 같은 문서를 가리키는 두 식별자를, 아래에는 문서가 놓인 두 서버 박스를 둔다. 옮기기 전 문서는 옛 서버 박스 안에,
// 옮긴 뒤 문서는 다른 서버 박스 안에 따로 둔다 — 같은 자리에 겹쳐 두고 흐림으로 가리지 않는다.
const identifierNodes = ['url', 'urn']
const docIn: Record<string, string> = { 'doc-before': 'old-server', 'doc-after': 'new-server' }

const tallPaths: Record<string, string> = {
  'url-before': 'M88 48 V132',
  'urn-before': 'M136 80 H112 V132',
  'url-after': 'M88 48 V120',
  'urn-after': 'M200 96 V132',
}
const widePaths: Record<string, string> = {
  'url-before': 'M88 48 V96',
  'urn-before': 'M300 48 V68 H152 V96',
  'url-after': 'M88 48 V88',
  'urn-after': 'M356 48 V96',
}
// 경로마다 출발과 도착. 옮긴 뒤의 URL은 옛 서버 박스의 변에서 끝나고 어느 노드에도 닿지 않는다 — 그곳에는 문서가 없다.
const ends: Record<string, [string, string]> = {
  'url-before': ['url', 'doc-before'],
  'urn-before': ['urn', 'doc-before'],
  'url-after': ['url', 'old-server'],
  'urn-after': ['urn', 'doc-after'],
}

const question = '문서가 다른 곳으로 옮겨지면 어떤 이름이 남을까?'
const figureName = '같은 문서를 URL과 URN으로 가리킬 때, 문서를 다른 서버로 옮기기 전과 뒤에 두 식별자가 어디에 닿는지 견주는 도식'
const svgName = '위에 https://www.example.com/docs/guide와 urn:ietf:rfc:3986을 두고, 아래에 서버 www.example.com 박스와 다른 서버 박스를 나란히 놓아 각각에 RFC 3986 문서를 둔 그림'
const idleCaption = '같은 문서를 URL과 URN 두 가지로 가리킨다. 버튼을 고르면 문서를 다른 서버로 옮기기 전과 옮긴 뒤에, 두 식별자가 각각 그 문서에 닿는지 볼 수 있다.'
const legend = '위의 두 상자는 같은 문서를 가리키는 URL과 URN이고, 아래 두 박스는 문서가 놓이는 서버다. 화살표는 식별자가 가리키는 곳으로 간다. 곁말 「닿지 못함」은 그 URL로는 문서에 닿지 못한다는 뜻이다.'
const expectedScenarios = [
  {
    id: 'before', label: '옮기기 전',
    nodes: ['url', 'urn', 'doc-before'], paths: ['url-before', 'urn-before'],
    caption: 'RFC 3986 문서가 서버 www.example.com의 /docs/guide에 있을 때다. URL은 문서가 있는 서버와 자리를 적어 그 문서를 찾아가게 하고, URN은 위치 없이 이름으로 같은 문서를 가리킨다.',
  },
  {
    id: 'after', label: '옮긴 뒤',
    nodes: ['url', 'urn', 'doc-after'], paths: ['url-after', 'urn-after'],
    caption: '문서를 다른 서버로 옮기고 www.example.com에서는 지운 뒤다. 옛 URL대로 서버 www.example.com을 찾아가도 그곳에는 문서가 없어 닿지 못하지만, URN은 위치를 담지 않았으므로 그대로 같은 문서를 가리킨다.',
  },
]

const svg = () => screen.getByRole('img', { name: svgName })
const select = async (label: string) => { await act(async () => { await userEvent.click(screen.getByRole('button', { name: label })) }) }

function readBox(rect: Element, id = ''): SvgBox {
  return {
    id,
    x: Number(rect.getAttribute('x')), y: Number(rect.getAttribute('y')),
    width: Number(rect.getAttribute('width')), height: Number(rect.getAttribute('height')),
  }
}

const nodeBox = (id: string) => readBox(svg().querySelector(`[data-node="${id}"] rect`)!, id)
const groupBox = (id: string) => readBox(svg().querySelector(`[data-group="${id}"]`)!, id)
const label = (id: string) => svg().querySelector(`[data-node="${id}"] text`)!.textContent!
const note = (id: string) => svg().querySelector(`[data-note="${id}"]`)
const isBright = (id: string) => svg().querySelector(`[data-node="${id}"]`)!.getAttribute('opacity') === '1'
const shownPaths = () => Array.from(svg().querySelectorAll('[data-path]'), (path) => path.getAttribute('data-path')!)
const shownNotes = () => Array.from(svg().querySelectorAll('[data-note]'), (item) => item.getAttribute('data-note')!)

function overlaps(a: SvgBox, b: SvgBox) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}

function contains(outer: SvgBox, inner: SvgBox) {
  return inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height
}

// 글자 크기 9인 글자가 차지하는 상자. 반각 글자가 화면에서 더 넓게 그려지는 것을 생각해 폭을 1.15배로 잡는다.
function textBox(text: Element, id: string): SvgBox {
  const x = Number(text.getAttribute('x'))
  const y = Number(text.getAttribute('y'))
  const width = estimateTextWidth(text.textContent!, 9) * 1.15
  const anchor = text.getAttribute('text-anchor')
  const left = anchor === 'end' ? x - width : anchor === 'middle' ? x - width / 2 : x
  return { id, x: left, y: y - 9, width, height: 9 }
}

type Segment = { x1: number, y1: number, x2: number, y2: number }

// 직교 경로를 선분 목록으로 편다. M/H/V만 나온다.
function segments(d: string) {
  const result: Segment[] = []
  let x = 0
  let y = 0
  for (const [, command, first, second] of d.matchAll(/([MHV])(-?\d+)(?: (-?\d+))?/gu)) {
    if (command === 'M') { x = Number(first); y = Number(second); continue }
    const next = command === 'H' ? { x: Number(first), y } : { x, y: Number(first) }
    result.push({ x1: x, y1: y, x2: next.x, y2: next.y })
    x = next.x
    y = next.y
  }
  return result
}

// 선분이 상자 안쪽을 지나는가. 변에 닿기만 하는 것은 세지 않는다.
function crossesInside(segment: Segment, box: SvgBox) {
  const left = Math.min(segment.x1, segment.x2)
  const right = Math.max(segment.x1, segment.x2)
  const top = Math.min(segment.y1, segment.y2)
  const bottom = Math.max(segment.y1, segment.y2)
  if (top === bottom) return top > box.y && top < box.y + box.height && Math.min(right, box.x + box.width) > Math.max(left, box.x)
  return left > box.x && left < box.x + box.width && Math.min(bottom, box.y + box.height) > Math.max(top, box.y)
}

// 선분이 상자에 닿는가. 변에 닿는 것도 센다.
function touches(segment: Segment, box: SvgBox) {
  const left = Math.min(segment.x1, segment.x2)
  const right = Math.max(segment.x1, segment.x2)
  const top = Math.min(segment.y1, segment.y2)
  const bottom = Math.max(segment.y1, segment.y2)
  return left <= box.x + box.width && right >= box.x && top <= box.y + box.height && bottom >= box.y
}

function onEdge(x: number, y: number, box: SvgBox) {
  const insideX = x >= box.x && x <= box.x + box.width
  const insideY = y >= box.y && y <= box.y + box.height
  return ((x === box.x || x === box.x + box.width) && insideY) || ((y === box.y || y === box.y + box.height) && insideX)
}

function lineEnds(d: string) {
  const list = segments(d)
  return { start: { x: list[0].x1, y: list[0].y1 }, end: { x: list[list.length - 1].x2, y: list[list.length - 1].y2 } }
}

// 경로 끝이 닿은 곳 — 노드의 변이 먼저고, 아니면 서버 박스의 변이다.
const nodeAt = (point: { x: number, y: number }) => nodeIds.find((id) => onEdge(point.x, point.y, nodeBox(id)))
const endAt = (point: { x: number, y: number }) => nodeAt(point) ?? groupIds.find((id) => onEdge(point.x, point.y, groupBox(id)))
const groupLabelBox = (id: string) => textBox(svg().querySelector(`[data-group-label="${id}"]`)!, `${id}-label`)

function mockMatchMedia(matches: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>()
  const mediaQuery = {
    matches,
    media: WIDE_DIAGRAM_QUERY,
    addEventListener: vi.fn((type: string, listener: (event: MediaQueryListEvent) => void) => {
      if (type === 'change') listeners.add(listener)
    }),
    removeEventListener: vi.fn((type: string, listener: (event: MediaQueryListEvent) => void) => {
      if (type === 'change') listeners.delete(listener)
    }),
  }
  vi.stubGlobal('matchMedia', vi.fn(() => mediaQuery))
  return (nextMatches: boolean) => {
    mediaQuery.matches = nextMatches
    act(() => listeners.forEach((listener) => listener(Object.assign(new Event('change'), { matches: nextMatches, media: mediaQuery.media }) as MediaQueryListEvent)))
  }
}

function layoutTests(wide: boolean) {
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 168] : [0, 0, 280, 200]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<UrlUrnDiagram />)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(svg()).toHaveAttribute('viewBox', viewBox.join(' '))
    expect(svg().parentElement).toHaveAttribute('class', wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0')
    const title = screen.getByText(question)
    expect(title.tagName).toBe('P')
    expect(title).toHaveClass('text-sm', 'text-title')
    expect(title.compareDocumentPosition(screen.getByRole('button', { name: '전체' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('처음에는 노드가 모두 선명하고 화살표와 곁말 없이 선택 안내가 나온다', () => {
    const { container } = render(<UrlUrnDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<UrlUrnDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(shownNotes()).toEqual(Object.keys(noteScenario).filter((id) => noteScenario[id] === scenario.id))
    for (const id of shownNotes()) expect(note(id)!.textContent).toBe(noteLabels[id])
    expect(shownPaths()).toEqual(scenario.paths)
    for (const path of svg().querySelectorAll('[data-path]')) {
      expect(path).toHaveAttribute('d', paths[path.getAttribute('data-path')!])
      expect(path).toHaveAttribute('stroke-width', '2')
      expect(path).toHaveClass('stroke-title')
      expect(path).toHaveAttribute('marker-end', `url(#${svg().querySelector('marker')!.id})`)
      expect(path.closest('[opacity]')).toBeNull()
    }
    for (const id of groupIds) expect(svg().querySelector(`[data-group="${id}"]`)!.closest('[opacity]'), id).toBeNull()
    expect(container.querySelector('figcaption')!.textContent).toBe(scenario.caption)
    expect(container.querySelector('figcaption')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: scenario.label })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'false')
  })

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨·곁말·그룹 라벨이 자리에 들어간다`, async () => {
    render(<UrlUrnDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length + groupIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    expect(overlaps(groupBox('old-server'), groupBox('new-server'))).toBe(false)
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    // 두 식별자는 서버 박스 밖 위에, 두 문서는 저마다의 서버 박스 안에 놓인다.
    for (const id of identifierNodes) {
      for (const group of groupIds) {
        expect(overlaps(nodeBox(id), groupBox(group)), `${id} ↔ ${group}`).toBe(false)
        expect(nodeBox(id).y + 32, `${id} ↔ ${group}`).toBeLessThan(groupBox(group).y)
      }
    }
    for (const [id, group] of Object.entries(docIn)) expect(contains(groupBox(group), nodeBox(id)), id).toBe(true)
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      return box
    })
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      const noteTexts = shownNotes().map((id) => {
        const element = note(id)!
        expect(element).toHaveAttribute('font-size', '9')
        expect(element).toHaveClass('fill-muted')
        return textBox(element, id)
      })
      const texts = [...noteTexts, ...groupTexts]
      for (const box of texts) {
        expect(box.x, box.id).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width, box.id).toBeLessThanOrEqual(viewBox[2])
        expect(box.y, box.id).toBeGreaterThanOrEqual(0)
        expect(box.y + box.height, box.id).toBeLessThanOrEqual(viewBox[3])
        for (const id of nodeIds) expect(overlaps(box, nodeBox(id)), `${box.id} ↔ ${id}`).toBe(false)
        for (const d of Object.values(paths)) {
          for (const segment of segments(d)) expect(touches(segment, box), `${box.id} ↔ 선`).toBe(false)
        }
      }
      // 곁말은 서버 박스 밖, 식별자 줄과 서버 박스 사이의 빈자리에 위아래 4 이상을 비우고 놓인다.
      for (const box of noteTexts) {
        for (const group of groupIds) {
          expect(overlaps(box, groupBox(group)), `${box.id} ↔ ${group}`).toBe(false)
          expect(box.y + box.height + 4, `${box.id} ↔ ${group}`).toBeLessThanOrEqual(groupBox(group).y)
        }
        for (const id of identifierNodes) expect(box.y, `${box.id} ↔ ${id}`).toBeGreaterThanOrEqual(nodeBox(id).y + 32 + 4)
      }
      for (let i = 0; i < texts.length; i += 1) {
        for (const other of texts.slice(i + 1)) expect(overlaps(texts[i], other), `${texts[i].id} ↔ ${other.id}`).toBe(false)
      }
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표 양 끝은 노드나 박스의 변에 닿고 어떤 선분도 노드 안이나 그룹 라벨을 지나거나 같은 시나리오의 다른 화살표와 만나지 않는다', async () => {
    render(<UrlUrnDiagram />)
    for (const [id, d] of Object.entries(paths)) {
      for (const segment of segments(d)) {
        for (const node of nodeIds) expect(crossesInside(segment, nodeBox(node)), `${id} ↔ ${node}`).toBe(false)
        for (const group of groupIds) expect(touches(segment, groupLabelBox(group)), `${id} ↔ ${group} 라벨`).toBe(false)
      }
      const { start, end } = lineEnds(d)
      expect(endAt(start), `${id} 시작`).toBe(ends[id][0])
      expect(endAt(end), `${id} 끝`).toBe(ends[id][1])
    }
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      const lines = shownPaths()
      for (let i = 0; i < lines.length; i += 1) {
        for (const other of lines.slice(i + 1)) {
          for (const a of segments(paths[lines[i]])) {
            for (const b of segments(paths[other])) {
              const box = { id: '', x: Math.min(b.x1, b.x2), y: Math.min(b.y1, b.y2), width: Math.abs(b.x2 - b.x1), height: Math.abs(b.y2 - b.y1) }
              expect(touches(a, box), `${lines[i]} ↔ ${other}`).toBe(false)
            }
          }
        }
      }
    }
  })

  // 요점: 문서를 옮긴 뒤 URL에서 나가는 화살표는 옛 서버 박스에서 끝나 어느 노드에도 닿지 않고(곁말 「닿지 못함」),
  // URN에서 나가는 화살표는 두 시나리오 모두에서 보이며 그때 선명한 문서 노드에 닿는다.
  it('옮긴 뒤 URL은 어느 노드에도 닿지 못하고, URN은 옮기기 전에도 뒤에도 문서에 닿는다', async () => {
    render(<UrlUrnDiagram />)
    const from = (node: string) => shownPaths().filter((id) => nodeAt(lineEnds(paths[id]).start) === node)
    expect(label('doc-after')).toBe(label('doc-before'))

    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      const fromUrn = from('urn')
      expect(fromUrn, scenario.id).toHaveLength(1)
      const target = nodeAt(lineEnds(paths[fromUrn[0]]).end)
      expect(Object.keys(docIn), scenario.id).toContain(target)
      expect(isBright(target!), scenario.id).toBe(true)
      expect(from('url'), scenario.id).toHaveLength(1)
    }

    await select('옮기기 전')
    expect(nodeAt(lineEnds(paths[from('url')[0]]).end)).toBe('doc-before')
    expect(isBright('doc-before')).toBe(true)
    expect(isBright('doc-after')).toBe(false)
    expect(shownNotes()).toEqual([])

    await select('옮긴 뒤')
    const urlEnd = lineEnds(paths[from('url')[0]]).end
    expect(nodeAt(urlEnd)).toBeUndefined()
    expect(onEdge(urlEnd.x, urlEnd.y, groupBox('old-server'))).toBe(true)
    expect(nodeAt(lineEnds(paths[from('urn')[0]]).end)).toBe('doc-after')
    expect(isBright('doc-before')).toBe(false)
    expect(isBright('doc-after')).toBe(true)
    expect(shownNotes()).toEqual(['unreachable'])
    // 곁말 「닿지 못함」은 끊긴 URL 화살표 바로 옆, 화살표가 지나는 높이에 놓인다.
    const unreachable = textBox(note('unreachable')!, 'unreachable')
    const urlLine = segments(paths[from('url')[0]])[0]
    expect(unreachable.y).toBeGreaterThanOrEqual(Math.min(urlLine.y1, urlLine.y2))
    expect(unreachable.y + unreachable.height).toBeLessThanOrEqual(Math.max(urlLine.y1, urlLine.y2))
    expect(urlLine.x1 - (unreachable.x + unreachable.width)).toBeLessThanOrEqual(12)

    const concept = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!
    const body = concept.paragraphs.join('\n')
    expect(body).toContain('`https://www.example.com/docs/guide`가 RFC 3986을 올려 둔 것이라 하자')
    expect(body).toContain('URN `urn:ietf:rfc:3986`으로도 가리킬 수 있다')
    expect(body).toContain('그곳에는 문서가 없다')
    expect(body).toContain('옛 URL로는 문서에 닿지 못하므로')
    expect(body).toContain('문서를 옮겨도 그대로 같은 문서를 가리킨다')
  })
}

describe('UrlUrnDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<UrlUrnDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 200')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('옮긴 뒤')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 168')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '옮긴 뒤' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><UrlUrnDiagram /><UrlUrnDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '옮긴 뒤' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<UrlUrnDiagram />)
    const text = visualsByTopicId[topicId].diagrams['url-urn']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(urlUrnScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
    expect(text.nodes).toEqual(labels)
    expect(text.groups).toEqual(groupLabels)
    expect(text.notes).toEqual(noteLabels)
    expect(text.question).toBe(question)
    expect(text.idleCaption).toBe(idleCaption)
    expect(text.legend).toBe(legend)
    expect(text.label).toBe(figureName)
    expect(text.svgLabel).toBe(svgName)
    expect(text.sources).toEqual([anchorConceptId])
    expect(screen.getByText(legend)).toBeInTheDocument()
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['전체', ...expectedScenarios.map((scenario) => scenario.label)])
    for (const expected of expectedScenarios) {
      const wording = text.scenarios.find(({ id }) => id === expected.id)!
      const scenario = urlUrnScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 URL과 URN 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
    const concept = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!
    render(<ConceptList concepts={[concept]} headingLevel={headingLevel} />)
    const figure = screen.getByRole('figure', { name: figureName })
    expect(figure.closest('article')).toHaveAttribute('id', concept.id)
    expect(figure.previousElementSibling?.textContent).toBe(concept.paragraphs.map(stripListMarker).join('').replace(/\*\*|`/gu, ''))
    expect(figure.closest('article')!.lastElementChild).toBe(figure)
    expect(screen.getAllByRole('figure')).toEqual([figure])
    expect(within(figure).queryByRole('heading')).toBeNull()
  })
})
