import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { DrillItem } from '../types/drill'
import { DrillRunner } from './DrillRunner'

const items: DrillItem[] = [
  {
    prompt: '호스트 주소가 `192.0.2.77/26`일 때, 이 호스트가 속한 네트워크의 네트워크 주소는?',
    answer: { kind: 'ipv4', value: 0xc0000240 },
    answerText: '192.0.2.64',
    explanation: '네트워크 주소 해설',
  },
  {
    prompt: 'SSH 서버가 기본으로 요청을 기다리는 포트 번호는?',
    answer: { kind: 'number', value: 22 },
    answerText: '22',
    explanation: 'SSH 해설',
  },
  {
    prompt: 'TCP 23번 포트를 기본으로 쓰는 서비스는?',
    answer: { kind: 'service', value: 'Telnet' },
    answerText: 'Telnet',
    explanation: 'Telnet 해설',
  },
]

function renderRunner(renderComplete = vi.fn((results: boolean[]) => <p>결과 {results.join(',')}</p>)) {
  render(<DrillRunner items={items} renderComplete={renderComplete} title="반복 연습 테스트" />)
  return { renderComplete, input: () => screen.getByRole('textbox', { name: '답' }) }
}

describe('DrillRunner', () => {
  it('제목·진행·문제문을 보이고, 입력 칸에 초점을 준다', () => {
    const { input } = renderRunner()

    expect(screen.getByRole('heading', { level: 1, name: '반복 연습 테스트' })).toBeInTheDocument()
    expect(screen.getByText('1 / 3')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('호스트 주소가 192.0.2.77/26일 때')
    // 문제문의 주소는 고정폭 글꼴로 그린다.
    expect(screen.getByText('192.0.2.77/26').tagName).toBe('CODE')
    expect(input()).toHaveFocus()
    expect(screen.getByRole('button', { name: '제출' })).toBeInTheDocument()
  })

  // 노트의 답 칸은 「답:」 뒤의 밑줄이다. 답의 꼴은 문제문이 말하므로 밑줄 위에 안내 글을 쓰지 않는다.
  it('답의 꼴에 맞는 모바일 키보드를 쓰고, 노트의 밑줄 칸에는 자리표시자를 두지 않는다', async () => {
    const user = userEvent.setup()
    const { input } = renderRunner()

    expect(input().closest('.notebook')).toBeInTheDocument()
    expect(input()).toHaveAttribute('inputmode', 'decimal')
    expect(input()).not.toHaveAttribute('placeholder')
    await user.type(input(), '192.0.2.64{Enter}{Enter}')
    expect(input()).toHaveAttribute('inputmode', 'numeric')
    expect(input()).not.toHaveAttribute('placeholder')
    await user.type(input(), '22{Enter}{Enter}')
    expect(input()).toHaveAttribute('inputmode', 'text')
    expect(input()).not.toHaveAttribute('placeholder')
  })

  it('맞히면 정오·정답·해설을 보이고, 같은 자리의 버튼이 다음 문제가 된다', async () => {
    const user = userEvent.setup()
    const { input } = renderRunner()

    await user.type(input(), '192.0.2.64')
    await user.click(screen.getByRole('button', { name: '제출' }))

    expect(screen.getByText('맞혔습니다')).toBeInTheDocument()
    expect(screen.getByText('192.0.2.64', { selector: '[data-testid="drill-answer"]' })).toBeInTheDocument()
    expect(screen.getByText('네트워크 주소 해설')).toBeInTheDocument()
    expect(input()).toHaveAttribute('readonly')
    expect(input()).toHaveClass('border-green-500/60')
    expect(screen.queryByRole('button', { name: '제출' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '다음 문제' })).toBeInTheDocument()
    expect(screen.getByText('1 / 3')).toBeInTheDocument()
    // 버튼을 눌러도 초점은 입력 칸으로 돌아온다. 그래야 다음 Enter가 다음 문제가 된다.
    expect(input()).toHaveFocus()
  })

  it('틀리면 틀렸다고 알리고 정답을 보인다', async () => {
    const user = userEvent.setup()
    const { input } = renderRunner()

    await user.type(input(), '192.0.2.65{Enter}')

    expect(screen.getByText('틀렸습니다')).toBeInTheDocument()
    expect(screen.getByText('192.0.2.64', { selector: '[data-testid="drill-answer"]' })).toBeInTheDocument()
    expect(input()).toHaveClass('border-red-500/60')
  })

  it('형식이 틀린 입력은 안내만 보이고 채점도 진행도 하지 않는다', async () => {
    const user = userEvent.setup()
    const { input, renderComplete } = renderRunner()

    await user.type(input(), '192.0.2{Enter}')

    const hint = screen.getByText('점으로 나눈 0~255 숫자 네 개로 입력하세요.')
    expect(hint.className).not.toMatch(/red/)
    expect(screen.queryByText('맞혔습니다')).not.toBeInTheDocument()
    expect(screen.queryByText('틀렸습니다')).not.toBeInTheDocument()
    expect(screen.getByText('1 / 3')).toBeInTheDocument()
    expect(input()).not.toHaveAttribute('readonly')
    expect(screen.getByRole('button', { name: '제출' })).toBeInTheDocument()

    // 고쳐 넣은 답은 그대로 채점된다. 형식 오류는 결과에 남지 않는다.
    await user.clear(input())
    expect(screen.queryByText('점으로 나눈 0~255 숫자 네 개로 입력하세요.')).not.toBeInTheDocument()
    await user.type(input(), '192.0.2.64{Enter}')
    expect(screen.getByText('맞혔습니다')).toBeInTheDocument()

    await user.keyboard('{Enter}')
    await user.type(input(), '스물둘{Enter}')
    expect(screen.getByText('숫자로 입력하세요.')).toBeInTheDocument()
    expect(screen.getByText('2 / 3')).toBeInTheDocument()
    await user.clear(input())
    await user.type(input(), '22{Enter}{Enter}')
    await user.type(input(), '   {Enter}')
    expect(screen.getByText('서비스 이름을 입력하세요.')).toBeInTheDocument()
    expect(screen.getByText('3 / 3')).toBeInTheDocument()
    await user.type(input(), 'ssh{Enter}{Enter}')

    expect(renderComplete).toHaveBeenLastCalledWith([true, true, false])
  })

  it('누르고 있는 Enter의 자동 반복은 무시한다 — 떼었다 다시 눌러야 다음 문제다', async () => {
    const user = userEvent.setup()
    const { input } = renderRunner()

    await user.type(input(), '192.0.2.64')
    // 누른 채로 둔다. 첫 keydown 뒤로 자동 반복 keydown이 네 번 더 온다.
    await user.keyboard('{Enter>5}')
    expect(screen.getByText('맞혔습니다')).toBeInTheDocument()
    expect(screen.getByText('1 / 3')).toBeInTheDocument()
    expect(screen.getByTestId('drill-answer')).toHaveTextContent('192.0.2.64')

    await user.keyboard('{/Enter}')
    expect(screen.getByText('1 / 3')).toBeInTheDocument()

    await user.keyboard('{Enter}')
    expect(screen.getByText('2 / 3')).toBeInTheDocument()
    expect(screen.queryByText('맞혔습니다')).not.toBeInTheDocument()
    expect(input()).toHaveFocus()
  })

  it('형식 오류에서 누르고 있는 Enter도 그 문항에 머문다', async () => {
    const user = userEvent.setup()
    const { input } = renderRunner()

    await user.type(input(), '19 2.0.2.64')
    await user.keyboard('{Enter>5}')
    expect(screen.getByRole('status')).toHaveTextContent('점으로 나눈 0~255 숫자 네 개로 입력하세요.')
    expect(screen.getByText('1 / 3')).toBeInTheDocument()
    expect(screen.queryByText('맞혔습니다')).not.toBeInTheDocument()
    expect(screen.queryByText('틀렸습니다')).not.toBeInTheDocument()
  })

  it('Enter는 제출에서 한 번, 다음 문제에서 한 번만 움직인다', async () => {
    const user = userEvent.setup()
    const { input } = renderRunner()

    await user.type(input(), '192.0.2.64')
    await user.keyboard('{Enter}')
    // 제출만 하고 넘어가지 않는다.
    expect(screen.getByText('맞혔습니다')).toBeInTheDocument()
    expect(screen.getByText('1 / 3')).toBeInTheDocument()

    await user.keyboard('{Enter}')
    // 정확히 한 칸 넘어가고, 다음 문항은 아직 제출 전이다.
    expect(screen.getByText('2 / 3')).toBeInTheDocument()
    expect(screen.queryByText('맞혔습니다')).not.toBeInTheDocument()
    expect(input()).toHaveValue('')
    expect(input()).not.toHaveAttribute('readonly')
    expect(input()).toHaveFocus()
    expect(screen.getByRole('button', { name: '제출' })).toBeInTheDocument()
  })

  it('버튼으로도 같은 단계를 밟는다', async () => {
    const user = userEvent.setup()
    const { input } = renderRunner()

    await user.type(input(), '192.0.2.64')
    await user.click(screen.getByRole('button', { name: '제출' }))
    await user.click(screen.getByRole('button', { name: '다음 문제' }))

    expect(screen.getByText('2 / 3')).toBeInTheDocument()
    expect(input()).toHaveFocus()
  })

  it('마지막 문항의 버튼은 결과 보기이고, 끝나면 문항마다의 정오를 넘긴다', async () => {
    const user = userEvent.setup()
    const { input, renderComplete } = renderRunner()

    await user.type(input(), '192.0.2.64{Enter}{Enter}')
    await user.type(input(), '23{Enter}{Enter}')
    await user.type(input(), ' telnet {Enter}')
    expect(screen.getByRole('button', { name: '결과 보기' })).toBeInTheDocument()
    await user.keyboard('{Enter}')

    expect(renderComplete).toHaveBeenLastCalledWith([true, false, true])
    expect(screen.getByText('결과 true,false,true')).toBeInTheDocument()
  })
})
