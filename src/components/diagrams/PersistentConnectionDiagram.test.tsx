import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { PersistentConnectionDiagram, persistentConnectionScenarios } from './PersistentConnectionDiagram'

const topicId = 'http-basics'
const anchorConceptId = `${topicId}.persistent-connection`
const labels: Record<string, string> = {
  'pr-connect-1': '연결 맺기',
  'pr-doc': '/docs/guide',
  'pr-close-1': '연결 닫기',
  'pr-connect-2': '연결 맺기',
  'pr-img-a': '/images/a.png',
  'pr-close-2': '연결 닫기',
  'pr-connect-3': '연결 맺기',
  'pr-img-b': '/images/b.png',
  'pr-close-3': '연결 닫기',
  'pc-connect': '연결 맺기',
  'pc-doc': '/docs/guide',
  'pc-img-a': '/images/a.png',
  'pc-img-b': '/images/b.png',
  'pc-close': '연결 닫기',
}
const groupLabels: Record<string, string> = { 'per-request': '요청마다 연결', 'persistent': '지속 연결' }
const noteLabels: Record<string, string> = { 'pr-count': '3-way handshake 세 번', 'pc-count': '3-way handshake 한 번' }
const noteScenario: Record<string, string> = { 'pr-count': 'per-request', 'pc-count': 'persistent' }
// 곁말은 그 시나리오의 묶음 머리줄 오른쪽에 놓인다.
const noteGroup: Record<string, string> = { 'pr-count': 'per-request', 'pc-count': 'persistent' }
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const members: Record<string, string[]> = {
  'per-request': nodeIds.filter((id) => id.startsWith('pr-')),
  'persistent': nodeIds.filter((id) => id.startsWith('pc-')),
}

const tallPaths: Record<string, string> = {
  'pr-open-1': 'M76 44 H90',
  'pr-done-1': 'M190 44 H204',
  'pr-open-2': 'M76 92 H90',
  'pr-done-2': 'M190 92 H204',
  'pr-open-3': 'M76 140 H90',
  'pr-done-3': 'M190 140 H204',
  'pc-open': 'M76 216 H90',
  'pc-doc-a': 'M140 232 V248',
  'pc-a-b': 'M140 280 V296',
  'pc-done': 'M190 312 H204',
}
const widePaths: Record<string, string> = {
  'pr-open-1': 'M120 44 H160',
  'pr-done-1': 'M280 44 H320',
  'pr-open-2': 'M120 92 H160',
  'pr-done-2': 'M280 92 H320',
  'pr-open-3': 'M120 140 H160',
  'pr-done-3': 'M280 140 H320',
  'pc-open': 'M120 216 H160',
  'pc-doc-a': 'M220 232 V248',
  'pc-a-b': 'M220 280 V296',
  'pc-done': 'M280 312 H320',
}
// 화살표마다 출발 노드와 도착 노드 — 일이 일어나는 차례대로 잇는다.
const ends: Record<string, [string, string]> = {
  'pr-open-1': ['pr-connect-1', 'pr-doc'],
  'pr-done-1': ['pr-doc', 'pr-close-1'],
  'pr-open-2': ['pr-connect-2', 'pr-img-a'],
  'pr-done-2': ['pr-img-a', 'pr-close-2'],
  'pr-open-3': ['pr-connect-3', 'pr-img-b'],
  'pr-done-3': ['pr-img-b', 'pr-close-3'],
  'pc-open': ['pc-connect', 'pc-doc'],
  'pc-doc-a': ['pc-doc', 'pc-img-a'],
  'pc-a-b': ['pc-img-a', 'pc-img-b'],
  'pc-done': ['pc-img-b', 'pc-close'],
}

