import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { topics } from '../../data/azure'
import { ConceptList } from '../ConceptList'

describe('클라우드의 이점 빠른 구분', () => {
  it.each([2, 4] as const)('공유 읽기 화면 h%i에서 첫 요약 다음에 시험 판단 단서를 표시한다', (headingLevel) => {
    const topic = topics.find(({ id }) => id === 'azure-cloud-benefits')!
    const concept = topic.concepts[0]
    render(<ConceptList concepts={[concept]} headingLevel={headingLevel} />)

    const figure = screen.getByRole('figure', { name: '클라우드의 이점 빠른 구분' })
    expect(figure.closest('article')).toHaveAttribute('id', concept.id)
    expect(figure.previousElementSibling).toContainElement(screen.getByText(concept.summary))
    expect(figure.nextElementSibling).toContainElement(screen.getByText(concept.paragraphs[0]))
    expect(within(figure).getAllByRole('rowheader').map((cell) => cell.textContent)).toEqual([
      '고가용성', '안정성', '확장성', '탄력성',
    ])
    expect(within(figure).getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
      '가동 시간을 지킨다. 서비스별 보장은 서비스 수준 계약(SLA)에 있다.',
      '장애에서 회복해 서비스를 이어 간다. 지역 장애 후 복제와 전환을 준비한 지역에서 재개.',
      '수요에 맞게 처리 용량을 바꾼다. 가상 머신의 크기나 대수를 조정한다.',
      '수요 변화에 맞춰 용량을 빠르게 자동 조정한다. 행사 때 자동 증가, 끝나면 자동 감소.',
    ])
  })
})
