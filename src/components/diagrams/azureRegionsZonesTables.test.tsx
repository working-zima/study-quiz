import { render, screen, within } from '@testing-library/react'
import { azureSubject } from '../../data/azure'
import { ConceptList } from '../ConceptList'

it('데이터 센터 요약 뒤에서 배포 위치와 장애 범위의 판단 단서를 함께 보여 준다', () => {
  const topic = azureSubject.topics.find(({ id }) => id === 'azure-regions-zones')!
  render(<ConceptList concepts={topic.concepts} headingLevel={2} />)

  const figure = screen.getByRole('figure', { name: '배포 위치와 장애 범위 핵심 비교' })
  expect(figure).toHaveAttribute('id', 'azure-regions-review')
  expect(figure.closest('article')).toHaveAttribute('id', topic.concepts[0].id)
  expect(figure.previousElementSibling).toHaveTextContent(topic.concepts[0].summary)

  const rows = within(figure).getAllByRole('rowheader')
  expect(rows.map((row) => row.textContent)).toEqual(['데이터 센터', '지역', '가용성 영역', '지역 쌍', '소버린 지역'])
  expect(rows[2].parentElement).toHaveTextContent('한 영역의 중단')
  expect(rows[3].parentElement).toHaveTextContent('지역 전체가 멈출 때')
})
