import { act, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { WebServerStaticDiagram } from './WebServerStaticDiagram'

const topicId = 'uri-web-server'
const anchorConceptId = `${topicId}.web-server`
const labels: Record<string, string> = {
  request: '/images/logo.png 요청',
  find: '파일을 찾는다',
  file: 'logo.png',
  response: '그림 파일 그대로',
}
const groupLabels: Record<string, string> = {
  browser: '브라우저',
  server: '웹 서버',
  files: '저장해 둔 파일',
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
// 브라우저 기둥에는 보낸 요청과 받은 응답이, 웹 서버 기둥에는 파일을 찾는 일과 저장해 둔 파일이 있다. 저장해 둔 파일 묶음은 웹 서버 기둥 안에 있다.
const members: Record<string, string[]> = {
  browser: ['request', 'response'],
  server: ['find', 'file'],
  files: ['file'],
}
// 화살표마다 출발 노드와 도착 노드 — 요청을 받은 웹 서버가 저장해 둔 파일 가운데서 찾고, 찾은 파일이 그대로 응답이 되어 브라우저로 간다.
const pathEnds: Record<string, [string, string]> = {
  'request-find': ['request', 'find'],
  'find-file': ['find', 'file'],
  'file-response': ['file', 'response'],
}
const tallPaths: Record<string, string> = {
  'request-find': 'M152 48 H220 V80',
  'find-file': 'M220 112 V136',
  'file-response': 'M184 152 H152',
}
const widePaths: Record<string, string> = {
  'request-find': 'M168 60 H240',
  'find-file': 'M336 60 H350',
  'file-response': 'M386 76 V120 H168',
}

const question = '웹 서버는 요청을 받으면 무엇을 할까?'
const figureName = '브라우저가 그림 /images/logo.png를 요청할 때 웹 서버가 저장해 둔 파일을 찾아 내용을 바꾸지 않고 그대로 돌려주는 차례를 보이는 도식'
const svgName = '브라우저 묶음 안에 /images/logo.png 요청과 그림 파일 그대로를, 웹 서버 묶음 안에 파일을 찾는다와 「저장해 둔 파일」 묶음 속 logo.png를 놓고 화살표로 차례를 이은 그림'
const idleCaption = '브라우저가 서버 www.example.com에 /images/logo.png를 요청하면, 웹 서버는 저장해 둔 파일들 가운데서 그 경로에 맞는 그림 파일 logo.png를 찾아 내용을 바꾸지 않고 그대로 응답으로 돌려준다. 다른 사람이 다른 때 같은 경로를 요청해도 같은 파일이 간다.'
const legend = '「브라우저」와 「웹 서버」 묶음은 그 안의 일이 일어나는 곳이고, 「저장해 둔 파일」 묶음은 웹 서버에 미리 저장해 둔 파일이다. 화살표는 일이 일어나는 차례를 잇는다.'

const svg = () => screen.getByRole('img', { name: svgName })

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
const groupLabel = (id: string) => svg().querySelector(`[data-group-label="${id}"]`)!.textContent!
const shownPaths = () => Array.from(svg().querySelectorAll('[data-path]'), (path) => path.getAttribute('data-path')!)

function overlaps(a: SvgBox, b: SvgBox) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}

function contains(outer: SvgBox, inner: SvgBox) {
  return inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height
}

// 글자 크기 9인 그룹 라벨이 차지하는 상자. 반각 글자가 화면에서 더 넓게 그려지는 것을 생각해 폭을 1.15배로 잡는다.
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

function onEdge(point: { x: number, y: number }, box: SvgBox) {
  const withinX = point.x >= box.x && point.x <= box.x + box.width
  const withinY = point.y >= box.y && point.y <= box.y + box.height
  return ((point.x === box.x || point.x === box.x + box.width) && withinY) || ((point.y === box.y || point.y === box.y + box.height) && withinX)
}

function lineEnds(d: string) {
  const list = segments(d)
  return { start: { x: list[0].x1, y: list[0].y1 }, end: { x: list[list.length - 1].x2, y: list[list.length - 1].y2 } }
}

const endpointNode = (point: { x: number, y: number }) => nodeIds.find((id) => onEdge(point, nodeBox(id)))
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 152] : [0, 0, 280, 212]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 SVG보다 앞에 보이고, 시나리오 버튼 없이 정지 그림의 캡션이 나온다', () => {
    const { container } = render(<WebServerStaticDiagram />)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(svg()).toHaveAttribute('viewBox', viewBox.join(' '))
    expect(svg().parentElement).toHaveAttribute('class', wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0')
    const title = screen.getByText(question)
    expect(title.tagName).toBe('P')
    expect(title).toHaveClass('text-sm', 'text-title')
    expect(title.compareDocumentPosition(svg()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('heading')).toBeNull()
    expect(screen.queryAllByRole('button')).toEqual([])
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
    expect(screen.getByText(legend)).toBeInTheDocument()
  })

  it('노드가 모두 선명하고 화살표 셋이 늘 보인다', () => {
    render(<WebServerStaticDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).not.toHaveAttribute('opacity', '0.25')
    for (const id of groupIds) expect(groupLabel(id)).toBe(groupLabels[id])
    expect(shownPaths()).toEqual(Object.keys(paths))
    for (const path of svg().querySelectorAll('[data-path]')) {
      expect(path).toHaveAttribute('d', paths[path.getAttribute('data-path')!])
      expect(path).toHaveAttribute('stroke-width', '2')
      expect(path).toHaveClass('stroke-title')
      expect(path).toHaveAttribute('marker-end', `url(#${svg().querySelector('marker')!.id})`)
    }
    expect(svg().querySelectorAll('[data-note]')).toHaveLength(0)
  })

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨·그룹 라벨이 자리에 들어간다`, () => {
    render(<WebServerStaticDiagram />)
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
      for (const other of nodeIds.filter((otherId) => otherId !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    // 두 기둥은 겹치지 않고, 저장해 둔 파일 묶음은 웹 서버 기둥 안에 있다.
    expect(overlaps(groupBox('browser'), groupBox('server'))).toBe(false)
    expect(contains(groupBox('server'), groupBox('files'))).toBe(true)
    const labelBoxes = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      for (const node of nodeIds) expect(overlaps(box, nodeBox(node)), `${id} 라벨 ↔ ${node}`).toBe(false)
      return box
    })
    for (let i = 0; i < labelBoxes.length; i += 1) {
      for (const other of labelBoxes.slice(i + 1)) expect(overlaps(labelBoxes[i], other), `${labelBoxes[i].id} ↔ ${other.id}`).toBe(false)
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표 양 끝은 노드의 변에 닿고 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않는다', () => {
    render(<WebServerStaticDiagram />)
    expect(new Set(Object.keys(paths))).toEqual(new Set(Object.keys(pathEnds)))
    for (const [id, d] of Object.entries(paths)) {
      const { start, end } = lineEnds(d)
      expect(endpointNode(start), `${id} 시작`).toBe(pathEnds[id][0])
      expect(endpointNode(end), `${id} 끝`).toBe(pathEnds[id][1])
      for (const segment of segments(d)) {
        for (const node of nodeIds) expect(crossesInside(segment, nodeBox(node)), `${id} ↔ ${node}`).toBe(false)
        for (const group of groupIds) expect(touches(segment, groupLabelBox(group)), `${id} ↔ ${group} 라벨`).toBe(false)
      }
    }
  })

  // 요점: 웹 서버는 요청을 받으면 저장해 둔 파일 가운데서 찾고, 찾은 파일이 그대로 응답이 된다.
  // 「파일을 찾는다」에서 「저장해 둔 파일」 묶음 안의 logo.png로 가는 화살표가 있고, 응답으로 가는 화살표는 그 파일에서 나와
  // 웹 서버 기둥에서 브라우저 기둥 쪽으로 간다. 응답 노드의 라벨은 내용을 바꾸지 않았다는 「그대로」를 담는다.
  it('찾은 파일이 내용을 바꾸지 않고 그대로 웹 서버 기둥에서 브라우저 기둥으로 간다', () => {
    render(<WebServerStaticDiagram />)
    const ends = (d: string) => [endpointNode(lineEnds(d).start), endpointNode(lineEnds(d).end)]
    const arrows = Object.values(paths).map(ends)
    expect(arrows).toContainEqual(['find', 'file'])
    expect(contains(groupBox('files'), nodeBox('file'))).toBe(true)
    const toResponse = Object.values(paths).find((d) => endpointNode(lineEnds(d).end) === 'response')!
    const line = lineEnds(toResponse)
    expect(endpointNode(line.start)).toBe('file')
    expect(contains(groupBox('server'), { id: 'start', x: line.start.x, y: line.start.y, width: 0, height: 0 })).toBe(true)
    expect(contains(groupBox('browser'), { id: 'end', x: line.end.x, y: line.end.y, width: 0, height: 0 })).toBe(true)
    expect(line.end.x).toBeLessThan(line.start.x)
    expect(label('response')).toContain('그대로')
    expect(label('request')).toBe(`${label('file').replace('logo.png', '/images/logo.png')} 요청`)

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '서버 `www.example.com`에 그림 `/images/logo.png`를 요청하면',
      '둘째, 웹 서버는 이 경로에 맞는 그림 파일 `logo.png`를 저장해 둔 파일들 가운데서 찾는다',
      '셋째, 웹 서버는 찾은 `logo.png`의 내용을 바꾸지 않고 그대로 응답에 담아 브라우저에 돌려준다',
      '다른 사람이 다른 때 같은 경로를 요청해도 웹 서버는 같은 파일을 찾아 같은 내용을 보낸다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('WebServerStaticDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 집합이 세로형과 같고, 폭이 바뀌어도 캡션이 그대로다', () => {
      const change = mockMatchMedia(false)
      const { container } = render(<WebServerStaticDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 212')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 152')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(widePaths))).toEqual(new Set(Object.keys(tallPaths)))
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', () => {
    render(<><WebServerStaticDiagram /><WebServerStaticDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('문구와 존재하는 근거 개념을 JSON에서 읽고 시나리오가 없다', () => {
    render(<WebServerStaticDiagram />)
    const text = visualsByTopicId[topicId].diagrams['web-server-static']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(text.scenarios).toEqual([])
    expect(text.nodes).toEqual(labels)
    expect(text.groups).toEqual(groupLabels)
    expect(text.notes).toBeUndefined()
    expect(text.question).toBe(question)
    expect(text.idleCaption).toBe(idleCaption)
    expect(text.legend).toBe(legend)
    expect(text.label).toBe(figureName)
    expect(text.svgLabel).toBe(svgName)
    expect(text.sources).toEqual([anchorConceptId])
    for (const source of text.sources) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 웹 서버 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
    const concept = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!
    render(<ConceptList concepts={[concept]} headingLevel={headingLevel} />)
    const figure = screen.getByRole('figure', { name: figureName })
    expect(figure.closest('article')).toHaveAttribute('id', concept.id)
    expect(figure.closest('article')!.lastElementChild).toBe(figure)
    expect(figure.previousElementSibling?.textContent).toBe(concept.paragraphs.map(stripListMarker).join('').replace(/\*\*|`/gu, ''))
    expect(screen.getAllByRole('figure')).toEqual([figure])
    expect(within(figure).queryByRole('heading')).toBeNull()
  })
})
