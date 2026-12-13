import { act, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/azure'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { ResourceHierarchyOverviewDiagram } from './ResourceHierarchyOverviewDiagram'

const topicId = 'azure-resource-hierarchy'
const anchorConceptId = `${topicId}.resource`
const groupLabels = {
  'root': '테넌트 루트 그룹',
  'mg': '관리 그룹',
  'sub': '구독',
  'rg': '리소스 그룹',
}
const nodeLabels = {
  'vm': 'VM',
  'vnet': '가상 네트워크',
  'db': '데이터베이스',
}
type GroupId = keyof typeof groupLabels
type NodeId = keyof typeof nodeLabels
// 바깥에서 안으로. 앞의 박스가 바로 뒤의 박스를 담는다.
const nesting: GroupId[] = ['root', 'mg', 'sub', 'rg']
const allNodes = Object.keys(nodeLabels) as NodeId[]

const question = 'VM 한 대는 어떤 묶음들 안에 들어 있을까?'
const idleCaption = 'VM·가상 네트워크·데이터베이스 같은 리소스는 저마다 리소스 그룹 하나에 들어가고, 리소스 그룹은 구독 안에 만든다. 구독은 관리 그룹으로 묶으며, 관리 그룹과 구독은 모두 테넌트마다 하나뿐인 테넌트 루트 그룹 아래로 모인다. 관리 그룹은 안에 다른 관리 그룹을 넣어 여러 단계로 쌓을 수 있지만, 리소스 그룹 안에는 다른 리소스 그룹을 둘 수 없다.'
const legend = '박스는 그 안에 든 것을 담는 단위다. 층마다 하나씩만 그렸지만 관리 그룹·구독·리소스 그룹·리소스는 여럿 둘 수 있다. 일부 리소스 유형은 리소스 그룹이 아니라 구독·관리 그룹·테넌트 범위에 직접 배포된다.'
const figureName = '테넌트 루트 그룹부터 리소스까지, 리소스 계층의 각 층이 바로 아래 층을 담는 모습을 한눈에 보는 도식'
const svgName = '테넌트 루트 그룹 박스 안에 관리 그룹 박스가, 그 안에 구독 박스가, 그 안에 리소스 그룹 박스가 있고, 리소스 그룹 안에 VM·가상 네트워크·데이터베이스가 있다'
const sources = [
  `${topicId}.resource`,
  `${topicId}.resource-group`,
  `${topicId}.subscription`,
  `${topicId}.management-group`,
  `${topicId}.hierarchy`,
]

function diagram() {
  return screen.getByRole('img', { name: svgName })
}

function readRect(rect: Element, id: string): SvgBox {
  return {
    id,
    x: Number(rect.getAttribute('x')), y: Number(rect.getAttribute('y')),
    width: Number(rect.getAttribute('width')), height: Number(rect.getAttribute('height')),
  }
}

function groupBox(id: GroupId) {
  return readRect(diagram().querySelector(`[data-group="${id}"]`)!, id)
}

function nodeBox(id: NodeId) {
  return readRect(diagram().querySelector(`[data-node="${id}"] rect`)!, id)
}

// 글자가 차지하는 상자. 높이는 글자 크기를 기준선 위로 잡고, 반각 글자 여유로 폭을 1.15배 잡는다.
function labelBox(text: Element, fontSize: number): SvgBox {
  const x = Number(text.getAttribute('x'))
  const y = Number(text.getAttribute('y'))
  return { id: text.textContent!, x, y: y - fontSize, width: estimateTextWidth(text.textContent!, fontSize) * 1.15, height: fontSize }
}

// inner가 outer 안쪽에 있고 네 변이 모두 떨어져 있다.
function strictlyInside(inner: SvgBox, outer: SvgBox) {
  return inner.x > outer.x && inner.y > outer.y
    && inner.x + inner.width < outer.x + outer.width
    && inner.y + inner.height < outer.y + outer.height
}

function overlaps(a: SvgBox, b: SvgBox) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}

