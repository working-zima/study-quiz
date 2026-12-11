import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { HttpVersionsDiagram, httpVersionsScenarios } from './HttpVersionsDiagram'

const topicId = 'http-basics'
const anchorConceptId = `${topicId}.http-versions`
const labels: Record<string, string> = {
  'v10-conn-1': '연결 1',
  'v10-doc': '문서',
  'v10-conn-2': '연결 2',
  'v10-img-a': '그림 a',
  'v10-conn-3': '연결 3',
  'v10-img-b': '그림 b',
  'v11-conn': '연결',
  'v11-doc': '문서',
  'v11-img-a': '그림 a',
  'v11-img-b': '그림 b',
  'v2-conn': '연결',
  'v2-doc': '문서',
  'v2-img-a': '그림 a',
  'v2-img-b': '그림 b',
  'meaning': '메서드·상태 코드·헤더의 뜻',
}
const groupLabels: Record<string, string> = { v10: 'HTTP/1.0', v11: 'HTTP/1.1', v2: 'HTTP/2' }
const noteLabels: Record<string, string> = {
  'v10-note': '요청마다 연결',
  'v11-note': '한 연결에서 차례대로',
  'v2-note': '한 연결에서 섞어서 동시에',
  'same-note': 'HTTP/1.1·HTTP/2·HTTP/3이 함께 따른다',
}
const noteScenarios: Record<string, string[]> = { 'v10-note': ['v10'], 'v11-note': ['v11'], 'v2-note': ['v2'], 'same-note': ['v11', 'v2'] }
// 판마다의 곁말은 그 판의 묶음 안에, 「함께 따른다」는 어느 묶음에도 들지 않고 맨 아래 뜻 노드 밑에 놓인다.
const noteGroups: Record<string, string[]> = { 'v10-note': ['v10'], 'v11-note': ['v11'], 'v2-note': ['v2'], 'same-note': [] }
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const members: Record<string, string[]> = {
  v10: nodeIds.filter((id) => id.startsWith('v10-')),
  v11: nodeIds.filter((id) => id.startsWith('v11-')),
  v2: nodeIds.filter((id) => id.startsWith('v2-')),
}

const tallPaths: Record<string, string> = {
  'v10-open-1': 'M76 44 H108',
  'v10-open-2': 'M76 84 H108',
  'v10-open-3': 'M76 124 H108',
  'v11-open': 'M76 196 H108',
  'v11-doc-a': 'M140 212 V228',
  'v11-a-b': 'M140 260 V276',
  'v2-open': 'M76 364 H108',
  'v2-doc-a': 'M140 380 V396',
  'v2-doc-b': 'M172 372 H220 V396',
}
const widePaths: Record<string, string> = {
  'v10-open-1': 'M66 44 H82',
  'v10-open-2': 'M66 84 H82',
  'v10-open-3': 'M66 124 H82',
  'v11-open': 'M212 44 H228',
  'v11-doc-a': 'M254 60 V76',
  'v11-a-b': 'M254 108 V124',
  'v2-open': 'M358 44 H374',
  'v2-doc-a': 'M384 60 V68 H332 V76',
  'v2-doc-b': 'M408 60 V76',
}
// 화살표마다 출발 노드와 도착 노드 — 연결에서 시작해 그 연결로 받는 차례대로 잇는다.
const ends: Record<string, [string, string]> = {
  'v10-open-1': ['v10-conn-1', 'v10-doc'],
  'v10-open-2': ['v10-conn-2', 'v10-img-a'],
  'v10-open-3': ['v10-conn-3', 'v10-img-b'],
  'v11-open': ['v11-conn', 'v11-doc'],
  'v11-doc-a': ['v11-doc', 'v11-img-a'],
  'v11-a-b': ['v11-img-a', 'v11-img-b'],
  'v2-open': ['v2-conn', 'v2-doc'],
  'v2-doc-a': ['v2-doc', 'v2-img-a'],
  'v2-doc-b': ['v2-doc', 'v2-img-b'],
}

