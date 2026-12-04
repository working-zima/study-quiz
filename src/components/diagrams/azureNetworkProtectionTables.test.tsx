import { render, screen, within } from '@testing-library/react'
import { NetworkProtectionReviewTable } from './azureNetworkProtectionTables'

it('연결 범위, 중앙 검사, 공격 완화, 첫 일치 규칙을 같은 기준으로 견준다', () => {
  render(<NetworkProtectionReviewTable />)

  const review = screen.getByRole('figure', { name: '네트워크 보호 빠른 비교' })
  expect(review).toHaveAttribute('id', 'network-protection-review')
  expect(within(review).getAllByRole('rowheader').map((header) => header.textContent)).toEqual([
    'NSG', 'Azure Firewall', 'Azure DDoS Protection', 'NSG 우선순위',
  ])
  const criteria = within(review).getAllByRole('cell')
  expect(criteria[0]).toHaveTextContent(/서브넷.*네트워크 인터페이스.*포트/)
  expect(criteria[1]).toHaveTextContent(/여러 가상 네트워크.*경로를 방화벽으로 모아 검사·기록/)
  expect(criteria[2]).toHaveTextContent(/지원되는 공용 IP 주소.*네트워크 공격.*자동으로 완화/)
  expect(criteria[3]).toHaveTextContent(/낮은 번호.*처음 맞는 규칙으로 허용하거나 거부/)
})
