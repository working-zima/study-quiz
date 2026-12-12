import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { QualityValuesDiagram, qualityValuesScenarios } from './QualityValuesDiagram'

const topicId = 'http-headers'
const anchorConceptId = `${topicId}.quality-values`
// 맨 위 상자는 브라우저가 보낸 Accept-Language 줄을 이름 칸과 후보 칸 셋으로 나눈 것, 가운데 상자는 후보를 품질 값이 큰 차례로 위에서 아래로 놓은 것,
// 아래쪽 두 상자는 가진 문서가 다른 두 서버다.
const labels: Record<string, string> = {
  'header-name': 'Accept-Language:',
  'cand-ko-kr': 'ko-KR',
  'cand-ko': 'ko;q=0.9',
  'cand-en': 'en;q=0.8',
  'rank-ko-kr': 'ko-KR(1)',
  'rank-ko': 'ko(0.9)',
  'rank-en': 'en(0.8)',
  'a-doc-ko': '한국어 문서',
  'a-doc-en': '영어 문서',
  'b-doc-en': '영어 문서',
}
const groupLabels: Record<string, string> = {
  request: '브라우저가 보낸 헤더 줄',
  ranks: '품질 값이 큰 차례',
  'server-a': '두 문서를 가진 서버',
  'server-b': '영어 문서만 가진 서버',
}
const noteLabels: Record<string, string> = {
  'ko-kr-missing': '문서 없음',
  'ko-missing': '문서 없음',
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const noteIds = Object.keys(noteLabels)
const nodeGroup: Record<string, string> = {
  'header-name': 'request', 'cand-ko-kr': 'request', 'cand-ko': 'request', 'cand-en': 'request',
  'rank-ko-kr': 'ranks', 'rank-ko': 'ranks', 'rank-en': 'ranks',
  'a-doc-ko': 'server-a', 'a-doc-en': 'server-a',
  'b-doc-en': 'server-b',
}
const candidateIds = ['cand-ko-kr', 'cand-ko', 'cand-en']
const rankIds = ['rank-ko-kr', 'rank-ko', 'rank-en']

const tallPaths: Record<string, string> = {
  'a-pick': 'M116 172 V300',
  'b-pick': 'M264 252 V300',
}
const widePaths: Record<string, string> = {
  'a-pick': 'M200 140 V268',
  'b-pick': 'M364 220 V268',
}
// 화살표는 순위 칸에서 서버가 그 후보에 맞춰 고른 문서로 간다.
const ends: Record<string, [string, string]> = {
  'a-pick': ['rank-ko-kr', 'a-doc-ko'],
  'b-pick': ['rank-en', 'b-doc-en'],
}

const question = '여러 언어를 적으면 무엇이 먼저일까?'
const figureName = '브라우저가 Accept-Language 줄에 적은 후보 셋을 품질 값이 큰 차례로 늘어놓고, 가진 문서가 다른 두 서버가 그 순위에 따라 무엇을 고르는지 보이는 도식'
const svgName = '맨 위 상자에 브라우저가 보낸 헤더 줄 Accept-Language:와 후보 ko-KR, ko;q=0.9, en;q=0.8을, 가운데 상자에 품질 값이 큰 차례로 ko-KR(1), ko(0.9), en(0.8)을 위에서 아래로, 아래쪽 두 상자에 한국어 문서와 영어 문서를 가진 서버와 영어 문서만 가진 서버를 놓은 그림'
const idleCaption = '브라우저가 Accept-Language: ko-KR, ko;q=0.9, en;q=0.8을 실어 보냈다. 맨 위에는 이 줄을 쉼표로 나눈 후보마다 칸을 나눴고, 가운데에는 후보를 품질 값이 큰 차례로 위에서 아래로 놓았다. 버튼을 고르면 가진 문서가 다른 두 서버가 무엇을 고르는지 볼 수 있다.'
const legend = '가운데 칸의 괄호 속 수는 그 후보의 품질 값이고, 품질 값을 적지 않은 ko-KR은 1이다. 화살표는 순위를 따르는 서버가 그 후보에 맞춰 고른 문서를 가리킨다.'
const expectedScenarios = [
  {
    id: 'has-all', label: '다 가진 서버',
    nodes: ['header-name', 'cand-ko-kr', 'cand-ko', 'cand-en', 'rank-ko-kr', 'rank-ko', 'rank-en', 'a-doc-ko', 'a-doc-en'],
    paths: ['a-pick'],
    notes: [] as string[],
    caption: 'ko-KR은 품질 값을 적지 않아 1이므로 0.9인 ko와 0.8인 en보다 앞선다. 한국어 문서와 영어 문서를 다 가진 서버가 이 순위를 따르면, 순위가 가장 높은 ko-KR에 맞는 한국어 문서를 골라 보낸다.',
  },
  {
    id: 'only-en', label: '영어만 가진 서버',
    nodes: ['header-name', 'cand-ko-kr', 'cand-ko', 'cand-en', 'rank-en', 'b-doc-en'],
    paths: ['b-pick'],
    notes: ['ko-kr-missing', 'ko-missing'],
    caption: '영어 문서만 가진 서버에는 ko-KR과 ko에 맞는 문서가 없다. 이 서버가 순위를 따르면, 가진 것 가운데 순위가 가장 높은 en(0.8)에 맞는 영어 문서를 골라 보낸다. 0.8은 0이 아니므로 영어는 브라우저가 받겠다고 한 언어다.',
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

// 후보 칸의 글자를 언어와 품질 값으로 나눈다. 품질 값을 적지 않은 후보는 1이다.
function readCandidate(text: string) {
  const [language, parameter] = text.split(';')
  return { language, quality: parameter ? Number(parameter.replace('q=', '')) : 1 }
}

function layoutTests(wide: boolean) {
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 320] : [0, 0, 280, 392]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<QualityValuesDiagram />)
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
    const { container } = render(<QualityValuesDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<QualityValuesDiagram />)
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
    render(<QualityValuesDiagram />)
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
    for (let i = 0; i < groupIds.length; i += 1) {
      for (const other of groupIds.slice(i + 1)) expect(overlaps(groupBox(groupIds[i]), groupBox(other)), `${groupIds[i]} ↔ ${other}`).toBe(false)
    }
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      return box
    })
    // 곁말은 시나리오에서만 보이므로 시나리오를 차례로 골라 잰다. 곁말은 순위 상자 안, 흐려진 순위 칸 오른쪽의 빈자리에 놓인다.
    const noteTexts: SvgBox[] = []
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      for (const id of scenario.notes) {
        const element = svg().querySelector(`[data-note="${id}"]`)!
        expect(element).toHaveAttribute('font-size', '9')
        expect(element).toHaveClass('fill-muted')
        const box = textBox(element, id)
        expect(contains(groupBox('ranks'), box), id).toBe(true)
        noteTexts.push(box)
      }
    }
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

  it('화살표는 노드의 변에서 노드의 변까지 가고, 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않는다', () => {
    render(<QualityValuesDiagram />)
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

  // 요점: 순위 칸은 품질 값이 큰 것부터 위에서 아래로 놓이고, 칸마다 그 후보의 언어와 품질 값(적지 않았으면 1)을 적는다.
  // 두 시나리오의 화살표가 가리키는 문서가 서로 다르고, 영어만 가진 서버에서는 ko-KR·ko 순위 칸이 흐리다.
  it('순위 칸이 품질 값이 큰 차례로 위에서 아래로 놓이고, 두 서버가 고르는 문서가 다르다', async () => {
    render(<QualityValuesDiagram />)
    // 후보 칸은 이름 칸 뒤에 빈틈없이 이어지고, 이름 칸과 후보 칸을 이으면 본문의 예시 줄과 같다.
    const candidates = candidateIds.map((id) => nodeBox(id))
    for (let i = 1; i < candidates.length; i += 1) {
      expect(candidates[i].x, candidateIds[i]).toBe(candidates[i - 1].x + candidates[i - 1].width)
      expect(candidates[i].y, candidateIds[i]).toBe(candidates[0].y)
    }
    const name = nodeBox('header-name')
    expect(name.y + (wide ? 0 : name.height), '후보 칸은 이름 칸 바로 뒤나 바로 아래 줄에 온다').toBe(candidates[0].y)
    if (wide) expect(candidates[0].x).toBe(name.x + name.width)
    const line = `${label('header-name')} ${candidateIds.map(label).join(', ')}`
    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    expect(body).toContain(`\`${line}\``)
    // 순위 칸마다 후보의 언어와 품질 값을 적고, 품질 값이 큰 것이 위에 온다.
    const read = candidateIds.map((id) => readCandidate(label(id)))
    expect(read.map(({ quality }) => quality)).toEqual([1, 0.9, 0.8])
    rankIds.forEach((id, index) => {
      expect(label(id), id).toBe(`${read[index].language}(${read[index].quality})`)
      expect(body, id).toContain(`\`${read[index].language}\`(${read[index].quality})`)
    })
    const rankQuality = (id: string) => Number(/\(([\d.]+)\)$/u.exec(label(id))![1])
    const byQuality = [...rankIds].sort((a, b) => rankQuality(b) - rankQuality(a))
    const byHeight = [...rankIds].sort((a, b) => nodeBox(a).y - nodeBox(b).y)
    expect(byHeight).toEqual(byQuality)
    for (let i = 1; i < rankIds.length; i += 1) expect(nodeBox(rankIds[i]).y, rankIds[i]).toBeGreaterThan(nodeBox(rankIds[i - 1]).y + nodeBox(rankIds[i - 1]).height)
    // 순위 칸은 후보 칸보다 아래, 서버 상자보다 위에 있다.
    for (const id of rankIds) {
      expect(nodeBox(id).y, id).toBeGreaterThan(candidates[0].y + candidates[0].height)
      expect(nodeBox(id).y + nodeBox(id).height, id).toBeLessThan(groupBox('server-a').y)
    }
    const picked: string[] = []
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      const [pathId] = shownPaths()
      const target = endAt(lineEnds(paths[pathId]).end)!
      expect(isBright(target), scenario.id).toBe(true)
      picked.push(target)
    }
    expect(picked).toEqual(['a-doc-ko', 'b-doc-en'])
    expect(label(picked[0])).toBe('한국어 문서')
    expect(label(picked[1])).toBe('영어 문서')
    expect(nodeBox(picked[0])).not.toEqual(nodeBox(picked[1]))
    await select('영어만 가진 서버')
    expect(isBright('rank-ko-kr')).toBe(false)
    expect(isBright('rank-ko')).toBe(false)
    expect(isBright('rank-en')).toBe(true)
    for (const phrase of [
      '`ko-KR`은 품질 값을 적지 않았으니 1이고',
      '한국어 문서와 영어 문서를 다 가진 서버는 순위가 가장 높은 `ko-KR`에 맞는 한국어 문서를 골라',
      '영어 문서 하나만 가진 서버에는 앞의 두 후보에 맞는 문서가 없으므로',
      '그다음 순위인 `en`에 맞는 영어 문서를 골라',
      '`en`의 품질 값 0.8은 0이 아니므로',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('QualityValuesDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<QualityValuesDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 392')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('영어만 가진 서버')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 320')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '영어만 가진 서버' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('다 가진 서버')
      change(false)
      expect(screen.getByRole('button', { name: '다 가진 서버' })).toHaveAttribute('aria-pressed', 'true')
      expect(nodeIds.filter(isBright)).toEqual(expectedScenarios[0].nodes)
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><QualityValuesDiagram /><QualityValuesDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '다 가진 서버' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<QualityValuesDiagram />)
    const text = visualsByTopicId[topicId].diagrams['quality-values']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(qualityValuesScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
    expect(text.nodes).toEqual(labels)
    expect(text.groups).toEqual(groupLabels)
    expect(text.notes).toEqual(noteLabels)
    expect(noteIds).toEqual(expectedScenarios.flatMap(({ notes }) => notes))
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
      const scenario = qualityValuesScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 품질 값 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
