import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { VirtualNetworkingReviewTable, VpnConnectionTypesTable } from './azureVirtualNetworkingTables'

describe('가상 네트워크 비교표', () => {
  it('서비스 접속 판단에 주소 종류와 공용 접근 조건을 함께 보여 준다', () => {
    render(<VirtualNetworkingReviewTable />)
    const table = within(screen.getByRole('figure', { name: '가상 네트워크 빠른 선택' }))
    const publicEndpoint = table.getByRole('row', { name: /^퍼블릭 엔드포인트/ })
    const privateEndpoint = table.getByRole('row', { name: /^프라이빗 엔드포인트/ })
    expect(publicEndpoint).toHaveTextContent(/공용 IP.*공용 접근/)
    expect(privateEndpoint).toHaveTextContent(/개인 IP.*Private Link/)
  })

  it('본사와 개인 PC의 인터넷 VPN을 VNet 간 백본 VPN과 구분한다', () => {
    render(<VpnConnectionTypesTable />)
    const figure = screen.getByRole('figure', { name: 'VPN이 잇는 대상과 경로' })
    expect(figure).toHaveAttribute('id', 'vpn-connection-types-table')
    expect(figure).toHaveClass('scroll-mt-24')
    const table = within(figure)
    expect(table.getByRole('row', { name: /^사이트 간/ })).toHaveTextContent(/본사 네트워크.*인터넷/)
    expect(table.getByRole('row', { name: /^지점 및 사이트 간/ })).toHaveTextContent(/컴퓨터 한 대.*인터넷/)
    expect(table.getByRole('row', { name: /^VNet 간/ })).toHaveTextContent(/두 VNet의 VPN 게이트웨이.*Microsoft 백본/)
  })
})
