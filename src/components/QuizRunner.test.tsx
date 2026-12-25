import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { renderWithSubject } from '../test/subject'
import type { Question } from '../types/content'
import { QuizRunner } from './QuizRunner'

const testQuestions: Question[] = [
  {
    id: 'q001',
    topicId: 'first-topic',
    conceptId: 'first-topic.first',
    prompt: '첫 번째 질문',
    choices: ['첫 번째 정답', '오답 보기 1', '오답 보기 2', '오답 보기 3'],
    answerIndex: 0,
    explanation: '첫 번째 해설',
  },
  {
    id: 'q002',
    topicId: 'second-topic',
    conceptId: 'second-topic.second',
    prompt: '두 번째 질문',
    choices: ['오답 보기 A', '두 번째 정답', '오답 보기 B', '오답 보기 C'],
    answerIndex: 1,
    explanation: '두 번째 해설',
  },
]

function renderRunner(
  renderComplete = vi.fn(() => <section>완료</section>),
  review: Record<string, true> = {},
) {
  const setInReview = vi.fn()
  const result = renderWithSubject(
    <MemoryRouter>
      <QuizRunner
        answer={vi.fn()}
        questions={testQuestions}
        renderComplete={renderComplete}
        review={review}
        setInReview={setInReview}
        title="사용자 지정 제목"
      />
    </MemoryRouter>,
  )

  return { ...result, renderComplete, setInReview }
}

