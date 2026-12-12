import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { EtagValidationDiagram, etagValidationScenarios } from './EtagValidationDiagram'

const topicId = 'http-cache'
const anchorConceptId = `${topicId}.etag`
// 왼쪽 브라우저 기둥, 오른쪽 서버 기둥. 서버 기둥 안의 두 장면 박스에 서버가 그때 가진 ETag와 그 장면의 응답을 둔다.
const labels: Record<string, string> = {
  'first-status': '200 OK',
  'first-etag': 'ETag: "v1"',
  saved: '캐시에 저장',
  'req-line': 'GET /css/site.css',
  inm: 'If-None-Match: "v1"',
  'now-v1': '지금 ETag "v1"',
  'nm-status': '304 Not Modified',
  'nm-etag': 'ETag: "v1"',
  'nm-use': '저장한 파일을 씀',
  'now-v2': '지금 ETag "v2"',
  'm-status': '200 OK',
  'm-etag': 'ETag: "v2"',
  'm-body': '새 본문',
  'm-replace': '새 파일로 바꿈',
}
const groupLabels: Record<string, string> = {
  browser: '브라우저',
  server: '서버 www.example.com',
  'same-box': '파일이 그대로일 때',
  'changed-box': '파일이 고쳐졌을 때',
}
const noteLabels: Record<string, string> = {
  'same-value': '받은 값을 그대로 실음',
  compare: '가진 태그와 견준다',
  'no-body': '본문 없음',
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
// 노드가 든 가장 안쪽 박스. 두 장면 박스는 서버 기둥 안에 있다.
const nodeGroup: Record<string, string> = {
  'first-status': 'server',
  'first-etag': 'server',
  saved: 'browser',
  'req-line': 'browser',
  inm: 'browser',
  'now-v1': 'same-box',
  'nm-status': 'same-box',
  'nm-etag': 'same-box',
  'nm-use': 'browser',
  'now-v2': 'changed-box',
  'm-status': 'changed-box',
  'm-etag': 'changed-box',
  'm-body': 'changed-box',
  'm-replace': 'browser',
}
const noteGroup: Record<string, string> = {
  'same-value': 'browser',
  compare: 'server',
  'no-body': 'same-box',
}
// 한 응답이나 한 요청을 이루는 노드들은 틈 없이 위아래로 붙어 있다.
const stacks: string[][] = [
  ['first-status', 'first-etag'],
  ['req-line', 'inm'],
  ['nm-status', 'nm-etag'],
  ['m-status', 'm-etag', 'm-body'],
]

const tallPaths: Record<string, string> = {
  'store': 'M158 48 H112',
  'ask': 'M72 64 V104',
  'request': 'M139 152 H154',
  'answer-unchanged': 'M158 244 H126',
  'answer-changed': 'M158 406 H122',
}
const widePaths: Record<string, string> = {
  'store': 'M276 48 H146',
  'ask': 'M106 64 V104',
  'request': 'M173 152 H236',
  'answer-unchanged': 'M276 244 H160',
  'answer-changed': 'M276 406 H156',
}
// 처음 응답이 브라우저의 「캐시에 저장」으로, 거기서 조건부 요청으로, 조건부 요청이 서버 기둥으로, 두 결과 응답이 브라우저의 두 결과로 간다.
const ends: Record<string, [string, string]> = {
  'store': ['first-status', 'saved'],
  'ask': ['saved', 'req-line'],
  'request': ['inm', 'server'],
  'answer-unchanged': ['nm-status', 'nm-use'],
  'answer-changed': ['m-status', 'm-replace'],
}

const question = '서버가 붙인 태그로 바뀌었는지 어떻게 확인할까?'
const figureName = '서버가 처음 응답에 실어 보낸 ETag 값을 브라우저가 저장했다가 조건부 요청의 If-None-Match에 그대로 실어 보내고, 서버가 그 값을 자기가 가진 지금 ETag 값과 견주어 같으면 304 Not Modified를, 다르면 200 OK와 새 본문, 새 ETag를 돌려주는 것을 보이는 도식'
const svgName = '왼쪽 브라우저 기둥에 캐시에 저장, GET /css/site.css와 If-None-Match: "v1", 곁말 받은 값을 그대로 실음, 저장한 파일을 씀, 새 파일로 바꿈을, 오른쪽 서버 www.example.com 기둥에 붙여 쌓은 200 OK와 ETag: "v1", 곁말 가진 태그와 견준다, 파일이 그대로일 때의 박스(지금 ETag "v1", 304 Not Modified와 ETag: "v1", 곁말 본문 없음), 파일이 고쳐졌을 때의 박스(지금 ETag "v2", 200 OK와 ETag: "v2", 새 본문)를 놓은 그림'
const idleCaption = '왼쪽은 브라우저, 오른쪽은 서버 www.example.com이다. 서버가 /css/site.css의 처음 응답에 ETag로 파일의 지금 판에 붙인 엔터티 태그 "v1"을 알리면, 브라우저는 그 값을 저장해 두었다가 조건부 요청의 If-None-Match에 그대로 싣는다. 버튼을 고르면 서버의 파일이 그대로일 때와 고쳐졌을 때 서버가 무엇을 돌려주는지 볼 수 있다.'
const legend = '화살표는 일이 이어지는 차례와 요청·응답이 가는 방향이다. 붙여 쌓은 노드는 한 메시지의 첫 줄과 헤더 줄, 본문이고, 「지금 ETag」는 서버가 그때 그 파일에 붙여 둔 엔터티 태그다.'
// 「받은 값을 그대로 실음」과 「가진 태그와 견준다」는 두 장면이 함께 거치는 조건부 요청의 곁말이라 늘 보인다. 「본문 없음」은 태그가 같은 장면에서만 보인다.
const fixedNotes = ['same-value', 'compare']
const shared = ['first-status', 'first-etag', 'saved', 'req-line', 'inm']
const expectedScenarios = [
  {
    id: 'same', label: '태그가 같음',
    nodes: [...shared, 'now-v1', 'nm-status', 'nm-etag', 'nm-use'],
    paths: ['store', 'ask', 'request', 'answer-unchanged'],
    notes: ['same-value', 'compare', 'no-body'],
    caption: '서버의 파일이 그대로라 지금 ETag 값도 "v1"이면, 보내온 If-None-Match의 "v1"과 같으므로 서버는 본문 없이 304 Not Modified로 답한다. 이 응답에도 ETag: "v1"이 실려 오고, 브라우저는 저장해 둔 파일을 쓴다.',
  },
  {
    id: 'changed', label: '태그가 다름',
    nodes: [...shared, 'now-v2', 'm-status', 'm-etag', 'm-body', 'm-replace'],
    paths: ['store', 'ask', 'request', 'answer-changed'],
    notes: ['same-value', 'compare'],
    caption: '그사이 파일이 고쳐져 서버가 새 엔터티 태그 "v2"를 붙였으면, 보내온 "v1"과 다르므로 서버는 200 OK인 응답에 새 파일을 본문으로 담고 ETag: "v2"를 실어 보낸다. 브라우저는 저장해 둔 옛 파일을 새 파일로 바꾸고, 다음 검증 때는 "v2"를 싣는다.',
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
const isBright = (id: string) => svg().querySelector(`[data-node="${id}"]`)!.getAttribute('opacity') === '1'
const shownPaths = () => Array.from(svg().querySelectorAll('[data-path]'), (path) => path.getAttribute('data-path')!)
const shownNotes = () => Array.from(svg().querySelectorAll('[data-note]'), (item) => item.getAttribute('data-note')!)
// 헤더 줄 노드의 쌍점 뒤 값, 「지금 ETag」 노드의 마지막 낱말 — 둘 다 따옴표까지 포함한 엔터티 태그다.
const tagOf = (id: string) => { const words = label(id).split(' '); return words[words.length - 1] }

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

// 끝점은 노드의 변을 먼저 보고, 노드에 닿지 않으면 박스(그룹)의 변을 본다.
const endAt = (point: { x: number, y: number }) => nodeIds.find((id) => onEdge(point.x, point.y, nodeBox(id)))
  ?? groupIds.find((id) => onEdge(point.x, point.y, groupBox(id)))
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 510] : [0, 0, 280, 510]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<EtagValidationDiagram />)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(svg()).toHaveAttribute('viewBox', viewBox.join(' '))
    expect(svg().parentElement).toHaveAttribute('class', wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0')
    const title = screen.getByText(question)
    expect(title.tagName).toBe('P')
    expect(title).toHaveClass('text-sm', 'text-title')
    expect(title.compareDocumentPosition(screen.getByRole('button', { name: '전체' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('처음에는 노드가 모두 선명하고 화살표 없이 늘 보이는 곁말과 선택 안내만 나온다', () => {
    const { container } = render(<EtagValidationDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual(fixedNotes)
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<EtagValidationDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(shownPaths()).toEqual(scenario.paths)
    for (const path of svg().querySelectorAll('[data-path]')) {
      expect(path).toHaveAttribute('d', paths[path.getAttribute('data-path')!])
      expect(path).toHaveAttribute('stroke-width', '2')
      expect(path).toHaveClass('stroke-title')
      expect(path).toHaveAttribute('marker-end', `url(#${svg().querySelector('marker')!.id})`)
      expect(path.closest('[opacity]')).toBeNull()
    }
    expect(shownNotes()).toEqual(scenario.notes)
    for (const id of scenario.notes) expect(svg().querySelector(`[data-note="${id}"]`)!.textContent).toBe(noteLabels[id])
    for (const id of groupIds) expect(svg().querySelector(`[data-group="${id}"]`)!.closest('[opacity]'), id).toBeNull()
    expect(container.querySelector('figcaption')!.textContent).toBe(scenario.caption)
    expect(container.querySelector('figcaption')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: scenario.label })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'false')
  })

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨·곁말·그룹 라벨이 자리에 들어간다`, async () => {
    render(<EtagValidationDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length + groupIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      expect(contains(groupBox(nodeGroup[id]), nodeBox(id)), id).toBe(true)
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    // 브라우저와 서버 기둥은 겹치지 않고, 두 장면 박스는 서버 기둥 안에서 겹치지 않으며 그대로일 때가 위, 고쳐졌을 때가 아래다.
    expect(overlaps(groupBox('browser'), groupBox('server'))).toBe(false)
    expect(groupBox('browser').x + groupBox('browser').width).toBeLessThan(groupBox('server').x)
    for (const id of ['same-box', 'changed-box']) {
      expect(contains(groupBox('server'), groupBox(id)), id).toBe(true)
      expect(overlaps(groupBox('browser'), groupBox(id)), id).toBe(false)
    }
    expect(groupBox('same-box').y + groupBox('same-box').height).toBeLessThan(groupBox('changed-box').y)
    // 한 메시지를 이루는 노드는 같은 x·폭으로 틈 없이 위아래로 붙어 있다.
    for (const stack of stacks) {
      for (let i = 1; i < stack.length; i += 1) {
        const above = nodeBox(stack[i - 1])
        const below = nodeBox(stack[i])
        expect(below.x, stack[i]).toBe(above.x)
        expect(below.width, stack[i]).toBe(above.width)
        expect(below.y, stack[i]).toBe(above.y + above.height)
      }
    }
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      return box
    })
    // 곁말은 시나리오마다 다르므로 시나리오를 차례로 골라 잰다. 늘 보이는 곁말은 한 번만 센다.
    const noteTexts: SvgBox[] = []
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      for (const id of scenario.notes) {
        const element = svg().querySelector(`[data-note="${id}"]`)!
        expect(element).toHaveAttribute('font-size', '9')
        expect(element).toHaveClass('fill-muted')
        const box = textBox(element, id)
        expect(contains(groupBox(noteGroup[id]), box), id).toBe(true)
        if (!noteTexts.some((item) => item.id === id)) noteTexts.push(box)
      }
    }
    expect(noteTexts.map(({ id }) => id).sort()).toEqual(Object.keys(noteLabels).sort())
    const texts = [...noteTexts, ...groupTexts]
    for (const box of texts) {
      expect(box.x, box.id).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width, box.id).toBeLessThanOrEqual(viewBox[2])
      expect(box.y, box.id).toBeGreaterThanOrEqual(0)
      expect(box.y + box.height, box.id).toBeLessThanOrEqual(viewBox[3])
      for (const id of nodeIds) {
        const other = nodeBox(id)
        expect(overlaps(box, other), `${box.id} ↔ ${id}`).toBe(false)
        // 같은 세로줄에 겹치는 노드와는 위아래로 4 이상 떨어진다.
        const sideBySide = box.x + box.width <= other.x || other.x + other.width <= box.x
        if (!sideBySide) expect(box.y >= other.y + other.height + 4 || box.y + box.height + 4 <= other.y, `${box.id} ↔ ${id}`).toBe(true)
      }
      for (const d of Object.values(paths)) {
        for (const segment of segments(d)) expect(touches(segment, box), `${box.id} ↔ 선`).toBe(false)
      }
    }
    for (let i = 0; i < texts.length; i += 1) {
      for (const other of texts.slice(i + 1)) expect(overlaps(texts[i], other), `${texts[i].id} ↔ ${other.id}`).toBe(false)
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표는 노드나 박스의 변에서 시작하고 끝나며, 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않는다', () => {
    render(<EtagValidationDiagram />)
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
    // 요청은 브라우저 기둥에서 오른쪽(서버 기둥)으로, 응답은 서버 기둥에서 왼쪽(브라우저 기둥)으로 간다.
    for (const id of ['request']) expect(lineEnds(paths[id]).end.x, id).toBeGreaterThan(lineEnds(paths[id]).start.x)
    for (const id of ['store', 'answer-unchanged', 'answer-changed']) expect(lineEnds(paths[id]).end.x, id).toBeLessThan(lineEnds(paths[id]).start.x)
  })

  // 요점: 조건부 요청의 If-None-Match 값은 처음 응답의 ETag 값과 따옴표까지 같다. 서버는 그 값을 자기가 가진 지금 ETag와 견주어,
  // 같으면(그대로일 때) 304에 같은 ETag를 실어 보내고, 다르면(고쳐졌을 때) 200과 새 ETag를 보낸다. 서버의 지금 ETag는 장면마다 다른 노드·다른 자리다.
  it('조건부 요청은 받은 ETag를 그대로 싣고, 서버의 지금 ETag가 같은 장면은 304, 다른 장면은 200과 새 ETag다', async () => {
    render(<EtagValidationDiagram />)
    for (const id of ['first-etag', 'inm', 'now-v1', 'nm-etag', 'now-v2', 'm-etag']) expect(tagOf(id), id).toMatch(/^"v\d"$/u)
    expect(tagOf('inm')).toBe(tagOf('first-etag'))
    expect(label('nm-etag')).toBe(label('first-etag'))
    expect(tagOf('m-etag')).not.toBe(tagOf('first-etag'))
    expect(label('first-etag').startsWith('ETag: ')).toBe(true)
    expect(label('inm').startsWith('If-None-Match: ')).toBe(true)
    // 서버의 지금 ETag 두 노드는 서버 기둥의 서로 다른 장면 박스 안, 다른 자리에 있다.
    expect(nodeGroup['now-v1']).not.toBe(nodeGroup['now-v2'])
    expect(nodeBox('now-v1').y).not.toBe(nodeBox('now-v2').y)
    for (const id of ['now-v1', 'now-v2']) expect(contains(groupBox('server'), nodeBox(id)), id).toBe(true)
    // 장면 박스 안에서 지금 ETag는 그 장면의 응답보다 위에 있다.
    expect(nodeBox('now-v1').y + nodeBox('now-v1').height).toBeLessThan(nodeBox('nm-status').y)
    expect(nodeBox('now-v2').y + nodeBox('now-v2').height).toBeLessThan(nodeBox('m-status').y)
    // 따옴표는 JSON 이스케이프를 거쳐 화면에 큰따옴표(U+0022) 글자 그대로 보인다.
    for (const id of ['first-etag', 'inm', 'now-v1', 'now-v2']) {
      expect(label(id).match(/"/gu), id).toHaveLength(2)
      expect(label(id).endsWith(String.fromCharCode(34)), id).toBe(true)
    }

    await select('태그가 같음')
    const sameTags = ['now-v1', 'now-v2'].filter(isBright)
    expect(sameTags).toEqual(['now-v1'])
    expect(tagOf('now-v1')).toBe('"v1"')
    expect(tagOf('now-v1')).toBe(tagOf('inm'))
    expect(isBright('nm-status') && isBright('nm-etag')).toBe(true)
    for (const id of nodeIds.filter((item) => nodeGroup[item] === 'changed-box')) expect(isBright(id), id).toBe(false)

    await select('태그가 다름')
    const changedTags = ['now-v1', 'now-v2'].filter(isBright)
    expect(changedTags).toEqual(['now-v2'])
    expect(tagOf('now-v2')).toBe('"v2"')
    expect(tagOf('now-v2')).not.toBe(tagOf('inm'))
    expect(tagOf('m-etag')).toBe(tagOf('now-v2'))
    for (const id of nodeIds.filter((item) => nodeGroup[item] === 'same-box')) expect(isBright(id), id).toBe(false)
    expect(shownNotes()).not.toContain('no-body')

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const id of ['first-etag', 'inm', 'm-etag']) expect(body, id).toContain(`\`${label(id)}\``)
    for (const phrase of [
      '저장해 둔 엔터티 태그를 따옴표까지 고치지 않고 그대로 `If-None-Match`의 값으로 실어 조건부 요청을 보낸다',
      '첫 줄이 `HTTP/1.1 304 Not Modified`인 응답을 본문 없이 돌려준다. 이 응답에도 `ETag: "v1"`이 실려 오고, 브라우저는 저장해 둔 파일을 쓴다',
      '서버는 첫 줄이 `HTTP/1.1 200 OK`인 응답에 새 파일을 본문으로 담고 헤더 줄 `ETag: "v2"`를 실어 보낸다',
      '다음 검증 때는 `If-None-Match: "v2"`를 싣는다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('EtagValidationDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<EtagValidationDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 510')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('태그가 다름')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 510')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '태그가 다름' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('태그가 같음')
      change(false)
      expect(screen.getByRole('button', { name: '태그가 같음' })).toHaveAttribute('aria-pressed', 'true')
      expect(nodeIds.filter(isBright)).toEqual(expectedScenarios[0].nodes)
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><EtagValidationDiagram /><EtagValidationDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '태그가 다름' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<EtagValidationDiagram />)
    const text = visualsByTopicId[topicId].diagrams['etag-validation']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(etagValidationScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = etagValidationScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 ETag와 If-None-Match 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