// 요점: 박스 넷이 차례로 다음 박스를 담고, 맨 안쪽 리소스 그룹이 리소스 셋을 담는다.
// 박스 라벨은 자기 박스 안, 안쪽 박스보다 위에 있어 어느 층의 이름인지 읽힌다.
function expectNesting() {
  nesting.slice(1).forEach((id, index) => {
    expect(strictlyInside(groupBox(id), groupBox(nesting[index])), `${nesting[index]} ⊃ ${id}`).toBe(true)
  })
  for (const node of allNodes) expect(strictlyInside(nodeBox(node), groupBox('rg')), `rg ⊃ ${node}`).toBe(true)

  nesting.forEach((id, index) => {
    const label = diagram().querySelector(`[data-group-label="${id}"]`)!
    expect(label.textContent).toBe(groupLabels[id])
    expect(label).toHaveAttribute('font-size', '9')
    expect(label).toHaveClass('fill-muted')
    const box = labelBox(label, 9)
    expect(strictlyInside(box, groupBox(id)), `${id} 라벨은 자기 박스 안`).toBe(true)
    const inner = index + 1 < nesting.length ? [groupBox(nesting[index + 1])] : allNodes.map(nodeBox)
    for (const child of inner) {
      expect(box.y + box.height, `${id} 라벨은 ${child.id}보다 위`).toBeLessThan(child.y)
      expect(overlaps(box, child), `${id} 라벨 ↔ ${child.id}`).toBe(false)
    }
  })
}

