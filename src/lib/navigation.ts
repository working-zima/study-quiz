import type { MouseEvent } from 'react'
import type { NavigateFunction } from 'react-router-dom'
import type { Topic } from '../types/content'

export const tableShortcutListId = 'table-shortcuts'
export const tableShortcutButtonId = 'show-table-shortcuts'

export interface ReadNavigationOrigin {
  key: string
  scrollY: number
  focusId: string
}

export function followReadLink(event: MouseEvent<HTMLAnchorElement>, navigate: NavigateFunction, to: string, key: string) {
  if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return

  event.preventDefault()
  const readOrigin: ReadNavigationOrigin = { key, scrollY: window.scrollY, focusId: event.currentTarget.id }
  navigate(to, { state: { readOrigin } })
}

export interface AdjacentTopics {
  prev: Topic | null
  next: Topic | null
}

export function adjacentTopics(
  topics: Topic[],
  topicId: string | undefined,
): AdjacentTopics {
  const index = topics.findIndex((topic) => topic.id === topicId)
  if (index === -1) {
    return { prev: null, next: null }
  }

  return {
    prev: index > 0 ? topics[index - 1] : null,
    next: index < topics.length - 1 ? topics[index + 1] : null,
  }
}