const question = '연결 하나로 여러 번 주고받으면 무엇이 줄어들까?'
const figureName = '브라우저가 서버 www.example.com에서 문서 하나와 그림 둘을 받을 때, 요청마다 연결을 맺는 방식과 지속 연결이 연결을 몇 번 맺는지 견주는 도식'
const svgName = '위 박스 요청마다 연결에는 연결 맺기, 자원 경로, 연결 닫기를 한 줄로 이은 줄 셋을, 아래 박스 지속 연결에는 연결 맺기 하나 뒤에 /docs/guide, /images/a.png, /images/b.png를 위에서 아래로 잇고 끝에 연결 닫기를 둔 그림'
const idleCaption = '브라우저가 서버 www.example.com에서 문서 /docs/guide와 그림 /images/a.png, /images/b.png를 받는 차례를, 위 박스는 요청마다 연결을 맺을 때, 아래 박스는 지속 연결일 때로 나눠 놓았다. 버튼을 고르면 두 방식에서 연결을 몇 번 맺는지 볼 수 있다.'
const legend = '경로 노드 하나는 그 자원을 요청하고 응답을 받는 한 쌍이다. 위 박스의 한 줄이 연결 하나이고, 화살표는 일이 일어나는 차례다.'
const expectedScenarios = [
  {
    id: 'per-request', label: '요청마다 연결',
    nodes: members['per-request'],
    paths: ['pr-open-1', 'pr-done-1', 'pr-open-2', 'pr-done-2', 'pr-open-3', 'pr-done-3'],
    caption: '요청마다 연결을 새로 맺으면, 문서와 그림 둘을 받는 동안 연결 맺기와 연결 닫기가 세 번씩 되풀이되고 3-way handshake도 세 번이다. HTTP/1.0의 기본 동작이다.',
  },
  {
    id: 'persistent', label: '지속 연결',
    nodes: members.persistent,
    paths: ['pc-open', 'pc-doc-a', 'pc-a-b', 'pc-done'],
    caption: '지속 연결이면 연결을 한 번 맺어 3-way handshake도 한 번이고, 그 연결로 /docs/guide, /images/a.png, /images/b.png를 차례로 받는다. 다 받은 뒤 요청 없이 시간이 지나면 연결이 닫힌다. HTTP/1.1의 기본 동작이다.',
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 344] : [0, 0, 280, 344]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<PersistentConnectionDiagram />)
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
    const { container } = render(<PersistentConnectionDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<PersistentConnectionDiagram />)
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
    render(<PersistentConnectionDiagram />)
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
    expect(overlaps(groupBox('per-request'), groupBox('persistent'))).toBe(false)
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
      // 곁말은 자기 묶음의 머리줄에 놓이고, 가까운 노드와 위아래로 4 이상 떨어진다.
      for (const box of noteTexts) {
        expect(groupIds.filter((id) => contains(groupBox(id), box)), box.id).toEqual([noteGroup[box.id]])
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
    render(<PersistentConnectionDiagram />)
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

  // 요점: 요청마다 연결을 맺으면 선명한 「연결 맺기」 노드가 셋이고, 지속 연결이면 하나다. 두 시나리오 모두 선명한 자원 경로 노드는 셋이다(받는 것은 같다).
  // 지속 연결에서는 자원 셋이 화살표 하나의 사슬로 이어지고(같은 연결로 차례대로), 요청마다 연결에서는 줄마다 따로다.
  it('요청마다 연결이면 연결 맺기가 세 번이고 지속 연결이면 한 번이며, 받는 자원은 두 방식 모두 셋이다', async () => {
    render(<PersistentConnectionDiagram />)
    const connectCounts: Record<string, number> = {}
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      const bright = nodeIds.filter(isBright)
      connectCounts[scenario.id] = bright.filter((id) => label(id) === '연결 맺기').length
      expect(bright.filter((id) => label(id) === '연결 닫기')).toHaveLength(connectCounts[scenario.id])
      expect(bright.filter((id) => label(id).startsWith('/')).map(label)).toEqual(['/docs/guide', '/images/a.png', '/images/b.png'])
      expect(shownNotes()).toHaveLength(1)
    }
    expect(connectCounts).toEqual({ 'per-request': 3, 'persistent': 1 })

    await select('지속 연결')
    // 연결 맺기에서 화살표를 따라가면 자원 셋을 차례로 지나 연결 닫기에 닿는다.
    const chain = ['pc-connect']
    for (;;) {
      const next = shownPaths().map((id) => ends[id]).find(([from]) => from === chain[chain.length - 1])
      if (!next) break
      chain.push(next[1])
    }
    expect(chain).toEqual(['pc-connect', 'pc-doc', 'pc-img-a', 'pc-img-b', 'pc-close'])
    expect(note('pc-count')!.textContent).toContain('한 번')

    await select('요청마다 연결')
    // 줄마다 연결 맺기 → 자원 → 연결 닫기이고, 한 줄의 자원에서 다른 줄로 가는 화살표는 없다.
    for (const row of [1, 2, 3]) {
      const rowNodes = shownPaths().filter((id) => id.endsWith(`-${row}`)).flatMap((id) => ends[id])
      expect(new Set(rowNodes).size, `줄 ${row}`).toBe(3)
      expect(new Set(rowNodes.map((id) => nodeBox(id).y)).size, `줄 ${row}`).toBe(1)
    }
    expect(note('pr-count')!.textContent).toContain('세 번')

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '연결 맺기와 연결 닫기가 세 번씩 되풀이되고, 3-way handshake도 세 번이다',
      '연결은 하나이고 3-way handshake도 한 번이다',
      '다 받은 뒤 요청 없이 시간이 지나면 연결이 닫힌다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('PersistentConnectionDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<PersistentConnectionDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 344')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('지속 연결')
      const tallShown = shownPaths()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 344')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '지속 연결' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('요청마다 연결')
      change(false)
      expect(screen.getByRole('button', { name: '요청마다 연결' })).toHaveAttribute('aria-pressed', 'true')
      expect(shownNotes()).toEqual(['pr-count'])
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><PersistentConnectionDiagram /><PersistentConnectionDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '지속 연결' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<PersistentConnectionDiagram />)
    const text = visualsByTopicId[topicId].diagrams['persistent-connection']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(persistentConnectionScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = persistentConnectionScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 지속 연결 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