// 모든 rect가 viewBox 안에 있고, 노드 라벨이 반각 여유까지 잡아도 자기 상자에 들어가며, 노드끼리 겹치지 않고 한 줄에 놓인다.
function expectFits(viewBox: [number, number, number, number]) {
  const rects = Array.from(diagram().querySelectorAll('rect'))
  expect(rects).toHaveLength(nesting.length + allNodes.length)
  expect(boxesOutsideViewBox(rects.map((rect, index) => readRect(rect, String(index))), viewBox)).toEqual([])

  for (const id of allNodes) {
    const node = diagram().querySelector(`[data-node="${id}"]`)!
    const box = nodeBox(id)
    expect(node.querySelector('text')!.textContent).toBe(nodeLabels[id])
    expect(node.querySelector('text')).toHaveAttribute('font-size', '10')
    expect(box.height).toBe(32)
    expect(box.y, id).toBe(nodeBox('vm').y)
    expect(estimateTextWidth(nodeLabels[id], 10) * 1.15 + 12, `${id} ${nodeLabels[id]}`).toBeLessThanOrEqual(box.width)
    for (const other of allNodes) if (other !== id) expect(overlaps(box, nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
  }
}

// 노드는 모두 회색이고 늘 선명하다. 담는 관계는 박스로만 보이므로 선·화살표가 없다.
function expectPlainGray() {
  for (const id of allNodes) {
    expect(diagram().querySelector(`[data-node="${id}"] rect`), id).toHaveClass('stroke-disabled')
    expect(diagram().querySelector(`[data-node="${id}"]`)!.getAttribute('opacity') ?? '1', id).toBe('1')
  }
  expect(diagram().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  expect(diagram().querySelectorAll('path, line, marker')).toHaveLength(0)
}

describe('ResourceHierarchyOverviewDiagram', () => {
  it('물음형 제목을 헤딩 없이 보이고, 정적 도식이라 버튼이 없다', () => {
    render(<ResourceHierarchyOverviewDiagram />)
    const title = screen.getByText(question)

    expect(title.tagName).toBe('P')
    expect(title).toHaveClass('text-sm', 'text-title')
    expect(screen.queryByRole('heading')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByRole('group')).toBeNull()
  })

  it('figure와 svg에 접근성 이름을 주고, 캡션과 범례를 보인다', () => {
    const { container } = render(<ResourceHierarchyOverviewDiagram />)

    expect(screen.getByRole('figure', { name: figureName })).toContainElement(diagram())
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
    expect(screen.getByText(legend)).toBeInTheDocument()
  })

  it('박스 넷이 차례로 다음 박스를 담고, 맨 안쪽 리소스 그룹이 리소스 셋을 담는다', () => {
    render(<ResourceHierarchyOverviewDiagram />)
    expectNesting()
  })

  it('280×154 viewBox 안에 모든 상자가 들어가고 모바일 너비 보정을 유지한다', () => {
    render(<ResourceHierarchyOverviewDiagram />)

    expect(diagram()).toHaveAttribute('viewBox', '0 0 280 154')
    expect(diagram().parentElement).toHaveClass('-mx-4', 'w-full', 'max-w-[380px]', 'max-sm:w-[calc(100%+2rem)]', 'sm:mx-0')
    expect(diagram().parentElement).not.toHaveClass('mx-auto')
    expectFits([0, 0, 280, 154])
  })

  it('노드는 모두 회색이고 선이나 화살표 없이 박스로만 담는 관계를 보인다', () => {
    render(<ResourceHierarchyOverviewDiagram />)
    expectPlainGray()
  })

  it('지정한 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<ResourceHierarchyOverviewDiagram />)
    const text = visualsByTopicId[topicId].diagrams.overview
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)

    expect(text.label).toBe(figureName)
    expect(text.svgLabel).toBe(svgName)
    expect(text.question).toBe(question)
    expect(text.idleCaption).toBe(idleCaption)
    expect(text.legend).toBe(legend)
    expect(text.nodes).toEqual(nodeLabels)
    expect(text.groups).toEqual(groupLabels)
    expect(text.notes).toBeUndefined()
    expect(text.scenarios).toEqual([])
    expect(text.sources).toEqual(sources)
    for (const source of text.sources) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 첫 개념의 한 줄 요약 바로 아래에 도식을, 그 뒤에 적용 범위 표를 붙이고 본문은 그 뒤에 온다', (headingLevel) => {
    const concept = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!
    render(<ConceptList concepts={[concept]} headingLevel={headingLevel} />)
    const article = screen.getByRole('article')
    const figure = screen.getByRole('figure', { name: figureName })
    const table = screen.getByRole('figure', { name: '리소스 계층과 적용 범위' })
    const [head, , , body] = Array.from(article.children)

    expect(Array.from(article.children)).toEqual([head, figure, table, body])
    expect(within(head as HTMLElement).getByRole('heading', { level: headingLevel })).toHaveTextContent('리소스')
    expect(head.lastElementChild).toHaveTextContent(concept.summary)
    expect(body.firstElementChild).toHaveTextContent(/^리소스\(resource\)는 Azure를 이루는 기본 단위다\./)
    expect(within(figure).queryByRole('heading')).toBeNull()
  })

  describe('가로형 (768px 이상)', () => {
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

      return {
        change(nextMatches: boolean) {
          mediaQuery.matches = nextMatches
          const event = Object.assign(new Event('change'), { matches: nextMatches, media: mediaQuery.media })
          listeners.forEach((listener) => listener(event))
        },
      }
    }

    function ids(selector: string, attribute: string) {
      return Array.from(diagram().querySelectorAll(selector), (element) => element.getAttribute(attribute)!).sort()
    }

    beforeEach(() => {
      mockMatchMedia(true)
    })

    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it('440×154 viewBox를 w-full 래퍼 하나로 그린다', () => {
      render(<ResourceHierarchyOverviewDiagram />)

      expect(screen.getAllByRole('img')).toHaveLength(1)
      expect(diagram()).toHaveAttribute('viewBox', '0 0 440 154')
      expect(diagram()).toHaveAttribute('class', 'block h-auto w-full')
      expect(diagram().parentElement).toHaveAttribute('class', 'w-full')
    })

    it('노드·박스 id 집합이 세로형과 같다', () => {
      const { change } = mockMatchMedia(false)
      render(<ResourceHierarchyOverviewDiagram />)
      expect(diagram()).toHaveAttribute('viewBox', '0 0 280 154')
      const tallNodes = ids('[data-node]', 'data-node')
      const tallGroups = ids('[data-group]', 'data-group')

      act(() => change(true))

      expect(diagram()).toHaveAttribute('viewBox', '0 0 440 154')
      expect(ids('[data-node]', 'data-node')).toEqual(tallNodes)
      expect(tallNodes).toEqual([...allNodes].sort())
      expect(ids('[data-group]', 'data-group')).toEqual(tallGroups)
      expect(tallGroups).toEqual([...nesting].sort())
    })

    it('박스 넷이 차례로 다음 박스를 담고, 맨 안쪽 리소스 그룹이 리소스 셋을 담는다', () => {
      render(<ResourceHierarchyOverviewDiagram />)
      expectNesting()
    })

    it('모든 상자가 440×154 viewBox 안에 있고 노드 라벨이 자기 상자 안에 들어간다', () => {
      render(<ResourceHierarchyOverviewDiagram />)
      expectFits([0, 0, 440, 154])
    })

    it('노드는 모두 회색이고 선이나 화살표 없이 박스로만 담는 관계를 보인다', () => {
      render(<ResourceHierarchyOverviewDiagram />)
      expectPlainGray()
    })
  })
})
