import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { topics } from '../../data/azure'
import { ConceptList } from '../ConceptList'

describe('리소스 계층과 적용 범위 표', () => {
  it('첫 개념의 요약 아래 적용 범위 표에 범위와 판단 단서를 보여 준다', () => {
    const topic = topics.find(({ id }) => id === 'azure-resource-hierarchy')!
    render(<ConceptList concepts={topic.concepts.slice(0, 1)} headingLevel={2} />)

    const table = within(screen.getByRole('figure', { name: '리소스 계층과 적용 범위' })).getByRole('table')
    expect(within(table).getAllByRole('rowheader').map(({ textContent }) => textContent)).toEqual([
      '관리 그룹', '구독', '리소스 그룹', '리소스', '상속', 'Azure Policy', 'Azure RBAC',
    ])
    expect(within(table).getByText('여러 구독에 같은 정책')).toBeInTheDocument()
    expect(within(table).getByText('팀에 VM 관리 권한 부여')).toBeInTheDocument()
  })
})
