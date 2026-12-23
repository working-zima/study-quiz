import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { topics, visualsByTopicId } from '../../data/azure'
import { ConceptList } from '../ConceptList'
import { ComparisonTableFigure } from './ComparisonTableFigure'
import { SignInMethodsTable } from './azureIdentityTables'

const topicId = 'azure-identity'
const concepts = topics.find(({ id }) => id === topicId)!.concepts

// 확인 요소와 온라인 암호 입력 여부는 각각 판단한다.
const signInMethods = {
  id: 'sign-in-methods',
  conceptId: 'azure-identity.passwordless',
  label: '로그인 방식 셋 견주기',
  columns: ['방법', '확인 요소', '암호 입력과 특징'],
  // 320px 화면에 15px 스크롤 막대가 있어도 각 열에서 낱말이 끊기지 않는지 브라우저에서 확인한다.
  columnWidths: ['26%', '37%', '37%'],
  sources: ['azure-identity.multifactor-authentication', 'azure-identity.passwordless'],
  rows: [
    { header: '암호만', cells: ['지식 요소 한 종류', '온라인 암호를 입력한다. 노출되면 그 암호로 로그인할 수 있다.'] },
    { header: '다단계 인증', cells: ['서로 다른 요소 두 종류 이상. 암호(지식)와 휴대폰 코드(소유)가 한 예다.', '암호 입력 여부는 방식에 따라 달라진다. 암호에 확인 수단을 더하면 단계가 늘 수 있다.'] },
    { header: '암호 없는 인증', cells: ['FIDO2 보안 키(소유)와 기기 PIN(지식)이 한 예다.', '온라인 암호를 입력하지 않는다. 이 예는 MFA도 충족하며 FIDO2는 피싱에 강하다.'] },
  ],
}

function table() {
  return visualsByTopicId[topicId].tables[signInMethods.id]
}

it.each([2, 4] as const)('공유 본문 h%i에서 Entra ID 요약과 본문 사이에 판단 기준을 보인다', (headingLevel) => {
  const concept = concepts.find(({ id }) => id === 'azure-identity.entra-id')!
  render(<ConceptList concepts={[concept]} headingLevel={headingLevel} />)

  const figure = screen.getByRole('figure', { name: 'ID와 로그인 판단 기준' })
  const article = screen.getByRole('heading', { level: headingLevel, name: concept.name }).closest('article')!
  expect(article.firstElementChild).toHaveTextContent(concept.summary)
  expect(article.children[1]).toBe(figure)
  expect(figure.nextElementSibling).toHaveTextContent(concept.paragraphs[0])
  expect(within(figure).getAllByRole('rowheader').map((header) => header.textContent)).toEqual([
    '인증',
    '권한 부여',
    'SSO',
    '다단계 인증 (MFA)',
    '암호 없는 인증',
    '조건부 액세스',
  ])
})

describe('로그인 방식 비교표', () => {
  it('주제의 시각 요소가 로더에 있고 약어 툴팁은 없다', () => {
    expect(visualsByTopicId[topicId].glossary).toEqual([])
  })

  it('표의 이름·열·열 폭·근거가 지정한 값이다', () => {
    expect(table().label).toBe(signInMethods.label)
    expect(table().columns).toEqual(signInMethods.columns)
    expect(table().columnWidths).toEqual(signInMethods.columnWidths)
    expect(table().sources).toEqual(signInMethods.sources)

    render(<SignInMethodsTable />)

    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual(signInMethods.columns)
  })

  it('행 순서와 칸 문구가 지정한 내용 그대로다', () => {
    expect(table().rows).toEqual(signInMethods.rows)
    render(<ComparisonTableFigure table={table()} />)

    expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual(signInMethods.rows.map(({ header }) => header))
    for (const { header, cells } of signInMethods.rows) {
      const row = screen.getByRole('rowheader', { name: header }).closest('tr')!
      expect(within(row).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(cells)
    }
  })

  it('칸의 사실이 두 개념 본문에 있다', () => {
    const body = signInMethods.sources.flatMap((source) => concepts.find(({ id }) => id === source)!.paragraphs).join(' ')

    for (const fact of ['암호만', '다단계 인증', '암호 없는 인증', '휴대폰 코드', 'PIN', 'FIDO2 패스키', '피싱에도 강하다', '입력 단계도 늘어난다', '다단계 인증을 충족할 수 있다']) {
      expect(body, fact).toContain(fact)
    }
  })

  it('표 어디에도 O·X·○·× 한 글자 판정이 없다', () => {
    for (const text of [...table().columns, ...table().rows.flatMap(({ header, cells }) => [header, ...cells])]) {
      expect(text.trim(), text).not.toMatch(/^[OX○×]$/u)
    }
  })

  it('colgroup의 폭이 지정한 값이다', () => {
    render(<SignInMethodsTable />)

    const widths = Array.from(screen.getByRole('table').querySelectorAll('colgroup col'), (col) => (col as HTMLElement).style.width)
    expect(widths).toEqual(signInMethods.columnWidths)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 개념 본문 바로 뒤에 비교표 figure가 나온다', (headingLevel) => {
    const concept = concepts.find(({ id }) => id === signInMethods.conceptId)!
    render(<ConceptList concepts={[concept]} headingLevel={headingLevel} />)

    const figure = screen.getByRole('figure', { name: signInMethods.label })
    const article = figure.closest('article')!
    expect(article).toHaveAttribute('id', concept.id)
    expect(within(article).getByRole('heading', { level: headingLevel, name: concept.name })).toBeInTheDocument()
    expect(screen.getAllByRole('figure')).toEqual([figure])
    expect(article.lastElementChild).toBe(figure)
  })
})