const question = '버전이 바뀌면 무엇이 달라졌을까?'
const figureName = '브라우저가 서버 www.example.com에서 문서 하나와 그림 둘을 받을 때 HTTP/1.0, HTTP/1.1, HTTP/2가 연결을 몇 개 맺고 어떤 차례로 받는지 견주고, 지금 쓰이는 판들이 같은 뜻을 따른다는 것을 보이는 도식'
const svgName = 'HTTP/1.0 박스에는 연결 1·2·3에서 문서, 그림 a, 그림 b로 가는 줄 셋을, HTTP/1.1 박스에는 연결 하나에서 문서, 그림 a, 그림 b로 차례대로 이어지는 줄을, HTTP/2 박스에는 연결 하나에서 문서 뒤에 그림 a와 그림 b가 나란히 이어지는 줄을 두고, 맨 아래에 메서드·상태 코드·헤더의 뜻 노드를 놓은 그림'
const idleCaption = '브라우저가 서버 www.example.com에서 문서 /docs/guide와 그림 a, 그림 b를 받는 차례를 HTTP/1.0, HTTP/1.1, HTTP/2로 나눠 놓았다. 버튼을 고르면 판마다 연결을 몇 개 맺고 어떤 차례로 받는지 볼 수 있다.'
const legend = '연결 노드에서 나온 화살표는 그 연결로 받는 차례다. HTTP/2 박스에서 같은 높이에 나란한 그림 a와 그림 b는 함께 받는 것이다. 맨 아래 노드는 지금 쓰이는 HTTP/1.1, HTTP/2, HTTP/3이 함께 따르는 뜻이다.'
const expectedScenarios = [
  {
    id: 'v10', label: 'HTTP/1.0',
    nodes: members.v10,
    paths: ['v10-open-1', 'v10-open-2', 'v10-open-3'],
    caption: 'HTTP/1.0의 기본 동작에서는 요청마다 연결을 맺고 응답을 받으면 닫는다. 문서와 그림 a, 그림 b를 받으려고 연결 1, 연결 2, 연결 3을 차례로 맺는다.',
  },
  {
    id: 'v11', label: 'HTTP/1.1',
    nodes: [...members.v11, 'meaning'],
    paths: ['v11-open', 'v11-doc-a', 'v11-a-b'],
    caption: 'HTTP/1.1에서는 연결 하나를 맺고 그 연결로 문서, 그림 a, 그림 b를 차례로 요청해 받는다. 한 연결에서 응답은 요청한 차례대로 온다. 메서드·상태 코드·헤더의 뜻은 HTTP/2·HTTP/3과 같다.',
  },
  {
    id: 'v2', label: 'HTTP/2',
    nodes: [...members.v2, 'meaning'],
    paths: ['v2-open', 'v2-doc-a', 'v2-doc-b'],
    caption: 'HTTP/2에서는 연결 하나에서 그림 a와 그림 b의 요청을 앞의 응답을 기다리지 않고 함께 보내고, 두 응답이 잘게 나뉘어 섞여 오므로 두 그림을 동시에 받는다. 메시지를 나르는 꼴은 바뀌었지만 뜻은 HTTP/1.1과 같다.',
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

// 두 선분이 같은 직선 위에 있고 길이가 있는 구간을 함께 쓰는가.
function collinearOverlap(a: Segment, b: Segment) {
  const shared = (a1: number, a2: number, b1: number, b2: number) => Math.min(Math.max(a1, a2), Math.max(b1, b2)) - Math.max(Math.min(a1, a2), Math.min(b1, b2)) > 0
  if (a.x1 === a.x2 && b.x1 === b.x2 && a.x1 === b.x1) return shared(a.y1, a.y2, b.y1, b.y2)
  if (a.y1 === a.y2 && b.y1 === b.y2 && a.y1 === b.y1) return shared(a.x1, a.x2, b.x1, b.x2)
  return false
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

const endAt = (point: { x: number, y: number }) => nodeIds.find((id) => onEdge(point.x, point.y, nodeBox(id)))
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 256] : [0, 0, 280, 508]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<HttpVersionsDiagram />)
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
    const { container } = render(<HttpVersionsDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<HttpVersionsDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(shownNotes()).toEqual(Object.keys(noteScenarios).filter((id) => noteScenarios[id].includes(scenario.id)))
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
    render(<HttpVersionsDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length + groupIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      for (const group of groupIds) {
        const inside = members[group].includes(id)
        expect(contains(groupBox(group), nodeBox(id)), `${id} ⊂ ${group}`).toBe(inside)
        if (!inside) expect(overlaps(groupBox(group), nodeBox(id)), `${id}는 ${group} 박스 밖`).toBe(false)
      }
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    for (const a of groupIds) for (const b of groupIds.filter((other) => other !== a)) expect(overlaps(groupBox(a), groupBox(b)), `${a} ↔ ${b}`).toBe(false)
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      for (const node of nodeIds) expect(overlaps(box, nodeBox(node)), `${id} 라벨 ↔ ${node}`).toBe(false)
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
      // 곁말은 정해 둔 묶음 안(「함께 따른다」는 묶음 밖)에 놓이고, 가까운 노드와 위아래로 4 이상 떨어진다.
      for (const box of noteTexts) {
        expect(groupIds.filter((id) => contains(groupBox(id), box)), box.id).toEqual(noteGroups[box.id])
        if (noteGroups[box.id].length === 0) for (const id of groupIds) expect(overlaps(groupBox(id), box), `${box.id} ↔ ${id}`).toBe(false)
        for (const id of nodeIds) {
          const node = nodeBox(id)
          const sideBySide = box.x + box.width <= node.x || node.x + node.width <= box.x
          if (!sideBySide) expect(box.y >= node.y + node.height + 4 || box.y + box.height + 4 <= node.y, `${box.id} ↔ ${id}`).toBe(true)
        }
      }
      for (let i = 0; i < texts.length; i += 1) {
        for (const other of texts.slice(i + 1)) expect(overlaps(texts[i], other), `${texts[i].id} ↔ ${other.id}`).toBe(false)
      }
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표는 앞 노드의 변에서 다음 노드의 변까지 가고, 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않으며 서로 겹치지 않는다', () => {
    render(<HttpVersionsDiagram />)
    expect(new Set(Object.keys(paths))).toEqual(new Set(Object.keys(ends)))
    for (const [id, d] of Object.entries(paths)) {
      for (const segment of segments(d)) {
        for (const node of nodeIds) expect(crossesInside(segment, nodeBox(node)), `${id} ↔ ${node}`).toBe(false)
        for (const group of groupIds) expect(touches(segment, groupLabelBox(group)), `${id} ↔ ${group} 라벨`).toBe(false)
      }
      const { start, end } = lineEnds(d)
      expect(endAt(start), `${id} 시작`).toBe(ends[id][0])
      expect(endAt(end), `${id} 끝`).toBe(ends[id][1])
    }
    const ids = Object.keys(paths)
    for (const a of ids) for (const b of ids.filter((other) => other !== a)) {
      for (const sa of segments(paths[a])) for (const sb of segments(paths[b])) expect(collinearOverlap(sa, sb), `${a} ↔ ${b}`).toBe(false)
    }
  })

  // 요점: HTTP/1.0은 선명한 연결 노드가 셋, HTTP/1.1과 HTTP/2는 하나다. HTTP/1.1은 두 그림이 한 연결에서 위아래로 하나씩 이어지고(차례대로),
  // HTTP/2는 두 그림이 같은 높이에 나란하며 둘 다 문서에서 바로 이어진다(함께). 「뜻」 노드는 지금 쓰이는 두 판(HTTP/1.1·HTTP/2)에서 모두 선명하다.
  it('연결은 HTTP/1.0만 셋이고, HTTP/1.1은 차례대로·HTTP/2는 나란히 받으며, 뜻 노드는 HTTP/1.1과 HTTP/2에서 함께 선명하다', async () => {
    render(<HttpVersionsDiagram />)
    const connections: Record<string, number> = {}
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      connections[scenario.id] = nodeIds.filter(isBright).filter((id) => label(id).startsWith('연결')).length
      expect(nodeIds.filter(isBright).filter((id) => ['문서', '그림 a', '그림 b'].includes(label(id))).map(label).sort()).toEqual(['그림 a', '그림 b', '문서'])
      expect(isBright('meaning'), scenario.id).toBe(scenario.id !== 'v10')
    }
    expect(connections).toEqual({ v10: 3, v11: 1, v2: 1 })

    const chainFrom = (start: string) => {
      const chain = [start]
      for (;;) {
        const next = shownPaths().map((id) => ends[id]).find(([from]) => from === chain[chain.length - 1])
        if (!next) return chain
        chain.push(next[1])
      }
    }

    await select('HTTP/1.1')
    expect(chainFrom('v11-conn')).toEqual(['v11-conn', 'v11-doc', 'v11-img-a', 'v11-img-b'])
    expect(nodeBox('v11-img-a').y + nodeBox('v11-img-a').height).toBeLessThan(nodeBox('v11-img-b').y)
    expect(note('same-note')!.textContent).toContain('HTTP/2')

    await select('HTTP/2')
    expect(nodeBox('v2-img-a').y).toBe(nodeBox('v2-img-b').y)
    expect(shownPaths().map((id) => ends[id]).filter(([from]) => from === 'v2-doc').map(([, to]) => to).sort()).toEqual(['v2-img-a', 'v2-img-b'])
    expect(note('same-note')!.textContent).toContain('HTTP/1.1')

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '셋째, 그림 b를 받으려고 연결 3을 맺는다',
      '한 연결에서 응답은 요청한 차례대로 온다',
      '둘째, 같은 연결로 그림 a와 그림 b의 요청을 앞의 응답을 기다리지 않고 함께 보낸다',
      '지금 쓰이는 HTTP/1.1, HTTP/2, HTTP/3은 메서드·상태 코드·헤더가 무엇을 뜻하는지를 정한 같은 표준 하나를 함께 따른다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('HttpVersionsDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<HttpVersionsDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 508')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('HTTP/2')
      const tallShown = shownPaths()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 256')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: 'HTTP/2' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('HTTP/1.0')
      change(false)
      expect(screen.getByRole('button', { name: 'HTTP/1.0' })).toHaveAttribute('aria-pressed', 'true')
      expect(shownNotes()).toEqual(['v10-note'])
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><HttpVersionsDiagram /><HttpVersionsDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: 'HTTP/1.1' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<HttpVersionsDiagram />)
    const text = visualsByTopicId[topicId].diagrams['http-versions']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(httpVersionsScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = httpVersionsScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 HTTP의 버전 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
