import { useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { gradeDrillInput } from '../lib/drill'
import type { DrillAnswer, DrillItem } from '../types/drill'
import { EmphasizedText } from './EmphasizedText'
import { NotebookSuperscripts } from './NotebookSuperscripts'

// 반복 연습(ADR-061)의 답 입력 러너. 문제 은행 밖이라 진행률·복습과 엮지 않고 결과도 저장하지 않는다.
// 세트는 페이지가 섞어서 넘긴다. 다음 회차는 페이지가 새 문항과 함께 key를 바꿔 다시 마운트한다.
interface DrillRunnerProps {
  title: string
  items: DrillItem[]
  notebook?: boolean
  renderComplete: (results: boolean[]) => ReactNode
}

type AnswerKind = DrillAnswer['kind']

const INPUT_MODES: Record<AnswerKind, 'decimal' | 'numeric' | 'text'> = {
  ipv4: 'decimal',
  number: 'numeric',
  service: 'text',
}

// 답의 꼴을 말한다. 예시 값을 넣으면 정답과 같아질 수 있다(UI_GUIDE 「답 입력」).
const PLACEHOLDERS: Record<AnswerKind, string> = {
  ipv4: '점으로 나눈 숫자 네 개',
  number: '숫자',
  service: '서비스 이름',
}

const FORMAT_HINTS: Record<AnswerKind, string> = {
  ipv4: '점으로 나눈 0~255 숫자 네 개로 입력하세요.',
  number: '숫자로 입력하세요.',
  service: '서비스 이름을 입력하세요.',
}

// 검색 입력과 같은 모양이다. 공개 뒤에는 초점이 입력 칸에 남아 있으므로 focus 테두리도 정오 색으로 둔다.
const inputBaseClass = 'w-full rounded-md border bg-[#141414] px-4 py-3 text-[15px] text-neutral-100 placeholder:text-neutral-500 focus:outline-none'
const inputIdleClass = 'border-neutral-800 focus:border-neutral-600'
const inputCorrectClass = 'border-green-500/60 focus:border-green-500/60'
const inputIncorrectClass = 'border-red-500/60 focus:border-red-500/60'
const primaryButtonClass = 'inline-flex min-h-[44px] items-center rounded-md bg-neutral-100 px-4 py-2 text-neutral-900 transition-colors hover:bg-white'

export function DrillRunner({ title, items, notebook = false, renderComplete }: DrillRunnerProps) {
  const [questionIndex, setQuestionIndex] = useState(0)
  // 문항마다 맞혔는가. 아직 채점하지 않은 문항은 null이다. 공개 여부도 이 값에서 읽는다.
  const [results, setResults] = useState<(boolean | null)[]>(() => items.map(() => null))
  const [input, setInput] = useState('')
  const [invalid, setInvalid] = useState(false)
  const [complete, setComplete] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const inputId = useId()
  const formatHintId = `${inputId}-format`

  if (complete) {
    return renderComplete(results.map((result) => result === true))
  }

  const item = items[questionIndex]
  const result = results[questionIndex]
  const revealed = result !== null
  const isLast = questionIndex === items.length - 1
  const inputStateClass = !revealed ? inputIdleClass : result ? inputCorrectClass : inputIncorrectClass

  // Enter와 버튼이 모두 이 제출 하나로 온다. 단계(공개 전·후)를 보고 채점하거나 넘긴다.
  // 초점은 늘 입력 칸으로 되돌린다 — 버튼에 초점이 남으면 같은 Enter가 두 번 먹을 수 있다.
  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    inputRef.current?.focus()
    if (revealed) {
      advance()
      return
    }
    const grade = gradeDrillInput(item.answer, input)
    if (grade === 'invalid') {
      setInvalid(true)
      return
    }
    setInvalid(false)
    setResults((current) => current.map((value, index) => index === questionIndex ? grade === 'correct' : value))
  }

  // Enter를 누르고 있으면 브라우저가 keydown을 되풀이해 보낸다. 그대로 두면 한 번 누른 Enter가 제출과 다음 문제를 잇달아 실행해
  // 해설을 건너뛴다. 되풀이로 온 keydown은 막아 form 제출이 일어나지 않게 한다 — 떼었다 다시 눌러야 다음 단계다.
  function ignoreHeldEnter(event: KeyboardEvent) {
    if (event.key === 'Enter' && event.repeat) event.preventDefault()
  }

  function advance() {
    if (isLast) {
      setComplete(true)
      return
    }
    setQuestionIndex((index) => index + 1)
    setInput('')
  }

  return (
    <section className={`max-w-2xl space-y-8 break-keep break-anywhere${notebook ? ' notebook' : ''}`}>
      <header className="space-y-3">
        <div className="flex min-h-[44px] items-center justify-between gap-3">
          <h1 className="notebook-title text-2xl font-semibold text-title">{title}</h1>
          <span className="notebook-count shrink-0 text-xs text-neutral-500">{questionIndex + 1} / {items.length}</span>
        </div>
        <h2 className="notebook-writing text-lg font-medium text-neutral-100"><EmphasizedText text={item.prompt} /></h2>
      </header>

      <form className="space-y-3" noValidate onKeyDown={ignoreHeldEnter} onSubmit={handleSubmit}>
        <div className={notebook ? 'notebook-answer' : undefined}>
          {notebook && <label htmlFor={inputId}>답<span aria-hidden="true">:</span></label>}
          <input
            aria-describedby={invalid ? formatHintId : undefined}
            aria-invalid={invalid || undefined}
            aria-label={notebook ? undefined : '답'}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            autoFocus
            className={`${inputBaseClass} ${inputStateClass}`}
            data-incorrect={notebook && result === false ? true : undefined}
            id={inputId}
            inputMode={INPUT_MODES[item.answer.kind]}
            onChange={(event) => {
              if (revealed) return
              setInput(event.target.value)
              setInvalid(false)
            }}
            placeholder={notebook ? undefined : PLACEHOLDERS[item.answer.kind]}
            readOnly={revealed}
            ref={inputRef}
            spellCheck={false}
            type="text"
            value={input}
          />
        </div>
        {/* 형식 오류는 점수와 진행에 들지 않는다. */}
        <div className={invalid ? undefined : 'sr-only'} role="status">
          {invalid && <p className="notebook-writing text-sm text-neutral-400" id={formatHintId}>{FORMAT_HINTS[item.answer.kind]}</p>}
        </div>
        <button className={`notebook-action ${primaryButtonClass}`} type="submit">
          <span>{!revealed ? '제출' : isLast ? '결과 보기' : '다음 문제'}</span>
        </button>
      </form>

      <div aria-live="polite" className={revealed ? 'notebook-feedback animate-[fade-in_0.2s_ease-out] space-y-3 border-t border-neutral-800 pt-5' : 'sr-only'}>
        {revealed && (
          <>
            <p className="notebook-writing text-sm text-neutral-400" data-incorrect={!result || undefined}>{result ? '맞혔습니다' : '틀렸습니다'}</p>
            <p className="notebook-writing text-base text-neutral-100">
              정답 <span className="font-mono" data-testid="drill-answer">{item.answerText}</span>
            </p>
            <p className="notebook-writing text-[15px] leading-7 text-neutral-300">
              <NotebookSuperscripts enabled={notebook}>
                <EmphasizedText text={item.explanation} />
              </NotebookSuperscripts>
            </p>
          </>
        )}
      </div>
    </section>
  )
}
