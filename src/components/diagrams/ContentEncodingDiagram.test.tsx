import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { ContentEncodingDiagram, contentEncodingScenarios } from './ContentEncodingDiagram'

const topicId = 'http-headers'
const anchorConceptId = `${topicId}.content-encoding`
// 위 박스는 gzip으로 압축해 보내는 장면, 아래 박스는 압축하지 않고 보내는 장면이다.
// 장면마다 서버가 하는 일 → 응답 메시지의 헤더 줄 → 브라우저가 하는 일 차례다.
const labels: Record<string, string> = {
  's-doc': 'HTML 문서',
  's-gzip': 'gzip으로 압축',
  'enc-name': 'Content-Encoding:',
  'enc-value': 'gzip',
  'g-type-name': 'Content-Type:',
  'g-type-value': 'text/html; charset=utf-8',
  'b-gunzip': '압축을 푼다',
  'b-doc': 'HTML 문서',
  's-plain': '압축하지 않음',
  'p-type-name': 'Content-Type:',
  'p-type-value': 'text/html; charset=utf-8',
  'b-plain': '그대로 읽는다',
}
const groupLabels: Record<string, string> = {
  gzip: 'gzip으로 압축해 보낼 때',
  plain: '압축하지 않고 보낼 때',
}
const noteLabels: Record<string, string> = {
  'gzip-server': '서버',
  'gzip-response': '응답 메시지',
  'gzip-browser': '브라우저',
  'plain-server': '서버',
  'plain-response': '응답 메시지',
  'plain-browser': '브라우저',
}
// 곁말은 늘 보이고, 바로 아래 상자를 따라 흐려진다.
const noteOwner: Record<string, string> = {
  'gzip-server': 's-doc',
  'gzip-response': 'enc-name',
  'gzip-browser': 'b-gunzip',
  'plain-server': 's-plain',
  'plain-response': 'p-type-name',
  'plain-browser': 'b-plain',
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const noteIds = Object.keys(noteLabels)
// 장면 박스마다 담는 상자.
const members: Record<string, string[]> = {
  gzip: ['s-doc', 's-gzip', 'enc-name', 'enc-value', 'g-type-name', 'g-type-value', 'b-gunzip', 'b-doc'],
  plain: ['s-plain', 'p-type-name', 'p-type-value', 'b-plain'],
}
// 장면마다 서버·응답·브라우저의 상자.
const roles = {
  gzip: { server: ['s-doc', 's-gzip'], response: ['enc-name', 'enc-value', 'g-type-name', 'g-type-value'], browser: ['b-gunzip', 'b-doc'] },
  plain: { server: ['s-plain'], response: ['p-type-name', 'p-type-value'], browser: ['b-plain'] },
}
// 헤더 줄 — 이름 칸 오른쪽에 값 칸이 틈 없이 붙는다.
const headerRows: [string, string][] = [['enc-name', 'enc-value'], ['g-type-name', 'g-type-value'], ['p-type-name', 'p-type-value']]

const tallPaths: Record<string, string> = {
  'compress': 'M92 60 H108',
  'gzip-send': 'M156 76 V104',
  'gzip-receive': 'M76 168 V196',
  'decompress': 'M92 212 H108',
  'plain-send': 'M88 320 V348',
  'plain-receive': 'M88 380 V408',
}
const widePaths: Record<string, string> = {
  'compress': 'M100 60 H116',
  'gzip-send': 'M160 76 V104',
  'gzip-receive': 'M180 120 H312',
  'decompress': 'M352 136 V160',
  'plain-send': 'M88 284 V312',
  'plain-receive': 'M280 328 H312',
}
// 화살표의 두 끝 — 받는 화살표는 세로형에서 응답의 아래 줄에서, 가로형에서 오른쪽 끝 칸에서 나간다.
const tallEnds: Record<string, [string, string]> = {
  'compress': ['s-doc', 's-gzip'],
  'gzip-send': ['s-gzip', 'enc-value'],
  'gzip-receive': ['g-type-name', 'b-gunzip'],
  'decompress': ['b-gunzip', 'b-doc'],
  'plain-send': ['s-plain', 'p-type-name'],
  'plain-receive': ['p-type-name', 'b-plain'],
}
const wideEnds: Record<string, [string, string]> = {
  ...tallEnds,
  'gzip-receive': ['enc-value', 'b-gunzip'],
  'plain-receive': ['p-type-value', 'b-plain'],
}

const question = '압축해서 보낸 본문은 어떻게 원래대로 돌아올까?'
const figureName = '서버가 /docs/guide의 HTML 문서를 gzip으로 압축해 보낼 때와 압축하지 않고 보낼 때, 응답에 실리는 줄과 브라우저가 본문을 읽는 차례를 견주는 도식'
const svgName = 'gzip으로 압축해 보낼 때 박스 안에 서버의 HTML 문서와 gzip으로 압축, 응답 메시지의 Content-Encoding:과 gzip, Content-Type:과 text/html; charset=utf-8, 브라우저의 압축을 푼다와 HTML 문서를, 압축하지 않고 보낼 때 박스 안에 서버의 압축하지 않음, 응답 메시지의 Content-Type:과 text/html; charset=utf-8, 브라우저의 그대로 읽는다를 놓은 그림'
const idleCaption = '서버 www.example.com이 /docs/guide의 HTML 문서를 gzip으로 압축해 보낼 때와 압축하지 않고 보낼 때를 위아래 박스에 나눠 그렸다. 버튼을 고르면 응답에 실리는 줄과 브라우저가 본문을 읽는 차례를 따로 볼 수 있다.'
const legend = '박스 하나가 한 장면이고, 곁말 서버·응답 메시지·브라우저는 곁의 상자가 누구의 것인지 알린다. 헤더 줄은 이름과 값 두 칸으로 나눴고, 화살표는 일이 일어나는 차례를 가리킨다.'
const expectedScenarios = [
  {
    id: 'gzip', label: 'gzip으로 압축',
    nodes: members.gzip,
    paths: ['compress', 'gzip-send', 'gzip-receive', 'decompress'],
    caption: '서버는 HTML 문서를 gzip으로 압축하고, 응답에 Content-Encoding: gzip을 실어 압축한 방식을 알린다. 브라우저는 이 줄을 보고 같은 방식으로 압축을 풀어 원래의 HTML 문서를 얻는다. Content-Type 줄은 압축하지 않았을 때와 똑같다.',
  },
  {
    id: 'plain', label: '압축하지 않음',
    nodes: members.plain,
    paths: ['plain-send', 'plain-receive'],
    caption: '서버가 HTML 문서를 압축하지 않고 보내면 응답에 Content-Encoding 줄이 없고, Content-Type 줄만 본문의 종류를 알린다. 브라우저는 풀 것이 없으므로 본문을 풀지 않고 그대로 읽는다.',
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
const note = (id: string) => svg().querySelector(`[data-note="${id}"]`)!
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 360] : [0, 0, 280, 456]
  const paths = wide ? widePaths : tallPaths
  const ends = wide ? wideEnds : tallEnds

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<ContentEncodingDiagram />)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(svg()).toHaveAttribute('viewBox', viewBox.join(' '))
    expect(svg().parentElement).toHaveAttribute('class', wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0')
    const title = screen.getByText(question)
    expect(title.tagName).toBe('P')
    expect(title).toHaveClass('text-sm', 'text-title')
    expect(title.compareDocumentPosition(screen.getByRole('button', { name: '전체' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('처음에는 노드와 곁말이 모두 선명하고 화살표 없이 선택 안내가 나온다', () => {
    const { container } = render(<ContentEncodingDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual(noteIds)
    for (const id of noteIds) {
      expect(note(id).textContent).toBe(noteLabels[id])
      expect(note(id)).toHaveAttribute('opacity', '1')
    }
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표만 선명하고 곁말은 자기 상자를 따르며 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<ContentEncodingDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(shownNotes()).toEqual(noteIds)
    for (const id of noteIds) expect(note(id), id).toHaveAttribute('opacity', scenario.nodes.includes(noteOwner[id]) ? '1' : '0.25')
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

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨·곁말·그룹 라벨이 자리에 들어간다`, () => {
    render(<ContentEncodingDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length + groupIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    for (const [group, ids] of Object.entries(members)) {
      for (const id of ids) expect(contains(groupBox(group), nodeBox(id)), `${group} ⊃ ${id}`).toBe(true)
    }
    expect(overlaps(groupBox('gzip'), groupBox('plain'))).toBe(false)
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      return box
    })
    const noteTexts = noteIds.map((id) => {
      const element = note(id)
      expect(element).toHaveAttribute('font-size', '9')
      expect(element).toHaveClass('fill-muted')
      const box = textBox(element, id)
      // 곁말은 자기 상자의 바로 위에 상자의 왼쪽 변에 맞춰 놓인다.
      const owner = nodeBox(noteOwner[id])
      expect(box.x, id).toBe(owner.x)
      expect(owner.y - (box.y + box.height), id).toBeGreaterThanOrEqual(4)
      expect(owner.y - (box.y + box.height), id).toBeLessThanOrEqual(12)
      // 같은 세로줄에 겹치는 노드와는 위아래로 4 이상 떨어진다.
      for (const node of nodeIds) {
        const other = nodeBox(node)
        const sideBySide = box.x + box.width <= other.x || other.x + other.width <= box.x
        if (!sideBySide) expect(box.y >= other.y + other.height + 4 || box.y + box.height + 4 <= other.y, `${id} ↔ ${node}`).toBe(true)
      }
      return box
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
    for (let i = 0; i < texts.length; i += 1) {
      for (const other of texts.slice(i + 1)) expect(overlaps(texts[i], other), `${texts[i].id} ↔ ${other.id}`).toBe(false)
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표는 노드의 변에서 다음 노드의 변까지 가고, 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않는다', () => {
    render(<ContentEncodingDiagram />)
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
  })

  // 요점: 두 장면 모두 Content-Type 줄의 이름과 값이 같다(풀어도 종류는 그대로). gzip 장면에서만 Content-Encoding 줄과 압축을 푼다가 선명하고,
  // 압축하지 않는 장면의 박스에는 Content-Encoding 칸이 없으며, 어느 칸에도 identity를 적지 않는다. 장면마다 서버 → 응답 → 브라우저 차례다.
  it('두 장면의 Content-Type 줄이 같고, gzip 장면에만 Content-Encoding 줄과 압축을 푼다가 있다', async () => {
    render(<ContentEncodingDiagram />)
    for (const [name, value] of headerRows) {
      expect(label(name).endsWith(':'), name).toBe(true)
      expect(nodeBox(value).x, value).toBe(nodeBox(name).x + nodeBox(name).width)
      expect(nodeBox(value).y, value).toBe(nodeBox(name).y)
    }
    expect(`${label('g-type-name')} ${label('g-type-value')}`).toBe('Content-Type: text/html; charset=utf-8')
    expect(`${label('p-type-name')} ${label('p-type-value')}`).toBe(`${label('g-type-name')} ${label('g-type-value')}`)
    expect(`${label('enc-name')} ${label('enc-value')}`).toBe('Content-Encoding: gzip')
    // gzip 장면의 응답은 Content-Encoding 줄 바로 아래에 Content-Type 줄이 붙는다.
    expect(nodeBox('g-type-name').y).toBe(nodeBox('enc-name').y + nodeBox('enc-name').height)
    // 압축하지 않는 장면의 박스 안에는 Content-Encoding 칸이 없다.
    const plainLabels = nodeIds.filter((id) => contains(groupBox('plain'), nodeBox(id))).map(label)
    expect(plainLabels).not.toContain('Content-Encoding:')
    expect(plainLabels).toEqual(members.plain.map((id) => labels[id]))
    for (const id of nodeIds) expect(label(id).toLowerCase(), id).not.toContain('identity')
    // 장면마다 서버의 상자가 응답 줄보다 위에 있고, 브라우저의 상자는 응답 줄보다 위가 아니다.
    for (const scene of Object.values(roles)) {
      const responseTop = Math.min(...scene.response.map((id) => nodeBox(id).y))
      for (const id of scene.server) expect(nodeBox(id).y + nodeBox(id).height, id).toBeLessThanOrEqual(responseTop)
      for (const id of scene.browser) expect(nodeBox(id).y, id).toBeGreaterThanOrEqual(responseTop)
    }

    await select('gzip으로 압축')
    for (const id of ['enc-name', 'enc-value', 'b-gunzip', 'g-type-name', 'g-type-value']) expect(isBright(id), id).toBe(true)
    for (const id of ['p-type-name', 'p-type-value', 'b-plain']) expect(isBright(id), id).toBe(false)
    await select('압축하지 않음')
    for (const id of ['enc-name', 'enc-value', 'b-gunzip']) expect(isBright(id), id).toBe(false)
    for (const id of ['p-type-name', 'p-type-value', 'b-plain']) expect(isBright(id), id).toBe(true)

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '첫째, 서버는 HTML 문서를 `gzip` 방식으로 압축한다',
      '둘째, 서버는 응답에 `Content-Encoding: gzip`과 `Content-Type: text/html; charset=utf-8`을 싣고',
      '`Content-Type` 줄은 압축하지 않았을 때와 똑같다',
      '셋째, 브라우저는 `Content-Encoding: gzip`을 보고 같은 방식으로 압축을 풀어 원래의 HTML 문서를 얻는다',
      '같은 문서를 압축하지 않고 보냈다면 응답에는 `Content-Type` 줄만 있고 `Content-Encoding` 줄은 없으며, 브라우저는 본문을 풀지 않고 그대로 읽는다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('ContentEncodingDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹·곁말 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<ContentEncodingDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 456')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      const tallNotes = shownNotes()
      await select('gzip으로 압축')
      const tallShown = shownPaths()
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 360')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(shownNotes()).toEqual(tallNotes)
      expect(screen.getByRole('button', { name: 'gzip으로 압축' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('압축하지 않음')
      change(false)
      expect(screen.getByRole('button', { name: '압축하지 않음' })).toHaveAttribute('aria-pressed', 'true')
      expect(nodeIds.filter(isBright)).toEqual(expectedScenarios[1].nodes)
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><ContentEncodingDiagram /><ContentEncodingDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: 'gzip으로 압축' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<ContentEncodingDiagram />)
    const text = visualsByTopicId[topicId].diagrams['content-encoding']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(contentEncodingScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = contentEncodingScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 Content-Encoding 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
