import { createContext, Fragment, useCallback, useContext, useState, useSyncExternalStore, type ReactNode } from 'react'

const NotebookSuperscriptContext = createContext(false)
const powers = /(\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g

export function NotebookSuperscripts({ children, enabled = true }: { children: ReactNode, enabled?: boolean }) {
  const [query] = useState(() => window.matchMedia?.('(max-width: 899px)'))
  const subscribe = useCallback((listener: () => void) => {
    query?.addEventListener('change', listener)
    return () => query?.removeEventListener('change', listener)
  }, [query])
  const mobile = useSyncExternalStore(subscribe, () => query?.matches ?? false)
  return <NotebookSuperscriptContext.Provider value={enabled && mobile}>{children}</NotebookSuperscriptContext.Provider>
}

export function SuperscriptText({ text, svg = false }: { text: string, svg?: boolean }) {
  const useNotebookDigits = useContext(NotebookSuperscriptContext)
  if (!useNotebookDigits) return text

  return text.split(powers).map((part, index) => {
    if (index % 2 === 0) return part
    const start = part.search(/[^0-9]/)
    const base = part.slice(0, start)
    const digits = part.slice(start).normalize('NFKC')

    return svg ? (
      <Fragment key={index}>{base}<tspan baselineShift="super" fontSize="75%">{digits}</tspan></Fragment>
    ) : (
      <span className="whitespace-nowrap" key={index}>{base}<sup>{digits}</sup></span>
    )
  })
}
