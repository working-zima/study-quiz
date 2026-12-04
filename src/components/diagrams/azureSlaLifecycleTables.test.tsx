import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { topics } from '../../data/azure'
import { ConceptList } from '../ConceptList'
import { ReleaseStageComparisonTable } from './azureSlaLifecycleTables'

describe('SLA와 서비스 수명 주기 비교표', () => {
  it.each([2, 4] as const)('공유 본문 h%i에서 SLA 요약과 첫 문단 사이에 핵심 판단을 보인다', (headingLevel) => {
    const { concepts } = topics.find(({ id }) => id === 'azure-sla-lifecycle')!
    const [sla] = concepts
    render(<ConceptList concepts={[sla]} headingLevel={headingLevel} />)

    const review = screen.getByRole('figure', { name: 'SLA와 수명 주기 핵심 판단' })
    expect(review).toHaveAttribute('id', 'azure-sla-lifecycle-review')
    expect(review.previousElementSibling).toHaveTextContent(sla.summary)
    expect(review.nextElementSibling).toHaveTextContent(sla.paragraphs[0])
    expect(within(review).getAllByRole('rowheader').map(({ textContent }) => textContent)).toEqual([
      '서비스 수준 계약(SLA)', '서비스 크레딧', '복합 SLA', '미리 보기와 GA', '최신 수명 주기 정책',
    ])
    expect(within(review).getByRole('row', { name: /^복합 SLA/u })).toHaveTextContent(/장애가 서로 독립.*SLA를 곱.*서비스별 조건과 공통 장애/u)
  })

  it('출시 단계마다 평가 대상과 운영 조건을 함께 보여 준다', () => {
    render(<ReleaseStageComparisonTable />)
    const table = screen.getByRole('figure', { name: '미리 보기·GA 비교' })
    expect(table).toHaveAttribute('id', 'azure-release-stage-comparison')
    const [, privatePreview, publicPreview, ga] = within(table).getAllByRole('row')

    expect(privatePreview).toHaveTextContent(/비공개 미리 보기.*초대.*내부 평가/u)
    expect(publicPreview).toHaveTextContent(/공개 미리 보기.*구독.*초대 없이.*SLA가 없/u)
    expect(ga).toHaveTextContent(/일반 공급\(GA\).*운영.*SLA와 지원 범위/u)
  })
})
