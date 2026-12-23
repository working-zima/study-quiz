import { visualsByTopicId } from '../../data/azure'
import { ComparisonTableFigure } from './ComparisonTableFigure'

const tables = visualsByTopicId['azure-sla-lifecycle'].tables

export function SlaLifecycleReviewTable() {
  return <ComparisonTableFigure table={tables['sla-lifecycle-review']} />
}

export function ReleaseStageComparisonTable() {
  return <ComparisonTableFigure table={tables['release-stage-comparison']} />
}
