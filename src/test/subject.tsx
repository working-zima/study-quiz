import { render } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import { awsSubject } from '../data/aws'
import { SubjectContext } from '../hooks/useSubject'
import type { Subject } from '../types/subject'

// 과목 안의 화면은 useSubject()로 과목을 읽으므로 Provider 없이 렌더링하면 던진다.
// 화면 테스트는 데이터를 props로 넘기므로 과목에서 쓰이는 것은 진행률 키와 링크 접두사(/aws)뿐이다.
// wrapper로 감싸므로 돌려받은 rerender도 같은 과목 안에서 다시 그린다.
// 과목에 따라 갈리는 화면(반복 연습이 있는 과목 같은)은 subject로 다른 과목을 넘긴다.
export function renderWithSubject(ui: ReactElement, subject: Subject = awsSubject) {
  function withSubject({ children }: { children: ReactNode }) {
    return <SubjectContext.Provider value={subject}>{children}</SubjectContext.Provider>
  }
  return render(ui, { wrapper: withSubject })
}
