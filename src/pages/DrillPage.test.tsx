import { screen } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { networkSubject } from '../data/network'
import portDrill from '../data/network/port-drill.json'
import { renderWithSubject } from '../test/subject'
import { DrillPage } from './DrillPage'

function mulberry32(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

function renderDrill(kind: string, seed = 1) {
  return renderWithSubject(
    <MemoryRouter initialEntries={[`/network/drill/${kind}`]}>
      <Routes>
        <Route element={<DrillPage rng={mulberry32(seed)} />} path="/network/drill/:kind" />
      </Routes>
    </MemoryRouter>,
    networkSubject,
  )
}

const input = () => screen.getByRole('textbox', { name: '답' })
const prompt = () => screen.getByRole('heading', { level: 2 }).textContent ?? ''

// 포트 문항의 답을 데이터에서 찾는다.
function portAnswer(text: string, correct: boolean): string {
  const byService = portDrill.find((entry) => entry.servicePrompt === text)
  if (byService) return correct ? String(byService.port) : '1'
  const byPort = portDrill.find((entry) => entry.portPrompt === text)
  if (byPort) return correct ? byPort.service : 'WRONG'
  throw new Error(`데이터에 없는 문제문: ${text}`)
}

// IP 문항은 형식만 맞는 틀린 답을 넣는다. 문서용 주소·마스크·호스트 수 어느 것도 0.0.0.0이나 0일 수 없다.
function wrongIpAnswer(): string {
  return input().getAttribute('inputmode') === 'numeric' ? '0' : '0.0.0.0'
}

// 회차 하나를 풀고, 문항마다의 문제문을 돌려준다. 정답 여부는 문항 번호로 정한다.
async function playPortRound(user: UserEvent, total: number, correctAt: (index: number) => boolean) {
  const prompts: string[] = []
  for (let index = 0; index < total; index += 1) {
    expect(screen.getByText(`${index + 1} / ${total}`)).toBeInTheDocument()
    const text = prompt()
    prompts.push(text)
    await user.type(input(), `${portAnswer(text, correctAt(index))}{Enter}{Enter}`)
  }
  return prompts
}

async function playIpRoundWrong(user: UserEvent, total: number) {
  const prompts: string[] = []
  for (let index = 0; index < total; index += 1) {
    prompts.push(prompt())
    await user.type(input(), `${wrongIpAnswer()}{Enter}{Enter}`)
  }
  return prompts
}

// 회차마다 답을 한 글자씩 입력해 혼자 돌려도 테스트 하나가 1~3초 걸린다. 전체 테스트(1만 2천여 개)와 함께 돌면
// 기본 한도 5초를 넘겨 시간 초과로 실패하던 적이 있어 한도를 넉넉히 둔다.
const DRILL_ROUND_TIMEOUT = 15_000

describe('DrillPage', () => {
  it('오답이 3개 → 1개 → 0개로 줄고, 완료 화면마다 방금 끝난 회차의 점수만 보인다', async () => {
    const user = userEvent.setup()
    renderDrill('ports')

    expect(screen.getByRole('heading', { level: 1, name: '포트 번호' })).toBeInTheDocument()
    const first = await playPortRound(user, 10, (index) => index >= 3)
    expect(screen.getByRole('heading', { level: 1, name: '포트 번호 완료' })).toBeInTheDocument()
    expect(screen.getByText('맞힌 개수 7 / 10')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '새 세트' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '주제 목록으로' })).toHaveAttribute('href', '/network')

    // 2회차: 1회차에서 틀린 세 문항 그대로(같은 방향), 순서만 섞는다.
    await user.click(screen.getByRole('button', { name: '틀린 문제 다시 풀기 (3)' }))
    expect(screen.getByRole('heading', { level: 1, name: '틀린 문제 다시 풀기' })).toBeInTheDocument()
    const second = await playPortRound(user, 3, (index) => index !== 0)
    expect([...second].sort()).toEqual(first.slice(0, 3).sort())
    expect(screen.getByText('맞힌 개수 2 / 3')).toBeInTheDocument()
    expect(screen.queryByText(/7 \/ 10/)).not.toBeInTheDocument()

    // 3회차: 2회차에서 틀린 한 문항.
    await user.click(screen.getByRole('button', { name: '틀린 문제 다시 풀기 (1)' }))
    const third = await playPortRound(user, 1, () => true)
    expect(third).toEqual([second[0]])
    expect(screen.getByText('맞힌 개수 1 / 1')).toBeInTheDocument()
    expect(screen.queryByText(/2 \/ 3/)).not.toBeInTheDocument()

    // 오답이 없으면 새 세트와 주제 목록으로만 남는다.
    expect(screen.queryByRole('button', { name: /틀린 문제 다시 풀기/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '새 세트' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '주제 목록으로' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '새 세트' }))
    expect(screen.getByRole('heading', { level: 1, name: '포트 번호' })).toBeInTheDocument()
    expect(screen.getByText('1 / 10')).toBeInTheDocument()
  }, DRILL_ROUND_TIMEOUT)

  it('틀린 문제가 있으면 다시 풀기가 주 출구이고, 없으면 새 세트가 주 출구다', async () => {
    const user = userEvent.setup()
    renderDrill('ports')

    await playPortRound(user, 10, (index) => index !== 0)
    expect(screen.getByRole('button', { name: '틀린 문제 다시 풀기 (1)' })).toHaveClass('bg-neutral-100')
    expect(screen.getByRole('button', { name: '새 세트' })).not.toHaveClass('bg-neutral-100')

    await user.click(screen.getByRole('button', { name: '틀린 문제 다시 풀기 (1)' }))
    await playPortRound(user, 1, () => true)
    expect(screen.getByRole('button', { name: '새 세트' })).toHaveClass('bg-neutral-100')
  }, DRILL_ROUND_TIMEOUT)

  it('IP 다시 풀기는 주소와 접두사 길이를 바꾸지 않는다', async () => {
    const user = userEvent.setup()
    renderDrill('ip', 3)

    expect(screen.getByRole('heading', { level: 1, name: 'IP 계산' })).toBeInTheDocument()
    const first = await playIpRoundWrong(user, 10)
    expect(screen.getByText('맞힌 개수 0 / 10')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '틀린 문제 다시 풀기 (10)' }))
    const retry = await playIpRoundWrong(user, 10)
    expect([...retry].sort()).toEqual([...first].sort())
  }, DRILL_ROUND_TIMEOUT)

  it('IP 새 세트는 숫자를 새로 뽑는다', async () => {
    const user = userEvent.setup()
    renderDrill('ip', 5)

    const first = await playIpRoundWrong(user, 10)
    await user.click(screen.getByRole('button', { name: '새 세트' }))
    const next = await playIpRoundWrong(user, 10)
    expect([...next].sort()).not.toEqual([...first].sort())
  }, DRILL_ROUND_TIMEOUT)
})
