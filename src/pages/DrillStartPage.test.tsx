import { screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { networkSubject } from '../data/network'
import { renderWithSubject } from '../test/subject'
import { DrillStartPage } from './DrillStartPage'

describe('DrillStartPage', () => {
  it('IP 계산과 포트 번호로 가는 링크를 같은 모양으로 렌더한다', () => {
    renderWithSubject(<MemoryRouter><DrillStartPage /></MemoryRouter>, networkSubject)

    expect(screen.getByRole('heading', { name: '반복 연습' })).toBeInTheDocument()
    const ipLink = screen.getByRole('link', { name: 'IP 계산' })
    const portLink = screen.getByRole('link', { name: '포트 번호' })
    expect(ipLink).toHaveAttribute('href', '/network/drill/ip')
    expect(portLink).toHaveAttribute('href', '/network/drill/ports')
    expect(ipLink.className).toBe(portLink.className)
    expect(ipLink).toHaveClass('min-h-[44px]')
  })
})
