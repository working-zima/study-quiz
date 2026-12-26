import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App, { AppRoutes } from './App'
import { awsSubject, questions } from './data/aws'
import { networkSubject } from './data/network'
import { saveProgress } from './lib/storage'
import type { Subject } from './types/subject'

function CurrentPath() {
  const { pathname, search, hash } = useLocation()
  return <output aria-label="현재 경로">{`${pathname}${search}${hash}`}</output>
}

function Back() {
  const navigate = useNavigate()
  return <button onClick={() => navigate(-1)} type="button">브라우저 뒤로</button>
}

function renderAt(path: string, subjects?: Subject[]) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes subjects={subjects} />
      <CurrentPath />
    </MemoryRouter>,
  )
}

function currentPath() {
  return screen.getByLabelText('현재 경로').textContent
}

describe('App routes', () => {
  // 리다이렉트는 REPLACE 이동이라 Layout이 window.scrollTo를 부른다. jsdom에는 구현이 없다.
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('/에서 과목 목록 화면을 렌더링한다', () => {
    renderAt('/')

    expect(screen.getByRole('heading', { name: '과목' })).toBeInTheDocument()
    expect(within(screen.getByRole('main')).getByRole('link', { name: /AWS SAA-C03/ })).toHaveAttribute('href', '/aws')
  })

  it('/aws에서 주제 목록 화면과 내비게이션 링크를 렌더링한다', () => {
    renderAt('/aws')

    expect(screen.getByRole('heading', { name: '주제 목록' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '복습' })).toHaveAttribute('href', '/aws/review')
  })

  it('/aws/review에서 복습 화면을 렌더링한다', () => {
    renderAt('/aws/review')

    expect(screen.getByRole('heading', { name: '복습' })).toBeInTheDocument()
  })

  it('/aws/review/quiz에서 복습 문제 풀기 화면을 렌더링한다', () => {
    renderAt('/aws/review/quiz')

    expect(screen.getByRole('heading', { name: '복습 문제 풀기' })).toBeInTheDocument()
  })

  it('/aws/search에서 검색 화면을 렌더링한다', () => {
    renderAt('/aws/search')

    expect(screen.getByRole('heading', { name: '검색' })).toBeInTheDocument()
  })

  it('/aws/random에서 랜덤 문제 시작 화면을 렌더링한다', () => {
    renderAt('/aws/random')

    expect(screen.getByRole('heading', { name: '랜덤 문제' })).toBeInTheDocument()
  })

  it('/aws/random/20에서 랜덤 문제 화면을 렌더링한다', () => {
    renderAt('/aws/random/20')

    expect(screen.getByRole('heading', { name: '랜덤 문제' })).toBeInTheDocument()
    expect(screen.getByText('1 / 20')).toBeInTheDocument()
  })

  it('/aws/random/all에서 문제 은행 전체를 낸다', () => {
    renderAt('/aws/random/all')

    expect(screen.getByRole('heading', { name: '랜덤 문제' })).toBeInTheDocument()
    // 문항 수를 숫자로 박아 두면 문제 은행이 커질 때마다 이 단정이 깨진다.
    expect(screen.getByText(`1 / ${questions.length}`)).toBeInTheDocument()
  })

  // 네트워크 과목은 주제를 채우기 전에 먼저 등록된다(phase 69). 빈 과목에서도 과목 안 화면이 죽지 않아야 한다.
  it('주제가 없는 과목의 화면이 열린다', () => {
    for (const path of ['/network', '/network/random', '/network/review', '/network/search']) {
      const { unmount } = renderAt(path)

      expect(within(screen.getByRole('banner')).getByRole('link', { name: '네트워크' }), path).toHaveAttribute('href', '/network')
      expect(currentPath(), path).toBe(path)
      unmount()
    }
  })

  // 주제가 생겨도 그대로 통과해야 하므로 주제 수나 빈 상태 문구는 보지 않는다.
  it('Azure 과목의 화면이 주제 없이도 열린다', () => {
    for (const path of ['/azure', '/azure/random', '/azure/review', '/azure/search']) {
      const { unmount } = renderAt(path)

      expect(within(screen.getByRole('banner')).getByRole('link', { name: 'Azure AZ-900' }), path).toHaveAttribute('href', '/azure')
      expect(currentPath(), path).toBe(path)
      unmount()
    }
  })

  // 네트워크 별점은 목표 자격증의 출제 회차에서 계산한다(ADR-059). 실제 과목 데이터로 화면에 그려지는지 본다.
  it('네트워크 주제 목록과 개념 읽기 머리에 별점이 보인다', () => {
    const { unmount } = renderAt('/network')

    const list = within(screen.getByRole('main'))
    expect(within(list.getByRole('link', { name: /패킷 교환·프로토콜·계층 모델/ })).getByText('★★★')).toBeInTheDocument()
    expect(within(list.getByRole('link', { name: /네트워크의 구성과 성능/ })).getByText('★★☆')).toBeInTheDocument()
    unmount()

    for (const [topicId, stars] of [['protocols-encapsulation', '★★★'], ['network-basics', '★★☆']]) {
      const { unmount: unmountTopic } = renderAt(`/network/topic/${topicId}`)

      expect(within(screen.getByRole('main')).getByText(stars), topicId).toBeInTheDocument()
      unmountTopic()
    }
  })

  it('과목 밖의 알 수 없는 경로를 /로 리다이렉트한다', () => {
    renderAt('/unknown/a/b')

    expect(screen.getByRole('heading', { name: '과목' })).toBeInTheDocument()
    expect(currentPath()).toBe('/')
  })

  it.each(['/nope', '/nope/topic/x'])('없는 과목(%s)은 /로 보낸다', (path) => {
    renderAt(path)

    expect(screen.getByRole('heading', { name: '과목' })).toBeInTheDocument()
    expect(currentPath()).toBe('/')
  })

  it('과목 안의 알 수 없는 경로는 그 과목 홈으로 보낸다', () => {
    renderAt('/aws/nope')

    expect(screen.getByRole('heading', { name: '주제 목록' })).toBeInTheDocument()
    expect(currentPath()).toBe('/aws')
  })

  // 과목이 AWS 하나였던 시절의 주소다. 북마크·공유한 주소와 아직 화면에 남은 예전 링크가 이 길로 들어온다.
  describe('예전 주소', () => {
    const topicId = awsSubject.topics[0].id

    it.each([
      [`/topic/${topicId}`, `/aws/topic/${topicId}`],
      [`/topic/${topicId}/quiz`, `/aws/topic/${topicId}/quiz`],
      ['/review', '/aws/review'],
      ['/review/quiz', '/aws/review/quiz'],
      [`/review/quiz/${topicId}`, `/aws/review/quiz/${topicId}`],
      ['/search', '/aws/search'],
      ['/random', '/aws/random'],
      ['/random/20', '/aws/random/20'],
      ['/keywords', '/aws/keywords'],
    ])('%s는 %s로 간다', (from, to) => {
      renderAt(from)

      expect(currentPath()).toBe(to)
    })

    it('검색어(?q=)를 잃지 않는다', () => {
      renderAt('/search?q=s3')

      expect(currentPath()).toBe('/aws/search?q=s3')
      expect(screen.getByLabelText('개념·주제 검색')).toHaveValue('s3')
    })

    // 검색 결과가 개념 위치로 보내는 앵커다(ADR-020).
    it('개념 앵커(#개념id)를 잃지 않는다', () => {
      const concept = awsSubject.topics[0].concepts[0]
      renderAt(`/topic/${topicId}#${concept.id}`)

      expect(currentPath()).toBe(`/aws/topic/${topicId}#${concept.id}`)
    })
  })

  // HashRouter의 첫 해시는 주제 경로를, 뒤의 해시는 같은 화면의 비교표를 가리킨다(ADR-020).
  describe('HashRouter 위의 표 바로 가기', () => {
    it.each([
      ['/azure/topic/azure-monitoring', '모니터링'],
      ['/aws/topic/vpc-networking', 'VPC'],
      ['/network/topic/network-basics', '네트워크'],
    ])('%s에 잘못 인코딩된 해시가 있어도 주제를 읽을 수 있다', (path, title) => {
      window.history.replaceState(null, '', `#${path}#%ZZ`)
      render(<App />)

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(title)
      expect(screen.getAllByRole('article').length).toBeGreaterThan(0)
    })

    afterEach(() => {
      window.history.replaceState(null, '', '/')
      localStorage.clear()
    })

    it.each([
      {
        topicId: 'azure-cloud-computing',
        title: '클라우드 컴퓨팅과 비용 모델',
        anchor: 'pricing-models-table',
        linkName: '클라우드 가격 모델 비교표로 바로 가기',
        tableName: '종량제·Azure 예약·Azure 스폿 가상 머신 견주기',
        conceptId: 'azure-cloud-computing.spot-vm',
      },
      {
        topicId: 'azure-cloud-models',
        title: '클라우드 배포 모델',
        anchor: 'cloud-models-table',
        linkName: '배포 모델 상세 비교표 바로 가기',
        tableName: '네 클라우드 모델 견주기',
        conceptId: 'azure-cloud-models.multicloud',
      },
      {
        topicId: 'azure-network-protection',
        title: '네트워크 보호',
        anchor: 'network-protection-review',
        linkName: '네트워크 보호 빠른 비교',
        tableName: '네트워크 보호 빠른 비교',
        conceptId: 'azure-network-protection.network-security-groups',
      },
      {
        topicId: 'azure-service-types',
        title: '서비스 유형과 공유 책임',
        anchor: 'service-types-review',
        linkName: '유형 빠른 선택',
        tableName: '서비스 유형 빠른 선택',
        conceptId: 'azure-service-types.shared-responsibility-model',
      },
      {
        topicId: 'azure-service-types',
        title: '서비스 유형과 공유 책임',
        anchor: 'service-types-table',
        linkName: '상세 책임 비교',
        tableName: '세 서비스 유형 견주기',
        conceptId: 'azure-service-types.saas',
      },
      {
        topicId: 'azure-sla-lifecycle',
        title: 'SLA와 서비스 수명 주기',
        anchor: 'azure-release-stage-comparison',
        linkName: '미리 보기·GA 비교',
        tableName: '미리 보기·GA 비교',
        conceptId: 'azure-sla-lifecycle.general-availability',
      },
      {
        topicId: 'azure-sla-lifecycle',
        title: 'SLA와 서비스 수명 주기',
        anchor: 'azure-sla-lifecycle-review',
        linkName: 'SLA 복습',
        tableName: 'SLA와 수명 주기 핵심 판단',
        conceptId: 'azure-sla-lifecycle.sla',
      },
      {
        topicId: 'azure-regions-zones',
        title: '지역과 가용성 영역',
        anchor: 'azure-regions-review',
        linkName: '지역·영역 핵심 비교',
        tableName: '배포 위치와 장애 범위 핵심 비교',
        conceptId: 'azure-regions-zones.datacenter',
      },
      {
        topicId: 'azure-governance',
        title: '거버넌스와 규정 준수',
        anchor: 'governance-tools-table',
        linkName: 'RBAC·정책·잠금 비교표로 바로 가기',
        tableName: '리소스를 지키는 세 도구 견주기',
        conceptId: 'azure-governance.lock-inheritance',
      },
      {
        topicId: 'azure-management-tools',
        title: '관리 도구',
        anchor: 'command-tools-table',
        linkName: '명령 도구 비교표로 바로 가기',
        tableName: 'Azure 명령 도구와 Cloud Shell 견주기',
        conceptId: 'azure-management-tools.azure-cli',
      },
      {
        topicId: 'azure-monitoring',
        title: '모니터링',
        anchor: 'monitor-features-table',
        linkName: 'Azure Monitor 기능 비교표로 바로 가기',
        tableName: 'Azure Monitor의 네 기능 견주기',
        conceptId: 'azure-monitoring.azure-monitor',
      },
      {
        topicId: 'azure-infrastructure-as-code',
        title: 'ARM과 코드형 인프라',
        anchor: 'deployment-methods-table',
        linkName: '배포 방식 비교표로 바로 가기',
        tableName: '스크립트, ARM 템플릿, Bicep 견주기',
        conceptId: 'azure-infrastructure-as-code.bicep',
      },
      {
        topicId: 'azure-cost-management',
        title: '비용 관리와 태그',
        anchor: 'cost-tools-table',
        linkName: '비용 도구 비교표로 바로 가기',
        tableName: '비용 도구 넷 견주기',
        conceptId: 'azure-cost-management.spending-limit',
      },
      {
        topicId: 'azure-cost-factors',
        title: '비용 요인과 계산기',
        anchor: 'cost-saving-options-table',
        linkName: '비용 절감 옵션 비교표로 바로 가기',
        tableName: '할인 방식 넷 견주기',
        conceptId: 'azure-cost-factors.hybrid-benefit',
      },
      {
        topicId: 'azure-security-model',
        title: '접근 제어와 보안 도구',
        anchor: 'rbac-roles-table',
        linkName: 'RBAC 역할 비교표로 바로 가기',
        tableName: '자주 보는 기본 제공 역할 넷 견주기',
        conceptId: 'azure-security-model.rbac',
      },
      {
        topicId: 'azure-security-model',
        title: '접근 제어와 보안 도구',
        anchor: 'security-tools-table',
        linkName: '보안 도구 비교표로 바로 가기',
        tableName: '보안 도구 셋 견주기',
        conceptId: 'azure-security-model.sentinel',
      },
      {
        topicId: 'azure-identity',
        title: 'ID와 인증',
        anchor: 'sign-in-methods-table',
        linkName: '로그인 방식 비교표로 바로 가기',
        tableName: '로그인 방식 셋 견주기',
        conceptId: 'azure-identity.passwordless',
      },
      {
        topicId: 'azure-data-movement',
        title: '데이터 이동과 마이그레이션',
        anchor: 'data-move-options-table',
        linkName: '데이터 이동 도구 비교표로 바로 가기',
        tableName: '데이터를 옮기는 도구 다섯 견주기',
        conceptId: 'azure-data-movement.data-box',
      },
      {
        topicId: 'azure-resource-hierarchy',
        title: '리소스 계층',
        anchor: 'resource-scope-table',
        linkName: '리소스 계층과 적용 범위',
        tableName: '리소스 계층과 적용 범위',
        conceptId: 'azure-resource-hierarchy.resource',
      },
      {
        topicId: 'azure-compute',
        title: '컴퓨팅과 앱 호스팅',
        anchor: 'hosting-options-table',
        linkName: '앱 호스팅 상세 비교',
        tableName: '앱을 실행할 네 곳 견주기',
        conceptId: 'azure-compute.app-service',
      },
      {
        topicId: 'azure-virtual-networking',
        title: '가상 네트워크와 연결',
        anchor: 'vpn-connection-types-table',
        linkName: 'VPN 연결 유형 상세 비교',
        tableName: 'VPN이 잇는 대상과 경로',
        conceptId: 'azure-virtual-networking.vpn-gateway',
      },
      {
        topicId: 'azure-storage',
        title: '스토리지',
        anchor: 'storage-redundancy-options-table',
        linkName: '중복성 비교',
        tableName: '중복성 옵션 여섯 견주기',
        conceptId: 'azure-storage.geo-redundancy',
      },
      {
        topicId: 'azure-storage',
        title: '스토리지',
        anchor: 'storage-account-types-table',
        linkName: '계정 유형 비교',
        tableName: '스토리지 계정 유형 넷 견주기',
        conceptId: 'azure-storage.account-types',
      },
    ])('$title 주제의 바로 가기는 같은 화면에서 비교표로 옮긴다', async ({ topicId, title, anchor, linkName, tableName, conceptId }) => {
      const scrollIntoView = vi.fn()
      vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(scrollIntoView)
      const topicPath = `#/azure/topic/${topicId}`
      window.history.replaceState(null, '', topicPath)
      const user = userEvent.setup()
      render(<App />)

      const link = screen.getByRole('link', { name: linkName })
      expect(link).toHaveAttribute('href', `${topicPath}#${anchor}`)

      await act(async () => {
        await user.click(link)
      })

      // 노트는 창을 스크롤하지 않고 그 표가 있는 쪽을 펼쳐 표에 초점을 둔다(NotebookBook).
      const table = screen.getByRole('figure', { name: tableName })
      expect(window.location.hash).toBe(`${topicPath}#${anchor}`)
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(title)
      expect(scrollIntoView).not.toHaveBeenCalled()
      expect(table).toHaveFocus()
      expect(table.closest('article')).toHaveAttribute('id', conceptId)
    })

    it('네트워크 보호는 첫 요약과 본문 사이에서 서비스 선택과 규칙 판단을 비교한다', () => {
      window.history.replaceState(null, '', '#/azure/topic/azure-network-protection')
      render(<App />)

      // 노트의 표는 쪽에 맞춰 붙이는 종이(.notebook-book-figure) 한 장에 싸여 있다.
      const review = screen.getByRole('figure', { name: '네트워크 보호 빠른 비교' })
      const sheet = review.parentElement as HTMLElement
      expect(within(sheet.previousElementSibling as HTMLElement).getByRole('heading', { name: '네트워크 보안 그룹' })).toBeInTheDocument()
      expect(sheet.nextElementSibling?.firstElementChild).toHaveTextContent(/^네트워크 보안 그룹\(NSG, Network Security Group\)/)
    })

    it('리소스 계층은 첫 개념의 요약과 본문 사이에 전체 계층 도식과 적용 범위 표를 차례로 보여 준다', () => {
      window.history.replaceState(null, '', '#/azure/topic/azure-resource-hierarchy')
      render(<App />)

      const overview = screen.getByRole('figure', { name: '테넌트 루트 그룹부터 리소스까지, 리소스 계층의 각 층이 바로 아래 층을 담는 모습을 한눈에 보는 도식' })
      const table = screen.getByRole('figure', { name: '리소스 계층과 적용 범위' })
      // 책 안에서는 도식·표마다 종이(.notebook-book-figure)에 싸여 개념 글 사이에 놓인다.
      const overviewSheet = overview.parentElement as HTMLElement
      const tableSheet = table.parentElement as HTMLElement
      expect(within(overviewSheet.previousElementSibling as HTMLElement).getByRole('heading', { name: '리소스' })).toBeInTheDocument()
      expect(overviewSheet.nextElementSibling).toBe(tableSheet)
      expect(tableSheet.nextElementSibling?.firstElementChild).toHaveTextContent(/^리소스\(resource\)는 Azure를 이루는 기본 단위다\./)
    })

    it('가상 네트워크는 첫 요약 뒤에 선택 기준을, VPN 도식 뒤에 유형별 경로를 보여 준다', () => {
      window.history.replaceState(null, '', '#/azure/topic/azure-virtual-networking')
      render(<App />)

      const review = screen.getByRole('figure', { name: '가상 네트워크 빠른 선택' })
      const sheet = review.parentElement as HTMLElement
      expect(within(sheet.previousElementSibling as HTMLElement).getByRole('heading', { name: '가상 네트워크' })).toBeInTheDocument()
      expect(sheet.nextElementSibling?.firstElementChild).toHaveTextContent(/^가상 네트워크\(Azure Virtual Network\)/)
      expect(within(review).getAllByRole('rowheader').map((row) => row.textContent)).toEqual([
        'VNet / 서브넷', '피어링', 'VPN 게이트웨이', 'ExpressRoute', '퍼블릭 엔드포인트', '프라이빗 엔드포인트', 'Azure DNS',
      ])

      const detail = screen.getByRole('figure', { name: 'VPN이 잇는 대상과 경로' })
      expect(detail.parentElement?.previousElementSibling?.querySelector('svg[role="img"]')).toBeInTheDocument()
      expect(within(detail).getAllByRole('rowheader').map((row) => row.textContent)).toEqual([
        '사이트 간 (S2S)', '지점 및 사이트 간 (P2S)', 'VNet 간',
      ])
    })

    it('모바일 헤더에서 표 바로 가기 목록으로 이동한 뒤 Tab으로 첫 표 링크에 닿는다', async () => {
      const user = userEvent.setup()
      renderAt('/azure/topic/azure-monitoring')

      const nav = screen.getByRole('navigation', { name: '주요 내비게이션' })
      const button = within(nav).getByRole('button', { name: '표 바로 가기 목록' })
      const shortcuts = screen.getByRole('navigation', { name: '표 바로 가기' })
      await user.click(button)
      expect(shortcuts).toHaveFocus()
      expect(currentPath()).toBe('/azure/topic/azure-monitoring#table-shortcuts')
      await user.tab()
      expect(within(shortcuts).getByRole('link')).toHaveFocus()
    })

    it('상세 해시에서 표를 다시 열고 뒤로 가면 바로 가기 링크와 스크롤 위치로 돌아온다', async () => {
      const user = userEvent.setup()
      const path = '/azure/topic/azure-storage'
      const origin = `${path}#azure-storage.access-tiers`
      render(
        <MemoryRouter initialEntries={[origin]}>
          <AppRoutes />
          <CurrentPath />
          <Back />
        </MemoryRouter>,
      )
      const links = within(screen.getByRole('navigation', { name: '표 바로 가기' })).getAllByRole('link')
      const [link, nextLink] = links
      const oldScroll = window.scrollY
      Object.defineProperty(window, 'scrollY', { configurable: true, value: 160 })
      try {
        await user.click(link)
        await user.click(link)
        expect(currentPath()).toBe(link.getAttribute('href'))

        await user.click(screen.getByRole('button', { name: '브라우저 뒤로' }))
        expect(currentPath()).toBe(origin)
        expect(link).toHaveFocus()
        expect(window.scrollTo).toHaveBeenLastCalledWith(0, 160)
        await user.tab()
        expect(nextLink).toHaveFocus()
      } finally {
        Object.defineProperty(window, 'scrollY', { configurable: true, value: oldScroll })
      }
    })

    it('모바일 헤더로 표를 연달아 열고 검색을 방문해도 뒤로 갈 때 읽기 위치와 헤더 버튼 초점을 복원한다', async () => {
      const user = userEvent.setup()
      const origin = '/azure/topic/azure-monitoring#azure-monitoring.activity-log'
      render(
        <MemoryRouter initialEntries={[origin]}>
          <AppRoutes />
          <CurrentPath />
          <Back />
        </MemoryRouter>,
      )
      const oldScroll = window.scrollY
      Object.defineProperty(window, 'scrollY', { configurable: true, value: 1480 })
      try {
        const button = screen.getByRole('button', { name: '표 바로 가기 목록' })
        const back = screen.getByRole('button', { name: '브라우저 뒤로' })
        const tableLink = within(screen.getByRole('navigation', { name: '표 바로 가기' })).getByRole('link')
        await user.click(button)
        await user.click(tableLink)
        expect(currentPath()).toBe('/azure/topic/azure-monitoring#monitor-features-table')

        Object.defineProperty(window, 'scrollY', { configurable: true, value: 2460 })
        await user.click(button)
        await user.click(tableLink)

        await user.click(screen.getByRole('link', { name: '검색' }))
        expect(currentPath()).toBe('/azure/search')
        await user.click(back)
        expect(currentPath()).toBe('/azure/topic/azure-monitoring#monitor-features-table')
        expect(screen.getByRole('link', { name: '검색' })).toHaveFocus()

        await user.click(back)
        expect(currentPath()).toBe('/azure/topic/azure-monitoring#monitor-features-table')
        expect(window.scrollTo).toHaveBeenLastCalledWith(0, 2460)
        expect(screen.getByRole('button', { name: '표 바로 가기 목록' })).toHaveFocus()

        await user.click(back)
        expect(currentPath()).toBe(origin)
        expect(window.scrollTo).toHaveBeenLastCalledWith(0, 1480)
        expect(screen.getByRole('button', { name: '표 바로 가기 목록' })).toHaveFocus()

        Object.defineProperty(window, 'scrollY', { configurable: true, value: 3820 })
        await user.click(screen.getByRole('link', { name: '검색' }))
        await user.type(screen.getByRole('textbox', { name: '개념·주제 검색' }), '모니터링')
        await user.click(back)
        expect(currentPath()).toBe(origin)
        expect(window.scrollTo).toHaveBeenLastCalledWith(0, 3820)
        expect(screen.getByRole('link', { name: '검색' })).toHaveFocus()
        await user.tab()
        expect(screen.getByRole('link', { name: '복습' })).toHaveFocus()
      } finally {
        Object.defineProperty(window, 'scrollY', { configurable: true, value: oldScroll })
      }
    })

    // 노트 책갈피는 머리의 내비게이션 뒤에 붙어, 복습 다음 Tab은 확인 문제 책갈피, 그다음은 섹션 책갈피다.
    it.each([
      ['복습', '/azure/review', '확인 문제 풀기'],
      ['확인 문제 풀기', '/azure/topic/azure-storage/quiz', '이전 섹션'],
    ])('%s에서 뒤로 가면 최신 읽기 위치와 링크 초점으로 돌아온다', async (name, destination, nextFocus) => {
      const user = userEvent.setup()
      const origin = '/azure/topic/azure-storage#azure-storage.access-tiers'
      render(
        <MemoryRouter initialEntries={[origin]}>
          <AppRoutes />
          <CurrentPath />
          <Back />
        </MemoryRouter>,
      )
      const oldScroll = window.scrollY
      Object.defineProperty(window, 'scrollY', { configurable: true, value: 3820 })
      try {
        await user.click(screen.getByRole('link', { name }))
        expect(currentPath()).toBe(destination)
        await user.click(screen.getByRole('button', { name: '브라우저 뒤로' }))
        expect(currentPath()).toBe(origin)
        expect(window.scrollTo).toHaveBeenLastCalledWith(0, 3820)
        expect(screen.getByRole('link', { name })).toHaveFocus()
        await user.tab()
        expect(screen.getByRole('link', { name: nextFocus })).toHaveFocus()
      } finally {
        Object.defineProperty(window, 'scrollY', { configurable: true, value: oldScroll })
      }
    })

    it.each(['/azure/topic/azure-cloud-benefits', '/azure/topic/azure-monitoring/quiz'])('%s의 헤더에는 표 버튼을 두지 않는다', (path) => {
      renderAt(path)
      const nav = screen.getByRole('navigation', { name: '주요 내비게이션' })
      expect(within(nav).queryByRole('button', { name: '표 바로 가기 목록' })).toBeNull()
    })
  })

  // ADR-040. 숨은 화면이라 헤더에서 이 화면으로 가는 링크를 두지 않는다.
  it('/aws/keywords에서 암호 입력 화면을 렌더링하고 헤더에는 그 링크가 없다', () => {
    renderAt('/aws/keywords')

    expect(screen.getByRole('heading', { name: '키워드 퀴즈' })).toBeInTheDocument()
    expect(screen.getByLabelText('암호')).toHaveAttribute('type', 'text')
    for (const link of within(screen.getByRole('banner')).getAllByRole('link')) {
      expect(link).not.toHaveAttribute('href', '/keywords')
      expect(link).not.toHaveAttribute('href', '/aws/keywords')
    }
    for (const link of within(screen.getByRole('navigation', { name: '주요 내비게이션' })).getAllByRole('link')) {
      expect(link).not.toHaveAttribute('href', '/keywords')
      expect(link).not.toHaveAttribute('href', '/aws/keywords')
    }
  })

  it('키워드 퀴즈가 없는 과목의 /keywords는 그 과목 홈으로 보낸다', () => {
    const noKeywords: Subject = { ...awsSubject, id: 'plain', progressKey: 'plain.progress', hasKeywordQuiz: false }
    renderAt('/plain/keywords', [noKeywords])

    expect(screen.queryByRole('heading', { name: '키워드 퀴즈' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '주제 목록' })).toBeInTheDocument()
    expect(currentPath()).toBe('/plain')
  })

  it('/network/drill에서 반복 연습 시작 화면을 렌더링한다', () => {
    renderAt('/network/drill')

    expect(screen.getByRole('heading', { name: '반복 연습' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'IP 계산' })).toHaveAttribute('href', '/network/drill/ip')
  })

  it('반복 연습이 없는 과목의 /drill은 그 과목 홈으로 보낸다', () => {
    renderAt('/aws/drill')

    expect(screen.queryByRole('heading', { name: '반복 연습' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '주제 목록' })).toBeInTheDocument()
    expect(currentPath()).toBe('/aws')
  })

  it('/network/drill/ip와 /network/drill/ports에서 10문제 연습을 노트에 렌더링한다', () => {
    const { unmount } = renderAt('/network/drill/ip')
    expect(screen.getByRole('heading', { level: 1, name: 'IP 계산' }).closest('.notebook')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: '답' })).not.toHaveAttribute('placeholder')
    expect(screen.getByText('1 / 10')).toBeInTheDocument()
    unmount()

    renderAt('/network/drill/ports')
    expect(screen.getByRole('heading', { level: 1, name: '포트 번호' }).closest('.notebook')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: '답' })).not.toHaveAttribute('placeholder')
    expect(screen.getByText('1 / 10')).toBeInTheDocument()
  })

  it.each(['/', '/aws', '/aws/search', '/aws/review', '/aws/random', '/network/drill', '/azure/topic/azure-storage/quiz', '/network/drill/ports'])(
    '%s도 책상 위 노트 화면으로 렌더링한다',
    (path) => {
      const { container } = renderAt(path)
      expect(container.querySelector('main')?.parentElement).toHaveClass('notebook-page')
    },
  )

  it.each([
    ['/', '과목'],
    ['/network', '주제 목록'],
    ['/network/search', '검색'],
    ['/network/review', '복습'],
    ['/network/random', '랜덤 문제'],
    ['/network/drill', '반복 연습'],
  ])('%s의 목록도 쪽을 넘기는 책에 쓰고, 제목부터 책 안에 둔다', (path, title) => {
    renderAt(path)
    const book = screen.getByRole('region', { name: '책 본문' })
    expect(book.closest('.notebook-reading')).toBeInTheDocument()
    expect(book).toContainElement(screen.getByRole('heading', { level: 1, name: title }))
  })

  // 랜덤 문제·반복 연습 입구도 주제 카드와 같은 크림색 종이·테이프다. 따로 색을 다는 클래스를 붙이지 않는다.
  it('주제 목록의 주제·랜덤 문제·반복 연습은 책 안에 붙인 같은 종이 카드다', () => {
    renderAt('/network')
    const book = screen.getByRole('region', { name: '책 본문' })
    const topicCard = within(book).getByRole('link', { name: /^네트워크의 구성과 성능/ })
    expect(topicCard).toHaveClass('notebook-card')
    for (const name of [/^랜덤 문제/, /^반복 연습/]) {
      expect(within(book).getByRole('link', { name }).className).toBe(topicCard.className)
    }
  })

  it('주제 목록의 「모든 과목」은 책 안이 아니라 머리의 노트 책갈피다', () => {
    renderAt('/network')
    const bookmarks = screen.getByRole('navigation', { name: '노트 책갈피' })
    expect(bookmarks.closest('header')).not.toBeNull()
    expect(within(bookmarks).getByRole('link', { name: '모든 과목' })).toHaveAttribute('href', '/')
    expect(within(screen.getByRole('region', { name: '책 본문' })).queryByRole('link', { name: '모든 과목' })).toBeNull()
  })

  it.each(['/network/search', '/network/review', '/network/random', '/network/topic/arp'])(
    '%s에는 「모든 과목」 책갈피를 달지 않는다',
    (path) => {
      renderAt(path)
      expect(screen.queryByRole('link', { name: '모든 과목' })).toBeNull()
    },
  )

  // 머리에 두면 쪽을 넘겨도 제목이 남는다. 첫 쪽에만 보이게 책 본문의 첫머리에 쓴다.
  it('개념 읽기의 주제 제목·중요도는 책 본문 첫머리에 쓴다', () => {
    renderAt('/network/topic/arp')
    const book = screen.getByRole('region', { name: '책 본문' })
    const title = screen.getByRole('heading', { level: 1, name: 'ARP' })
    expect(book).toContainElement(title)
    expect(book).toContainElement(screen.getByText('★★☆'))
    expect(title.compareDocumentPosition(within(book).getAllByRole('heading', { level: 2 })[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('검색 결과도 테이프로 붙인 종이 카드다', () => {
    renderAt('/network/search?q=서브넷')
    const results = within(screen.getByRole('region', { name: '책 본문' })).getAllByRole('link', { name: /서브넷/ })
    expect(results.length).toBeGreaterThan(0)
    for (const card of results) {
      expect(card).toHaveClass('notebook-card', 'notebook-card-taped')
    }
  })

  it('검색 입력칸과 복습의 다시 풀기는 테두리 없이 괘선에 쓴다', () => {
    const { unmount } = renderAt('/network/search')
    expect(screen.getByRole('textbox', { name: '개념·주제 검색' }).closest('.notebook-line')).not.toBeNull()
    unmount()

    saveProgress(networkSubject.progressKey, { version: 3, read: {}, answers: {}, review: { n001: true } })
    renderAt('/network/review')
    const retries = screen.getAllByRole('link', { name: /다시 풀기$/ })
    expect(retries).toHaveLength(2)
    for (const link of retries) {
      expect(link).toHaveClass('notebook-text-action', 'min-h-[44px]')
    }
    window.localStorage.removeItem(networkSubject.progressKey)
  })

  it.each([
    ['/aws/topic/s3-storage-classes', '/aws/topic/aws-core-services', '/aws/topic/s3-versioning-lifecycle'],
    ['/azure/topic/azure-storage', '/azure/topic/azure-network-protection', '/azure/topic/azure-data-movement'],
    ['/network/topic/ip-address-types', '/network/topic/ip-addressing', '/network/topic/routing'],
  ])('%s의 개념 읽기도 책으로 펼치고 연습 없이 문제·섹션 책갈피를 단다', (path, previous, next) => {
    renderAt(path)
    expect(screen.getByRole('region', { name: '책 본문' }).closest('.notebook-reading')).toBeInTheDocument()
    const bookmarks = screen.getByRole('navigation', { name: '노트 책갈피' })
    expect(bookmarks.closest('header')).not.toBeNull()
    expect(within(bookmarks).queryByRole('link', { name: /연습하기/ })).toBeNull()
    expect(within(bookmarks).getByRole('link', { name: '확인 문제 풀기' })).toHaveAttribute('href', `${path}/quiz`)
    expect(within(bookmarks).getByRole('link', { name: '이전 섹션' })).toHaveAttribute('href', previous)
    expect(within(bookmarks).getByRole('link', { name: '다음 섹션' })).toHaveAttribute('href', next)
  })

  it('포트 번호 주제의 노트에는 포트 번호 연습 책갈피를 단다', () => {
    renderAt('/network/topic/ports')
    const bookmarks = screen.getByRole('navigation', { name: '노트 책갈피' })
    const practice = within(bookmarks).getByRole('link', { name: '포트 번호 연습하기' })
    expect(practice).toHaveAttribute('href', '/network/drill/ports')
    // 900px 아래에서는 책갈피 일곱 장이 한 줄에 들도록 「포트」만 보인다. IP 계산 책갈피와 같은 방식이다.
    expect(practice.querySelector('.hidden')).toHaveTextContent(/^번호 연습하기$/)
    expect(practice.firstElementChild?.firstChild?.textContent).toBe('포트')
  })

  it('확인 문제는 한 책에 들어가고 개념 보기 토글은 없다', () => {
    renderAt('/aws/topic/s3-storage-classes/quiz')
    const book = screen.getByRole('region', { name: '책 본문' })
    expect(book.querySelector('.quiz-choice')).not.toBeNull()
    expect(screen.queryByRole('button', { name: '개념 보기' })).toBeNull()
    expect(screen.getByRole('heading', { name: '확인 문제' }).closest('.notebook-reading')).toContainElement(book)
  })

  it('IP 주소 지정 노트는 개념 읽기에서 도식을 노트에 펼치고 책갈피를 머리에 단다', () => {
    const diagramName = /같은 네트워크에 있는 두 IPv4 주소/
    renderAt('/network/topic/ip-addressing')
    const diagram = screen.getByRole('figure', { name: diagramName })
    expect(diagram.closest('.notebook')).toBeInTheDocument()
    const bookmarks = screen.getByRole('navigation', { name: '노트 책갈피' })
    expect(bookmarks.closest('header')).not.toBeNull()
    expect(screen.getByRole('region', { name: '책 본문' })).not.toContainElement(bookmarks)
    expect(within(bookmarks).getByRole('link', { name: 'IP 계산 연습하기' })).toHaveAttribute('href', '/network/drill/ip')
    expect(within(bookmarks).getByRole('link', { name: '확인 문제 풀기' })).toHaveAttribute('href', '/network/topic/ip-addressing/quiz')
    const previousSection = within(bookmarks).getByRole('link', { name: '이전 섹션' })
    const nextSection = within(bookmarks).getByRole('link', { name: '다음 섹션' })
    expect(previousSection).toHaveAttribute('href', '/network/topic/icmp')
    expect(nextSection).toHaveAttribute('href', '/network/topic/ip-address-types')
    expect(previousSection.nextElementSibling).toBe(nextSection)
  })

  it('확인 문제에서 뒤로 가면 노트의 확인 문제 책갈피로 초점이 돌아온다', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/network/topic/ip-addressing']}>
        <AppRoutes />
        <Back />
      </MemoryRouter>,
    )

    await act(async () => { await user.click(screen.getByRole('link', { name: '확인 문제 풀기' })) })
    expect(screen.getByRole('heading', { name: '확인 문제' })).toBeInTheDocument()
    await act(async () => { await user.click(screen.getByRole('button', { name: '브라우저 뒤로' })) })

    expect(screen.getByRole('link', { name: '확인 문제 풀기' })).toHaveFocus()
  })

  it('모르는 연습 종류는 반복 연습 시작 화면으로 보낸다', () => {
    renderAt('/network/drill/xyz')

    expect(screen.getByRole('heading', { name: '반복 연습' })).toBeInTheDocument()
    expect(currentPath()).toBe('/network/drill')
  })

  it('반복 연습이 없는 과목의 /drill/ip는 그 과목 홈으로 보낸다', () => {
    renderAt('/aws/drill/ip')

    expect(screen.getByRole('heading', { name: '주제 목록' })).toBeInTheDocument()
    expect(currentPath()).toBe('/aws')
  })

  // 과목이 섞이지 않는 것이 과목을 나눈 이유다. 두 과목의 주제 제목에 같은 낱말을 넣어 검색이 경계를 넘는지 본다.
  describe('과목 경계', () => {
    function makeSubject(id: string, questionCount: number): Subject {
      const topicId = `${id}-topic`
      const conceptId = `${topicId}.concept`
      return {
        id,
        title: `과목 ${id}`,
        progressKey: `${id}.progress`,
        topics: [{
          id: topicId,
          title: `${id} 공통낱말 주제`,
          importance: 2,
          sourcePages: [1, 1],
          concepts: [{ id: conceptId, name: `${id} 개념`, summary: `${id} 요약`, paragraphs: [`${id} 본문`] }],
        }],
        questions: Array.from({ length: questionCount }, (_, index) => ({
          id: `${id}-q${index + 1}`,
          topicId,
          conceptId,
          prompt: `${id} 질문 ${index + 1}`,
          choices: ['정답', '오답 1', '오답 2', '오답 3'],
          answerIndex: 0,
          explanation: '해설',
        })),
        visualsByTopicId: {},
        hasKeywordQuiz: false,
      }
    }

    const subjectA = makeSubject('a', 3)
    const subjectB = makeSubject('b', 2)
    const bothSubjects = [subjectA, subjectB]

    afterEach(() => {
      localStorage.clear()
    })

    it('검색은 그 과목의 주제만 찾고 과목 안의 주소로 링크한다', () => {
      renderAt('/a/search?q=공통낱말', bothSubjects)

      const results = within(screen.getByRole('main')).getAllByRole('link')
      expect(results).toHaveLength(1)
      expect(results[0]).toHaveTextContent('a 공통낱말 주제')
      expect(results[0]).toHaveAttribute('href', '/a/topic/a-topic')
    })

    it('랜덤 전체 세트는 그 과목의 문항만 낸다', () => {
      renderAt('/b/random/all', bothSubjects)

      expect(screen.getByText('1 / 2')).toBeInTheDocument()
      // 세트는 섞이므로 첫 문항이 어느 것인지는 정하지 않는다.
      expect(screen.getByText(/^b 질문 [12]$/)).toBeInTheDocument()
    })

    it('복습 목록은 그 과목의 진행률 키에서만 읽는다', () => {
      saveProgress(subjectA.progressKey, { version: 3, read: {}, answers: {}, review: { 'a-q1': true } })

      const { unmount } = renderAt('/b/review', bothSubjects)
      expect(screen.getByText('문제를 푼 뒤 복습에 넣은 문항이 여기에 모입니다.')).toBeInTheDocument()
      expect(screen.queryByText('a 질문 1')).not.toBeInTheDocument()
      unmount()

      renderAt('/a/review', bothSubjects)
      expect(screen.getByText('a 질문 1')).toBeInTheDocument()
    })

    it('주제 목록은 그 과목의 주제만 보이고 과목 안의 주소로 링크한다', () => {
      renderAt('/a', bothSubjects)

      const main = within(screen.getByRole('main'))
      expect(main.getByRole('link', { name: /a 공통낱말 주제/ })).toHaveAttribute('href', '/a/topic/a-topic')
      expect(main.queryByText('b 공통낱말 주제')).not.toBeInTheDocument()
      expect(main.getByRole('link', { name: /랜덤 문제/ })).toHaveAttribute('href', '/a/random')
    })

    // 과목의 문항(Question[])이 실제 섞기를 거쳐 문항 화면까지 끊기지 않고 이어지는지 본다.
    it('예/아니요 문항만 있는 과목의 확인 문제는 예·아니요 버튼으로 푼다', async () => {
      const user = userEvent.setup()
      const yesNoSubject: Subject = {
        ...makeSubject('yn', 0),
        questions: [true, false, true].map((answer, index) => ({
          id: `yn-q${index + 1}`,
          format: 'yes-no' as const,
          topicId: 'yn-topic',
          conceptId: 'yn-topic.concept',
          prompt: `yn 질문 ${index + 1}`,
          answer,
          explanation: `yn 해설 ${index + 1}`,
        })),
      }
      renderAt('/yn/topic/yn-topic/quiz', [yesNoSubject])

      const main = within(screen.getByRole('main'))
      expect(main.getByText('1 / 3')).toBeInTheDocument()
      const choices = main.getAllByRole('button').filter((button) => button.classList.contains('quiz-choice'))
      expect(choices.map((button) => button.textContent)).toEqual(['예', '아니요'])

      await user.click(main.getByRole('button', { name: '예' }))

      expect(main.getByText(/^yn 해설 [123]$/)).toBeInTheDocument()
    })
  })
})
