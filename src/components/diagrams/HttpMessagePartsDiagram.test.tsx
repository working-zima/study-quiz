import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { HttpMessagePartsDiagram, httpMessagePartsScenarios } from './HttpMessagePartsDiagram'

const topicId = 'http-messages'
const anchorConceptId = `${topicId}.http-message`
// 상자 하나가 메시지의 한 줄이고, 시작줄은 세 칸으로 나눠 그린다. 빈 줄은 「글자 없음」 상자다.
const labels: Record<string, string> = {
  'req-method': 'GET',
  'req-target': '/docs/guide',
  'req-version': 'HTTP/1.1',
  'req-host': 'Host: www.example.com',
  'req-empty': '글자 없음',
  'res-version': 'HTTP/1.1',
  'res-code': '200',
  'res-reason': 'OK',
  'res-type': 'Content-Type: text/html',
  'res-empty': '글자 없음',
  'res-body': 'HTML 문서 내용',
}
const groupLabels: Record<string, string> = { request: '요청 메시지', response: '응답 메시지' }
// 줄 이름 곁말은 늘 보이고, 자기 줄의 첫 상자를 따라 흐려진다.
const lineNoteLabels: Record<string, string> = {
  'request-line': '요청줄',
  'request-header': '헤더',
  'request-empty': '빈 줄',
  'status-line': '상태줄',
  'response-header': '헤더',
  'response-empty': '빈 줄',
  'response-body': '본문',
}
const lineNoteOwner: Record<string, string> = {
  'request-line': 'req-method',
  'request-header': 'req-host',
  'request-empty': 'req-empty',
  'status-line': 'res-version',
  'response-header': 'res-type',
  'response-empty': 'res-empty',
  'response-body': 'res-body',
}
// 칸 이름 곁말은 자기 시나리오를 골랐을 때만 그 칸 바로 아래에 보인다.
const cellNoteLabels: Record<string, string> = {
  'method-name': '메서드',
  'target-name': '요청 대상',
  'request-version-name': '버전',
  'response-version-name': '버전',
  'code-name': '상태 코드',
  'reason-name': '이유 문구',
}
const cellNoteOwner: Record<string, string> = {
  'method-name': 'req-method',
  'target-name': 'req-target',
  'request-version-name': 'req-version',
  'response-version-name': 'res-version',
  'code-name': 'res-code',
  'reason-name': 'res-reason',
}
const cellNoteScenario: Record<string, string> = {
  'method-name': 'request',
  'target-name': 'request',
  'request-version-name': 'request',
  'response-version-name': 'response',
  'code-name': 'response',
  'reason-name': 'response',
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const lineNoteIds = Object.keys(lineNoteLabels)
// 메시지마다 위에서부터 줄을 차례로 적는다. 시작줄 하나만 세 칸이다.
const rows: Record<string, string[][]> = {
  request: [['req-method', 'req-target', 'req-version'], ['req-host'], ['req-empty']],
  response: [['res-version', 'res-code', 'res-reason'], ['res-type'], ['res-empty'], ['res-body']],
}
const members: Record<string, string[]> = { request: rows.request.flat(), response: rows.response.flat() }

const question = 'HTTP 메시지는 어떤 줄로 이루어질까?'
const figureName = '브라우저가 보낸 HTTP 요청 메시지와 서버가 돌려준 응답 메시지를 시작줄·헤더·빈 줄·본문으로 나눠 줄마다 쌓은 도식'
const svgName = '요청 메시지 박스 안에 GET, /docs/guide, HTTP/1.1과 Host: www.example.com, 글자 없음을, 응답 메시지 박스 안에 HTTP/1.1, 200, OK와 Content-Type: text/html, 글자 없음, HTML 문서 내용을 위에서 아래로 쌓은 그림'
const idleCaption = '브라우저가 www.example.com에 보낸 요청 메시지와 서버가 돌려준 응답 메시지를 줄마다 나눠 위에서부터 차례대로 쌓았다. 버튼을 고르면 요청줄과 상태줄의 세 칸이 저마다 무엇인지 볼 수 있다.'
const legend = '상자 하나가 메시지의 한 줄이고, 왼쪽 곁말은 그 줄이 메시지의 어느 부분인지 알린다. 첫 줄은 칸마다 나눠 그렸고, 글자 없음 상자는 아무 글자도 없는 빈 줄이다.'
const expectedScenarios = [
  {
    id: 'request', label: '요청 메시지',
    nodes: ['req-method', 'req-target', 'req-version', 'req-host', 'req-empty'],
    caption: '요청 메시지의 첫 줄은 요청줄이고, 메서드 GET, 요청 대상 /docs/guide, 버전 HTTP/1.1 차례로 적는다. 그 아래 Host 헤더가 요청이 향하는 서버의 이름을 알린다. 이 요청은 실어 보낼 내용이 없어 빈 줄에서 메시지가 끝난다.',
  },
  {
    id: 'response', label: '응답 메시지',
    nodes: ['res-version', 'res-code', 'res-reason', 'res-type', 'res-empty', 'res-body'],
    caption: '응답 메시지의 첫 줄은 상태줄이고, 버전 HTTP/1.1, 상태 코드 200, 이유 문구 OK 차례로 적어 요청을 잘 처리했다고 알린다. 헤더 Content-Type이 본문의 종류를 알리고, 빈 줄 다음부터 HTML 문서의 내용이 본문으로 이어진다.',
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
const lineNote = (id: string) => svg().querySelector(`[data-line-note="${id}"]`)!
const cellNote = (id: string) => svg().querySelector(`[data-note="${id}"]`)
const shownCellNotes = () => Array.from(svg().querySelectorAll('[data-note]'), (item) => item.getAttribute('data-note')!)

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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 372] : [0, 0, 280, 372]

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<HttpMessagePartsDiagram />)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(svg()).toHaveAttribute('viewBox', viewBox.join(' '))
    expect(svg().parentElement).toHaveAttribute('class', wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0')
    const title = screen.getByText(question)
    expect(title.tagName).toBe('P')
    expect(title).toHaveClass('text-sm', 'text-title')
    expect(title.compareDocumentPosition(screen.getByRole('button', { name: '전체' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('처음에는 노드와 줄 이름이 모두 선명하고 화살표와 칸 이름 없이 선택 안내가 나온다', () => {
    const { container } = render(<HttpMessagePartsDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    expect(Array.from(svg().querySelectorAll('[data-line-note]'), (item) => item.getAttribute('data-line-note'))).toEqual(lineNoteIds)
    for (const id of lineNoteIds) {
      expect(lineNote(id).textContent).toBe(lineNoteLabels[id])
      expect(lineNote(id)).toHaveAttribute('opacity', '1')
    }
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownCellNotes()).toEqual([])
    expect(svg().querySelectorAll('path')).toHaveLength(0)
    expect(svg().querySelector('marker')).toBeNull()
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 그 메시지의 줄과 칸 이름만 선명하고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<HttpMessagePartsDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    for (const id of lineNoteIds) expect(lineNote(id), id).toHaveAttribute('opacity', scenario.nodes.includes(lineNoteOwner[id]) ? '1' : '0.25')
    expect(shownCellNotes()).toEqual(Object.keys(cellNoteScenario).filter((id) => cellNoteScenario[id] === scenario.id))
    for (const id of shownCellNotes()) expect(cellNote(id)!.textContent).toBe(cellNoteLabels[id])
    expect(svg().querySelectorAll('[data-path]')).toHaveLength(0)
    for (const id of groupIds) expect(svg().querySelector(`[data-group="${id}"]`)!.closest('[opacity]'), id).toBeNull()
    expect(container.querySelector('figcaption')!.textContent).toBe(scenario.caption)
    expect(container.querySelector('figcaption')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: scenario.label })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'false')
  })

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨·곁말·그룹 라벨이 자리에 들어간다`, async () => {
    render(<HttpMessagePartsDiagram />)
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
    // 두 메시지 박스는 서로 겹치지 않는다.
    expect(overlaps(groupBox('request'), groupBox('response'))).toBe(false)
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      for (const node of nodeIds) expect(overlaps(box, nodeBox(node)), `${id} 라벨 ↔ ${node}`).toBe(false)
      return box
    })
    // 줄 이름 곁말은 자기 줄의 첫 상자 왼쪽, 같은 메시지 박스 안에 놓인다.
    const lineTexts = lineNoteIds.map((id) => {
      const element = lineNote(id)
      expect(element).toHaveAttribute('font-size', '9')
      expect(element).toHaveClass('fill-muted')
      const box = textBox(element, id)
      const owner = nodeBox(lineNoteOwner[id])
      const group = groupIds.find((item) => members[item].includes(lineNoteOwner[id]))!
      expect(contains(groupBox(group), box), `${id} ⊂ ${group}`).toBe(true)
      expect(box.x + box.width, id).toBeLessThanOrEqual(owner.x)
      expect(box.y, id).toBeGreaterThanOrEqual(owner.y)
      expect(box.y + box.height, id).toBeLessThanOrEqual(owner.y + owner.height)
      return box
    })
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      // 칸 이름 곁말은 자기 칸 바로 아래 빈자리에 놓이고, 위아래 상자와 4 이상 떨어진다.
      const cellTexts = shownCellNotes().map((id) => {
        const element = cellNote(id)!
        expect(element).toHaveAttribute('font-size', '9')
        expect(element).toHaveClass('fill-muted')
        const box = textBox(element, id)
        const cell = nodeBox(cellNoteOwner[id])
        expect(box.x, id).toBeGreaterThanOrEqual(cell.x)
        expect(box.x + box.width, id).toBeLessThanOrEqual(cell.x + cell.width)
        expect(box.y - (cell.y + cell.height), id).toBeGreaterThanOrEqual(4)
        for (const node of nodeIds) {
          const other = nodeBox(node)
          const sideBySide = box.x + box.width <= other.x || other.x + other.width <= box.x
          if (!sideBySide) expect(box.y >= other.y + other.height + 4 || box.y + box.height + 4 <= other.y, `${id} ↔ ${node}`).toBe(true)
        }
        return box
      })
      const texts = [...cellTexts, ...lineTexts, ...groupTexts]
      for (const box of texts) {
        expect(box.x, box.id).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width, box.id).toBeLessThanOrEqual(viewBox[2])
        expect(box.y, box.id).toBeGreaterThanOrEqual(0)
        expect(box.y + box.height, box.id).toBeLessThanOrEqual(viewBox[3])
        for (const id of nodeIds) expect(overlaps(box, nodeBox(id)), `${box.id} ↔ ${id}`).toBe(false)
      }
      for (let i = 0; i < texts.length; i += 1) {
        for (const other of texts.slice(i + 1)) expect(overlaps(texts[i], other), `${texts[i].id} ↔ ${other.id}`).toBe(false)
      }
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  // 요점: 메시지마다 줄을 위에서부터 시작줄 → 헤더 → 빈 줄(→ 본문) 차례로 쌓고, 시작줄의 칸을 왼쪽부터 공백으로 이으면 예시 줄과 글자 하나까지 같다.
  // 요청의 첫 칸은 GET, 응답의 첫 칸은 HTTP/1.1이다. 두 메시지 박스에 빈 줄이 하나씩 있고, 본문은 응답에만 있어 빈 줄 아래에 놓인다.
  it('줄이 시작줄·헤더·빈 줄·본문 차례로 쌓이고, 시작줄의 칸을 이으면 요청줄과 상태줄이 되며, 본문은 빈 줄 아래에 있다', () => {
    render(<HttpMessagePartsDiagram />)
    const expectedLines: Record<string, string> = { request: 'GET /docs/guide HTTP/1.1', response: 'HTTP/1.1 200 OK' }
    for (const group of groupIds) {
      const list = rows[group]
      const [start] = list
      expect(start.map(label).join(' '), group).toBe(expectedLines[group])
      for (let i = 1; i < start.length; i += 1) {
        expect(nodeBox(start[i]).y).toBe(nodeBox(start[0]).y)
        expect(nodeBox(start[i]).x, `${start[i - 1]} → ${start[i]}`).toBe(nodeBox(start[i - 1]).x + nodeBox(start[i - 1]).width)
      }
      // 줄의 첫 상자는 같은 세로줄에 서고, 아래 줄일수록 아래에 있다.
      for (let i = 1; i < list.length; i += 1) {
        expect(nodeBox(list[i][0]).x, `${group} ${i}`).toBe(nodeBox(start[0]).x)
        expect(nodeBox(list[i][0]).y, `${group} ${i}`).toBeGreaterThan(nodeBox(list[i - 1][0]).y + 32)
      }
      const emptyLines = lineNoteIds.filter((id) => lineNoteLabels[id] === '빈 줄' && members[group].includes(lineNoteOwner[id]))
      expect(emptyLines, group).toHaveLength(1)
    }
    expect(label(rows.request[0][0]).startsWith('GET')).toBe(true)
    expect(label(rows.response[0][0]).startsWith('HTTP/1.1')).toBe(true)
    const bodyNotes = lineNoteIds.filter((id) => lineNoteLabels[id] === '본문')
    expect(bodyNotes.map((id) => lineNoteOwner[id])).toEqual(['res-body'])
    expect(nodeBox('res-body').y).toBeGreaterThan(nodeBox('res-empty').y + 32)
    expect(nodeBox('res-empty').y).toBeGreaterThan(nodeBox('res-type').y + 32)
    expect(nodeBox('req-empty').y).toBeGreaterThan(nodeBox('req-host').y + 32)

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '첫째 줄 `GET /docs/guide HTTP/1.1`은 요청줄이다',
      '둘째 줄 `Host: www.example.com`은 헤더로',
      '본문 없이 빈 줄에서 메시지가 끝난다',
      '첫째 줄 `HTTP/1.1 200 OK`는 상태줄이다',
      '둘째 줄 `Content-Type: text/html`은 헤더로',
      '그 아래부터 HTML 문서의 내용이 본문으로 이어진다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('HttpMessagePartsDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹·곁말 id 집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<HttpMessagePartsDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 372')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      const tallLineNotes = Array.from(svg().querySelectorAll('[data-line-note]'), (item) => item.getAttribute('data-line-note'))
      await select('응답 메시지')
      const tallBright = nodeIds.filter(isBright)
      const tallCellNotes = shownCellNotes()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 372')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(Array.from(svg().querySelectorAll('[data-line-note]'), (item) => item.getAttribute('data-line-note'))).toEqual(tallLineNotes)
      expect(screen.getByRole('button', { name: '응답 메시지' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
      expect(shownCellNotes()).toEqual(tallCellNotes)

      await select('요청 메시지')
      change(false)
      expect(screen.getByRole('button', { name: '요청 메시지' })).toHaveAttribute('aria-pressed', 'true')
      expect(shownCellNotes()).toEqual(['method-name', 'target-name', 'request-version-name'])
    })
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<HttpMessagePartsDiagram />)
    const text = visualsByTopicId[topicId].diagrams['http-message-parts']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(httpMessagePartsScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
    expect(text.nodes).toEqual(labels)
    expect(text.groups).toEqual(groupLabels)
    expect(text.notes).toEqual({ ...lineNoteLabels, ...cellNoteLabels })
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
      const scenario = httpMessagePartsScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual([])
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 HTTP 메시지의 구조 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