describe('QuizRunner', () => {
  it('title을 제목으로 렌더한다', () => {
    renderRunner()

    expect(screen.getByRole('heading', { level: 1, name: '사용자 지정 제목' })).toBeInTheDocument()
  })

  it('보기를 번호 목록으로 표시하고 채점하면 정답 번호에 동그라미를 친다', async () => {
    const user = userEvent.setup()
    renderRunner()

    const list = screen.getByRole('list')
    expect(list.tagName).toBe('OL')
    expect(within(list).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      '첫 번째 정답', '오답 보기 1', '오답 보기 2', '오답 보기 3',
    ])
    expect(list).toHaveClass('list-decimal', 'space-y-3')
    expect(list).not.toHaveClass('grid')
    expect(list).not.toHaveClass('grid-cols-2')
    for (const button of within(list).getAllByRole('button')) {
      expect(button).toHaveClass('text-left')
      expect(button).not.toHaveClass('text-center')
    }
    expect(list.querySelector('.quiz-choice-correct-mark')).toBeNull()

    await user.click(within(list).getByRole('button', { name: '오답 보기 1' }))

    const correct = within(list).getByRole('button', { name: '첫 번째 정답' })
    const marks = list.querySelectorAll('.quiz-choice-correct-mark')
    expect(marks).toHaveLength(1)
    expect(correct).toContainElement(marks[0] as HTMLElement)
    expect(marks[0]).toHaveAttribute('aria-hidden', 'true')
    expect(marks[0]).toBeEmptyDOMElement()
    expect(within(list).queryByText('정답')).toBeNull()
    expect(correct).toHaveAttribute('data-grade', 'correct')
    expect(within(list).getByRole('button', { name: '오답 보기 1' })).toHaveAttribute('data-grade', 'incorrect')
  })

  // 안내 문구는 보기 목록 다음에, 해설보다 먼저 둔다. 정답 단추는 안내 문구를 설명으로 참조한다.
  it('채점하면 다음 문제 안내 문구를 보기 목록과 해설 사이에 둔다', async () => {
    const user = userEvent.setup()
    renderRunner()

    expect(screen.queryByText('정답을 한 번 더 누르면 다음 문제로 넘어갑니다')).toBeNull()
    await user.click(screen.getByRole('button', { name: '오답 보기 2' }))

    const correct = screen.getByRole('button', { name: '첫 번째 정답' })
    const instruction = screen.getByText('정답을 한 번 더 누르면 다음 문제로 넘어갑니다')
    const explanation = screen.getByText('첫 번째 해설')
    const response = explanation.closest('.quiz-book-response')
    expect(screen.getByRole('list')).not.toContainElement(instruction)
    expect(response?.firstElementChild).toContainElement(instruction)
    expect(response?.firstElementChild?.nextElementSibling).toBe(explanation)
    expect(correct).toHaveAttribute('aria-describedby', instruction.id)
  })

  it('마지막 문항에서는 결과 안내 문구를 보기 목록과 해설 사이에 둔다', async () => {
    const user = userEvent.setup()
    renderRunner()

    await user.click(screen.getByRole('button', { name: '첫 번째 정답' }))
    await user.click(screen.getByRole('button', { name: '첫 번째 정답' }))
    await user.click(screen.getByRole('button', { name: '오답 보기 A' }))

    const correct = screen.getByRole('button', { name: '두 번째 정답' })
    const instruction = screen.getByText('정답을 한 번 더 누르면 결과를 봅니다')
    const response = screen.getByText('두 번째 해설').closest('.quiz-book-response')
    expect(screen.getByRole('list')).not.toContainElement(instruction)
    expect(response?.firstElementChild).toContainElement(instruction)
    expect(correct).toHaveAttribute('aria-describedby', instruction.id)
  })

  it('완료 화면에 맞힌 개수와 총 개수를 전달한다', async () => {
    const user = userEvent.setup()
    const { renderComplete } = renderRunner()

    await user.click(screen.getByRole('button', { name: '첫 번째 정답' }))
    await user.click(screen.getByRole('button', { name: '첫 번째 정답' }))
    await user.click(screen.getByRole('button', { name: '오답 보기 A' }))
    await user.click(screen.getByRole('button', { name: '두 번째 정답' }))

    expect(renderComplete).toHaveBeenLastCalledWith(1, 2)
    expect(screen.getByText('완료')).toBeInTheDocument()
  })

  it('개념 보기 토글을 두지 않고 개념 본문도 펼치지 않는다', async () => {
    const user = userEvent.setup()
    renderRunner()

    expect(screen.queryByRole('button', { name: '개념 보기' })).toBeNull()
    await user.click(screen.getByRole('button', { name: '오답 보기 1' }))
    expect(screen.queryByRole('button', { name: '개념 보기' })).toBeNull()
    expect(screen.queryByRole('heading', { name: '첫 번째 주제' })).toBeNull()
    expect(screen.queryByText('첫 번째 개념 본문')).toBeNull()
  })

  it('개념 화면으로 나가는 링크를 두지 않는다', async () => {
    const user = userEvent.setup()
    renderRunner()

    await user.click(screen.getByRole('button', { name: '첫 번째 정답' }))

    expect(screen.queryByRole('link', { name: '근거 개념으로 돌아가기' })).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })

  describe('복습에 넣기', () => {
    // 답을 고르기 전부터 제목 오른쪽에 보이고 키보드로도 누를 수 있다. 채점해도 같은 단추가 그 자리에 남고,
    // 채점은 복습 목록을 넣지도 빼지도 않는다 (ADR-032).
    it('답을 고르기 전부터 보이고, 채점 전후에 같은 단추로 넣고 뺀다', async () => {
      const user = userEvent.setup()
      const { renderComplete, rerender, setInReview } = renderRunner()

      const toggle = screen.getByRole('button', { name: '복습에 넣기' })
      const heading = screen.getByRole('heading', { level: 1, name: '사용자 지정 제목' })
      expect(heading.nextElementSibling).toBe(toggle)
      expect(toggle).toHaveAttribute('aria-pressed', 'false')
      expect(toggle).not.toHaveAttribute('aria-hidden')
      expect(toggle).not.toHaveAttribute('tabindex')
      expect(toggle).not.toHaveClass('invisible')
      const toggleClassName = toggle.className

      await user.tab()
      expect(toggle).toHaveFocus()
      await user.keyboard('{Enter}')
      expect(setInReview).toHaveBeenLastCalledWith('q001', true)
      expect(screen.queryByText('첫 번째 해설')).toBeNull()

      rerender(
        <MemoryRouter>
          <QuizRunner
            answer={vi.fn()}
            questions={testQuestions}
            renderComplete={renderComplete}
            review={{ q001: true }}
            setInReview={setInReview}
            title="사용자 지정 제목"
          />
        </MemoryRouter>,
      )
      expect(toggle).toHaveAttribute('aria-pressed', 'true')

      await user.click(screen.getByRole('button', { name: '오답 보기 1' }))
      expect(screen.getByRole('button', { name: '복습에 넣기' })).toBe(toggle)
      expect(toggle.className).toBe(toggleClassName)
      expect(toggle).toHaveAttribute('aria-pressed', 'true')
      expect(setInReview).toHaveBeenCalledTimes(1)

      await user.click(toggle)
      expect(setInReview).toHaveBeenLastCalledWith('q001', false)
    })

    // 틀렸다고 저절로 넣지 않는다. 무엇을 복습할지는 해설을 읽은 학습자가 정한다 (ADR-032).
    it('틀려도 눌리지 않은 채로 나온다', async () => {
      const user = userEvent.setup()
      const { setInReview } = renderRunner()

      await user.click(screen.getByRole('button', { name: '오답 보기 1' }))

      expect(screen.getByRole('button', { name: '복습에 넣기' })).toHaveAttribute('aria-pressed', 'false')
      expect(setInReview).not.toHaveBeenCalled()
    })

    it('누르면 그 문항을 복습 목록에 넣는다', async () => {
      const user = userEvent.setup()
      const { setInReview } = renderRunner()

      await user.click(screen.getByRole('button', { name: '첫 번째 정답' }))
      const toggle = screen.getByRole('button', { name: '복습에 넣기' })
      // 해설 아래가 아니라 책 머리의 제목 바로 오른쪽에 놓인다.
      const heading = screen.getByRole('heading', { level: 1, name: '사용자 지정 제목' })
      expect(heading.nextElementSibling).toBe(toggle)
      expect(toggle.closest('header')).not.toBeNull()
      expect(toggle.closest('.quiz-book-response')).toBeNull()
      await user.click(toggle)

      expect(setInReview).toHaveBeenCalledWith('q001', true)
    })

    // 라벨은 켜져 있어도 그대로다. 상태는 체크 표시와 aria-pressed가 전한다.
    it('복습 목록에 든 문항은 같은 라벨로 눌린 채 나오고, 누르면 뺀다', async () => {
      const user = userEvent.setup()
      const { setInReview } = renderRunner(undefined, { q001: true })

      expect(screen.getByRole('button', { name: '복습에 넣기' })).toHaveAttribute('aria-pressed', 'true')
      await user.click(screen.getByRole('button', { name: '첫 번째 정답' }))
      const toggle = screen.getByRole('button', { name: '복습에 넣기' })
      expect(toggle).toHaveAttribute('aria-pressed', 'true')
      // 맞혔다고 저절로 빠지지 않는다 (ADR-032).
      expect(setInReview).not.toHaveBeenCalled()

      await user.click(toggle)

      expect(setInReview).toHaveBeenCalledWith('q001', false)
    })

    it('문항마다 그 문항의 복습 여부를 보여준다', async () => {
      const user = userEvent.setup()
      renderRunner(undefined, { q002: true })

      await user.click(screen.getByRole('button', { name: '첫 번째 정답' }))
      expect(screen.getByRole('button', { name: '복습에 넣기' })).toHaveAttribute('aria-pressed', 'false')

      await user.click(screen.getByRole('button', { name: '첫 번째 정답' }))
      expect(screen.getByRole('button', { name: '복습에 넣기' })).toHaveAttribute('aria-pressed', 'true')
      await user.click(screen.getByRole('button', { name: '두 번째 정답' }))
      expect(screen.getByRole('button', { name: '복습에 넣기' })).toHaveAttribute('aria-pressed', 'true')
    })

    it('되돌아간 문항에서도 복습에 넣을 수 있다', async () => {
      const user = userEvent.setup()
      const { setInReview } = renderRunner()

      await user.click(screen.getByRole('button', { name: '첫 번째 정답' }))
      await user.click(screen.getByRole('button', { name: '첫 번째 정답' }))
      await user.click(screen.getByRole('button', { name: '이전 문제' }))
      await user.click(screen.getByRole('button', { name: '복습에 넣기' }))

      expect(setInReview).toHaveBeenCalledWith('q001', true)
    })
  })

  // AWS 데이터에는 예/아니요 문항이 없으므로 픽스처로 본다.
  describe('예/아니요 문항', () => {
    const yesQuestion: Question = {
      id: 'yn-yes',
      format: 'yes-no',
      topicId: 'first-topic',
      conceptId: 'first-topic.first',
      prompt: '예가 정답인 질문',
      answer: true,
      explanation: '예 해설',
    }

    const noQuestion: Question = {
      id: 'yn-no',
      format: 'yes-no',
      topicId: 'second-topic',
      conceptId: 'second-topic.second',
      prompt: '아니요가 정답인 질문',
      answer: false,
      explanation: '아니요 해설',
    }

    function renderYesNo(questions: Question[]) {
      const answer = vi.fn()
      const renderComplete = vi.fn(() => <section>완료</section>)
      renderWithSubject(
        <MemoryRouter>
          <QuizRunner
            answer={answer}
            questions={questions}
            renderComplete={renderComplete}
            review={{}}
            setInReview={vi.fn()}
            title="확인 문제"
          />
        </MemoryRouter>,
      )
      return { answer, renderComplete }
    }

    function choiceButtons() {
      return screen.getAllByRole('button').filter((button) => button.classList.contains('quiz-choice'))
    }

    it('보기 버튼은 예·아니요 둘뿐이고 그 순서로 세로 번호 목록에 놓인다', () => {
      renderYesNo([yesQuestion])

      expect(choiceButtons().map((button) => button.textContent)).toEqual(['예', '아니요'])
      const group = screen.getByRole('list')
      expect(group.tagName).toBe('OL')
      expect(within(group).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['예', '아니요'])
      expect(group).toHaveClass('list-decimal', 'space-y-3')
      expect(group).not.toHaveClass('grid')
      expect(group).not.toHaveClass('grid-cols-2')
    })

    it('4지선다와 같은 줄 모양으로 버튼 글자를 왼쪽 정렬한다', () => {
      renderYesNo([yesQuestion])

      for (const name of ['예', '아니요']) {
        const button = screen.getByRole('button', { name })
        expect(button).toHaveClass('quiz-choice', 'text-left')
        expect(button).not.toHaveClass('text-center')
      }
    })

    it('예가 정답인 문항에서 예를 고르면 맞힌 것으로 채점하고 해설을 보인다', async () => {
      const user = userEvent.setup()
      const { answer } = renderYesNo([yesQuestion])

      await user.click(screen.getByRole('button', { name: '예' }))

      expect(answer).toHaveBeenCalledWith('yn-yes', true)
      expect(screen.getByText('예 해설')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '예' })).toHaveAttribute('data-grade', 'correct')
    })

    it('예가 정답인 문항에서 아니요를 고르면 아니요가 오답, 예가 정답으로 표시된다', async () => {
      const user = userEvent.setup()
      const { answer } = renderYesNo([yesQuestion])

      await user.click(screen.getByRole('button', { name: '아니요' }))

      expect(answer).toHaveBeenCalledWith('yn-yes', false)
      expect(screen.getByRole('button', { name: '아니요' })).toHaveAttribute('data-grade', 'incorrect')
      expect(screen.getByRole('button', { name: '아니요' })).toBeDisabled()
      expect(screen.getByRole('button', { name: '예' })).toHaveAttribute('data-grade', 'correct')
      expect(screen.getByRole('button', { name: '예' })).toBeEnabled()
    })

    it('아니요가 정답인 문항에서는 아니요가 정답이다', async () => {
      const user = userEvent.setup()
      const { answer } = renderYesNo([noQuestion])

      await user.click(screen.getByRole('button', { name: '아니요' }))

      expect(answer).toHaveBeenCalledWith('yn-no', true)
      expect(screen.getByRole('button', { name: '아니요' })).toHaveAttribute('data-grade', 'correct')
      expect(screen.getByRole('button', { name: '예' })).toBeDisabled()
    })

    it('정답 버튼을 다시 누르면 채점 없이 다음 문항으로 넘어간다', async () => {
      const user = userEvent.setup()
      const { answer } = renderYesNo([yesQuestion, noQuestion])

      await user.click(screen.getByRole('button', { name: '아니요' }))
      expect(screen.getByRole('button', { name: '아니요' })).toBeDisabled()
      await user.click(screen.getByRole('button', { name: '예' }))

      expect(answer).toHaveBeenCalledTimes(1)
      expect(screen.getByText('2 / 2')).toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 2, name: '아니요가 정답인 질문' })).toBeInTheDocument()
      expect(screen.queryByText('예 해설')).toBeNull()
    })

    it('4지선다와 섞인 세트도 문항마다 자기 형식으로 그리고 끝까지 푼다', async () => {
      const user = userEvent.setup()
      const { renderComplete } = renderYesNo([testQuestions[0], yesQuestion, noQuestion])

      const choiceGroup = screen.getByRole('list')
      expect(choiceButtons()).toHaveLength(4)
      expect(choiceGroup).toHaveClass('space-y-3')
      expect(choiceGroup).not.toHaveClass('grid-cols-2')
      expect(screen.getByRole('button', { name: '첫 번째 정답' })).toHaveClass('text-left')

      await user.click(screen.getByRole('button', { name: '첫 번째 정답' }))
      await user.click(screen.getByRole('button', { name: '첫 번째 정답' }))
      expect(choiceButtons().map((button) => button.textContent)).toEqual(['예', '아니요'])
      expect(screen.getByRole('list')).toHaveClass('space-y-3')
      expect(screen.getByRole('list')).not.toHaveClass('grid-cols-2')
      expect(screen.getByRole('button', { name: '예' })).toHaveClass('text-left')

      await user.click(screen.getByRole('button', { name: '아니요' }))
      await user.click(screen.getByRole('button', { name: '예' }))
      await user.click(screen.getByRole('button', { name: '아니요' }))
      await user.click(screen.getByRole('button', { name: '아니요' }))

      expect(renderComplete).toHaveBeenLastCalledWith(2, 3)
      expect(screen.getByText('완료')).toBeInTheDocument()
    })

    it('이전 문제로 돌아가면 예/아니요 문항의 고른 상태와 해설이 남아 있다', async () => {
      const user = userEvent.setup()
      const { answer } = renderYesNo([yesQuestion, noQuestion])

      await user.click(screen.getByRole('button', { name: '아니요' }))
      await user.click(screen.getByRole('button', { name: '예' }))
      await user.click(screen.getByRole('button', { name: '이전 문제' }))

      expect(screen.getByText('1 / 2')).toBeInTheDocument()
      expect(screen.getByText('예 해설')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '아니요' })).toHaveAttribute('data-grade', 'incorrect')
      expect(screen.getByRole('button', { name: '아니요' })).toBeDisabled()
      expect(screen.getByRole('button', { name: '예' })).toHaveAttribute('data-grade', 'correct')
      expect(answer).toHaveBeenCalledTimes(1)
    })
  })
})
