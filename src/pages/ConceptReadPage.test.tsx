import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { MemoryRouter, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { azureSubject } from '../data/azure'
import { SubjectContext } from '../hooks/useSubject'
import { renderWithSubject } from '../test/subject'
import type { Question, Topic } from '../types/content'
import { ConceptReadPage } from './ConceptReadPage'

const testTopics: Topic[] = [
  {
    id: 'storage-topic',
    title: '스토리지 주제',
    importance: 3,
    sourcePages: [8, 9],
    concepts: [
      {
        id: 'storage-topic.classes',
        name: '스토리지 클래스',
        summary: '접근 방식에 맞는 저장소를 선택한다.',
        paragraphs: ['첫 번째 설명이다.', '항목 1\n항목 2'],
      },
      {
        id: 'storage-topic.object-lock',
        name: '객체 잠금',
        summary: '**규정 준수 모드**는 루트 사용자도 막는다.',
        paragraphs: ['보존 모드는 **거버넌스 모드**와 **규정 준수 모드**로 나뉜다.'],
      },
    ],
  },
]

const navigationTestTopics: Topic[] = [
  {
    id: 'first-topic',
    title: '첫 번째 주제',
    importance: 3,
    sourcePages: [1, 1],
    concepts: [
      {
        id: 'first-topic.concept',
        name: '첫 번째 개념',
        summary: '첫 번째 요약',
        paragraphs: ['첫 번째 설명'],
      },
    ],
  },
  {
    id: 'middle-topic',
    title: '가운데 주제',
    importance: 2,
    sourcePages: [2, 2],
    concepts: [
      {
        id: 'middle-topic.concept',
        name: '가운데 개념',
        summary: '가운데 요약',
        paragraphs: ['가운데 설명'],
      },
    ],
  },
  {
    id: 'last-topic',
    title: '마지막 주제',
    importance: 0,
    sourcePages: [3, 3],
    concepts: [
      {
        id: 'last-topic.concept',
        name: '마지막 개념',
        summary: '마지막 요약',
        paragraphs: ['마지막 설명'],
      },
    ],
  },
]

// 이 화면은 문항의 topicId만 본다. 나머지 필드는 문항이 있다는 사실을 만들기 위한 값이다.
const questionFor = (topicId: string): Question => ({
  id: `q-${topicId}`,
  topicId,
  conceptId: `${topicId}.concept`,
  prompt: `${topicId} 질문`,
  choices: ['정답 보기', '오답 보기 1', '오답 보기 2', '오답 보기 3'],
  answerIndex: 0,
  explanation: `${topicId} 해설`,
})

const testQuestions: Question[] = [
  questionFor('storage-topic'),
  questionFor('first-topic'),
  questionFor('middle-topic'),
  questionFor('last-topic'),
]

// Layout처럼 머리에 책갈피 자리를 두고 그 자리를 화면에 넘긴다. 노트 책갈피는 그 자리에 붙는다.
function BookmarkSlot() {
  const [slot, setSlot] = useState<HTMLDivElement | null>(null)
  return (
    <>
      <header><div ref={setSlot} /></header>
      <Outlet context={slot} />
    </>
  )
}

function renderPage(
  path: string,
  markRead = vi.fn(),
  topics = testTopics,
  questions = testQuestions,
) {
  const result = renderWithSubject(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<BookmarkSlot />}>
          <Route
            path="/topic/:topicId"
            element={<ConceptReadPage markRead={markRead} questions={questions} topics={topics} />}
          />
        </Route>
      </Routes>
    </MemoryRouter>,
  )

  return { ...result, markRead }
}

const bookmarks = () => screen.getByRole('navigation', { name: '노트 책갈피' })

afterEach(() => {
  vi.restoreAllMocks()
})

describe('ConceptReadPage', () => {
  it.each(['/topic/storage-topic', '/topic/missing-topic'])(
    '%s의 최상위 section에 한글 단어와 긴 문자열 줄바꿈 클래스를 함께 적용한다',
    (path) => {
      const { container } = renderPage(path)

      expect(container.querySelector('section')).toHaveClass('break-keep', 'break-anywhere')
    },
  )

  it('주어진 주제의 개념 이름, 요약, 본문을 렌더한다', () => {
    renderPage('/topic/storage-topic')

    expect(screen.getByRole('heading', { name: '스토리지 클래스' })).toBeInTheDocument()
    expect(screen.getByText('접근 방식에 맞는 저장소를 선택한다.')).toBeInTheDocument()
    expect(screen.getByText('첫 번째 설명이다.')).toBeInTheDocument()
    expect(screen.getByText(/항목 1\s+항목 2/)).toHaveClass('whitespace-pre-line')
  })

  // 노트 제목은 크게 써서 좁은 쪽에서 줄이 바뀐다. 가운뎃점으로 이은 영문 이름이 낱말 가운데에서 끊기지 않게 한다.
  // jsdom의 접근 가능한 이름 계산은 <wbr>마다 공백을 넣으므로 글자와 줄바꿈 자리를 따로 본다.
  it('가운뎃점으로 이은 제목은 점 뒤에 줄바꿈 자리를 둔다', () => {
    const topics: Topic[] = [{ ...navigationTestTopics[0], id: 'long-topic', title: 'IAM Identity Center·STS·Cognito' }]
    renderPage('/topic/long-topic', vi.fn(), topics, [])

    const title = screen.getByRole('heading', { level: 1 })
    expect(title).toHaveTextContent(/^IAM Identity Center·STS·Cognito$/)
    expect(title.innerHTML).toBe('IAM Identity Center·<wbr>STS·<wbr>Cognito')
  })

  it('존재하지 않는 주제에서는 안내 문구와 주제 목록 링크를 렌더한다', () => {
    renderPage('/topic/missing-topic')

    expect(screen.getByText('주제를 찾을 수 없습니다.')).toBeInTheDocument()
    const topicListLink = screen.getByRole('link', { name: '주제 목록으로 돌아가기' })
    expect(topicListLink).toHaveAttribute('href', '/aws')
    expect(topicListLink).toHaveClass('min-h-[44px]')
  })

  it('확인 문제 책갈피가 해당 주제의 퀴즈 경로를 가리키고 책 본문 밖, 머리의 책갈피 자리에 붙는다', () => {
    renderPage('/topic/storage-topic')

    const quizLink = within(bookmarks()).getByRole('link', { name: '확인 문제 풀기' })
    expect(quizLink).toHaveAttribute('href', '/aws/topic/storage-topic/quiz')
    expect(quizLink).toHaveClass('min-h-[44px]', 'min-w-[44px]')
    expect(bookmarks().closest('header')).not.toBeNull()
    expect(screen.getByRole('region', { name: '책 본문' })).not.toContainElement(bookmarks())
  })

  it('반복 연습이 없는 과목의 주제에는 연습 책갈피를 달지 않는다', () => {
    renderPage('/topic/storage-topic')

    expect(within(bookmarks()).queryByRole('link', { name: /연습하기/ })).toBeNull()
  })

  it('가운데 주제에서 이전·다음 섹션 책갈피와 확인 문제 책갈피를 렌더한다', () => {
    renderPage('/topic/middle-topic', vi.fn(), navigationTestTopics)

    expect(within(bookmarks()).getByRole('link', { name: '이전 섹션' })).toHaveAttribute('href', '/aws/topic/first-topic')
    expect(within(bookmarks()).getByRole('link', { name: '다음 섹션' })).toHaveAttribute('href', '/aws/topic/last-topic')
    expect(within(bookmarks()).getByRole('link', { name: '확인 문제 풀기' })).toHaveAttribute(
      'href',
      '/aws/topic/middle-topic/quiz',
    )
  })

  it('첫 주제에서 이전 섹션 책갈피 없이 다음 섹션 책갈피와 확인 문제 책갈피를 렌더한다', () => {
    renderPage('/topic/first-topic', vi.fn(), navigationTestTopics)

    expect(within(bookmarks()).queryByRole('link', { name: '이전 섹션' })).toBeNull()
    expect(within(bookmarks()).getByRole('link', { name: '다음 섹션' })).toHaveAttribute('href', '/aws/topic/middle-topic')
    expect(within(bookmarks()).getByRole('link', { name: '확인 문제 풀기' })).toHaveAttribute(
      'href',
      '/aws/topic/first-topic/quiz',
    )
  })

  it('마지막 주제에서 다음 섹션 책갈피 없이 이전 섹션 책갈피와 확인 문제 책갈피를 렌더한다', () => {
    renderPage('/topic/last-topic', vi.fn(), navigationTestTopics)

    expect(within(bookmarks()).getByRole('link', { name: '이전 섹션' })).toHaveAttribute('href', '/aws/topic/middle-topic')
    expect(within(bookmarks()).queryByRole('link', { name: '다음 섹션' })).toBeNull()
    expect(within(bookmarks()).getByRole('link', { name: '확인 문제 풀기' })).toHaveAttribute(
      'href',
      '/aws/topic/last-topic/quiz',
    )
  })

  it('본문과 요약의 키워드 표기를 굵고 밝은 강조로 렌더한다', () => {
    renderPage('/topic/storage-topic')

    const emphasized = screen.getAllByText('규정 준수 모드')

    expect(emphasized).toHaveLength(2)
    emphasized.forEach((node) => {
      expect(node.tagName).toBe('STRONG')
      expect(node).toHaveClass('font-semibold', 'text-neutral-100')
    })
    expect(screen.getByText('거버넌스 모드')).toHaveClass('font-semibold', 'text-neutral-100')
  })

  it('강조 표기 기호를 화면에 노출하지 않는다', () => {
    const { container } = renderPage('/topic/storage-topic')

    expect(container.textContent).not.toContain('**')
    expect(screen.getByText(/보존 모드는/)).toHaveTextContent('보존 모드는 거버넌스 모드와 규정 준수 모드로 나뉜다.')
  })

  it('화면 진입 시 해당 주제를 읽음 처리한다', () => {
    const { markRead } = renderPage('/topic/storage-topic')

    expect(markRead).toHaveBeenCalledOnce()
    expect(markRead).toHaveBeenCalledWith('storage-topic')
  })

  // 개념은 들어왔지만 문항이 아직 없는 주제가 있다. 주 액션을 확인 문제로 두면
  // 개념을 다 읽은 학습자가 "아직 확인 문제가 없습니다" 안내 화면에 갇힌다.
  describe('확인 문제가 없는 주제', () => {
    it('확인 문제 책갈피를 렌더하지 않는다', () => {
      renderPage('/topic/middle-topic', vi.fn(), navigationTestTopics, [])

      expect(screen.queryByRole('link', { name: '확인 문제 풀기' })).toBeNull()
    })

    // 갈 곳은 다음 섹션 책갈피가 이미 가리킨다. 같은 곳을 가리키는 책갈피를 하나 더 달지 않는다.
    it('다음 주제가 있으면 다음 섹션 책갈피만 남긴다', () => {
      renderPage('/topic/middle-topic', vi.fn(), navigationTestTopics, [])

      expect(screen.queryByRole('link', { name: '다음 주제 이어가기' })).toBeNull()
      expect(within(bookmarks()).getByRole('link', { name: '다음 섹션' })).toHaveAttribute('href', '/aws/topic/last-topic')
    })

    it('마지막 주제에서는 주제 목록으로 돌아가는 책갈피를 렌더한다', () => {
      renderPage('/topic/last-topic', vi.fn(), navigationTestTopics, [])

      const primaryAction = within(bookmarks()).getByRole('link', { name: '주제 목록으로 돌아가기' })
      expect(primaryAction).toHaveAttribute('href', '/aws')
      expect(primaryAction).toHaveClass('min-h-[44px]')
    })

    it('다른 주제의 문항을 이 주제의 확인 문제로 세지 않는다', () => {
      renderPage('/topic/middle-topic', vi.fn(), navigationTestTopics, [questionFor('first-topic')])

      expect(screen.queryByRole('link', { name: '확인 문제 풀기' })).toBeNull()
    })

    // 버튼이 조용히 다른 것으로 바뀌면 학습자는 확인 문제가 왜 없는지 알 수 없다.
    it('확인 문제가 준비 중이라고 알린다', () => {
      renderPage('/topic/middle-topic', vi.fn(), navigationTestTopics, [])

      expect(screen.getByText('이 주제의 확인 문제는 준비 중입니다.')).toBeInTheDocument()
    })

    it('문항이 있는 주제에는 그 안내를 넣지 않는다', () => {
      renderPage('/topic/middle-topic', vi.fn(), navigationTestTopics)

      expect(screen.queryByText('이 주제의 확인 문제는 준비 중입니다.')).toBeNull()
    })

    // 이전·다음 섹션 책갈피는 문항 유무와 무관하게 그대로 둔다. 문제 책갈피만 바뀐다.
    it('이전·다음 섹션 책갈피는 그대로 렌더한다', () => {
      renderPage('/topic/middle-topic', vi.fn(), navigationTestTopics, [])

      expect(within(bookmarks()).getByRole('link', { name: '이전 섹션' })).toHaveAttribute('href', '/aws/topic/first-topic')
      expect(within(bookmarks()).getByRole('link', { name: '다음 섹션' })).toHaveAttribute('href', '/aws/topic/last-topic')
    })
  })

  // ADR-020. 검색 결과가 개념 하나를 지목해 들어오는 경로다.
  describe('앵커로 지목된 개념', () => {
    // 노트는 창을 스크롤하지 않는다. 그 개념이 있는 쪽을 애니메이션 없이 바로 펼치고 초점을 옮긴다(NotebookBook).
    it('해시가 가리키는 개념에 초점을 두고 창은 스크롤하지 않는다', () => {
      const scrollIntoView = vi.fn()
      vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(scrollIntoView)

      renderPage('/topic/storage-topic#storage-topic.object-lock')

      expect(scrollIntoView).not.toHaveBeenCalled()
      expect(document.getElementById('storage-topic.object-lock')).toHaveFocus()
    })

    it('해시가 없으면 스크롤을 건드리지 않는다', () => {
      const scrollIntoView = vi.fn()
      vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(scrollIntoView)

      renderPage('/topic/storage-topic')

      expect(scrollIntoView).not.toHaveBeenCalled()
    })

    // 개념 id는 `storage-topic.classes`처럼 점을 품는다. CSS 선택자로 읽으면
    // 점이 클래스 구분자로 해석돼 아무것도 못 찾는다.
    it('점이 든 개념 id도 찾아낸다', () => {
      renderPage('/topic/storage-topic#storage-topic.classes')

      expect(document.getElementById('storage-topic.classes')).toHaveFocus()
    })

    // 다른 주제의 개념을 가리키는 등 이 화면에 없는 해시로 들어올 수 있다.
    it('없는 개념을 가리키면 아무 일도 일어나지 않는다', () => {
      const scrollIntoView = vi.fn()
      vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(scrollIntoView)

      renderPage('/topic/storage-topic#storage-topic.does-not-exist')

      expect(scrollIntoView).not.toHaveBeenCalled()
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('스토리지 주제')
    })

    it('개념마다 id와 헤더 높이만큼의 스크롤 여백을 둔다', () => {
      renderPage('/topic/storage-topic')

      const article = document.getElementById('storage-topic.object-lock')

      expect(article).not.toBeNull()
      expect(article).toHaveClass('scroll-mt-24')
    })
  })

  // 표의 shortcut이 주제 머리에 링크를 만든다. 쪽 넘김은 위 「앵커로 지목된 개념」과 같이 NotebookBook이 맡는다(ADR-020).
  describe('주제 머리의 표 바로 가기 (실제 Azure 모니터링 주제)', () => {
    const topicPath = '/azure/topic/azure-monitoring'
    const shortcutName = 'Azure Monitor 기능 비교표로 바로 가기'
    const featuresName = 'Azure Monitor의 네 기능 견주기'
    const toolChoiceName = '모니터링 도구 셋 고르기'

    function CurrentPath() {
      const { pathname, hash } = useLocation()
      return <output aria-label="현재 경로">{`${pathname}${hash}`}</output>
    }

    function renderAzurePage(path: string) {
      return render(
        <SubjectContext.Provider value={azureSubject}>
          <MemoryRouter initialEntries={[path]}>
            <Routes>
              <Route element={<ConceptReadPage markRead={vi.fn()} />} path="/azure/topic/:topicId" />
            </Routes>
            <CurrentPath />
          </MemoryRouter>
        </SubjectContext.Provider>,
      )
    }

    it('제목 아래, 첫 개념보다 앞에 바로 가기 링크가 하나 있고 같은 주제 주소의 비교표 id를 해시로 가리킨다', () => {
      const { container } = renderAzurePage(topicPath)

      const header = container.querySelector('header')!
      const link = within(header).getByRole('link', { name: shortcutName })
      expect(within(header).getAllByRole('link')).toEqual([link])
      expect(link).toHaveAttribute('href', `${topicPath}#monitor-features-table`)
      expect(header).toContainElement(screen.getByRole('heading', { level: 1, name: '모니터링' }))
      expect(screen.getByRole('heading', { level: 1 }).compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(link.compareDocumentPosition(screen.getByRole('heading', { level: 2, name: 'Azure 모니터링 도구' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(link).toHaveClass('min-h-[44px]')
    })

    it('링크를 누르면 같은 주제 화면에 머문 채 Azure Monitor 소개 직후의 비교표로 옮기고, 다시 눌러도 그 표로 간다', async () => {
      const scrollIntoView = vi.fn()
      vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(scrollIntoView)
      const user = userEvent.setup()
      renderAzurePage(topicPath)

      await user.click(screen.getByRole('link', { name: shortcutName }))

      const table = screen.getByRole('figure', { name: featuresName })
      expect(screen.getByLabelText('현재 경로')).toHaveTextContent(`${topicPath}#monitor-features-table`)
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('모니터링')
      expect(scrollIntoView).not.toHaveBeenCalled()
      expect(table.closest('article')).toHaveAttribute('id', 'azure-monitoring.azure-monitor')
      expect(table).toHaveClass('scroll-mt-24')
      expect(table).toHaveFocus()

      // 읽다가 다른 곳을 누른 뒤 같은 링크를 다시 누르면 react-router가 같은 주소로 replace한다. 해시가 같아도 다시 옮겨야 한다.
      screen.getByRole('link', { name: shortcutName }).focus()
      await user.click(screen.getByRole('link', { name: shortcutName }))

      expect(screen.getByLabelText('현재 경로')).toHaveTextContent(`${topicPath}#monitor-features-table`)
      expect(table).toHaveFocus()
    })

    it('Enter로 이동하면 다음 Tab은 표 뒤에서 이어진다', async () => {
      const user = userEvent.setup()
      renderAzurePage(topicPath)

      const link = screen.getByRole('link', { name: shortcutName })
      const table = screen.getByRole('figure', { name: featuresName })
      // 주제 머리는 책 본문 첫머리에 있어, 책 본문 다음 Tab이 바로 가기다.
      await user.tab()
      expect(screen.getByRole('region', { name: '책 본문' })).toHaveFocus()
      await user.tab()
      expect(link).toHaveFocus()
      await user.keyboard('{Enter}')
      expect(table).toHaveFocus()

      await user.tab()
      expect(table.compareDocumentPosition(document.activeElement!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })

    it('비교표로 들어오는 주소를 직접 열어도 그 표로 옮기고 초점을 둔다', () => {
      renderAzurePage(`${topicPath}#monitor-features-table`)

      expect(screen.getByRole('figure', { name: featuresName })).toHaveFocus()
    })

    it('도구 선택표는 첫 개념의 요약 바로 아래에, 비교표는 Azure Monitor 소개의 맨 끝에 하나만 있고 Application Insights 끝에는 없다', () => {
      renderAzurePage(topicPath)

      // 노트의 표는 쪽에 맞춰 붙이는 종이(.notebook-book-figure) 한 장에 싸여 있다.
      const first = screen.getAllByRole('article')[0]
      const [head, second] = Array.from(first.children)
      expect(first).toHaveAttribute('id', 'azure-monitoring.monitoring-tools')
      expect(head.lastElementChild).toHaveTextContent(azureSubject.topics.find(({ id }) => id === 'azure-monitoring')!.concepts[0].summary)
      expect(second.firstElementChild).toBe(screen.getByRole('figure', { name: toolChoiceName }))

      const features = screen.getByRole('figure', { name: featuresName })
      expect(screen.getAllByRole('figure', { name: featuresName })).toHaveLength(1)
      expect(document.getElementById('azure-monitoring.azure-monitor')!.lastElementChild!.firstElementChild).toBe(features)
      expect(within(document.getElementById('azure-monitoring.application-insights')!).queryByRole('figure', { name: featuresName })).toBeNull()
    })

    it('shortcut이 없는 주제의 머리에는 링크가 없다', () => {
      const { container, unmount } = renderAzurePage('/azure/topic/azure-cloud-benefits')
      expect(within(container.querySelector('header')!).queryAllByRole('link')).toEqual([])
      unmount()

      // 이 렌더는 Layout처럼 책갈피 머리를 따로 두므로 책 본문 안의 주제 머리만 본다.
      const aws = renderPage('/topic/storage-topic')
      expect(within(aws.container.querySelector('section header')!).queryAllByRole('link')).toEqual([])
    })
  })

  it('실제 데이터의 VPC 주제에는 약어 버튼이 있고 다른 주제에는 없다', () => {
    const vpc = renderWithSubject(
      <MemoryRouter initialEntries={['/topic/vpc-networking']}>
        <Routes>
          <Route element={<ConceptReadPage markRead={vi.fn()} />} path="/topic/:topicId" />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getAllByRole('button', { name: 'IAM' })).toHaveLength(1)
    vpc.unmount()

    const { container } = renderWithSubject(
      <MemoryRouter initialEntries={['/topic/lambda']}>
        <Routes>
          <Route element={<ConceptReadPage markRead={vi.fn()} />} path="/topic/:topicId" />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getAllByText(/IAM/, { selector: 'p' }).length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: 'IAM' })).not.toBeInTheDocument()
    expect(container.querySelectorAll('button.decoration-dotted')).toHaveLength(0)
  })
})
