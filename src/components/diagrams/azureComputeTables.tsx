import { visualsByTopicId } from '../../data/azure'
import { ComparisonTableFigure } from './ComparisonTableFigure'

const tables = visualsByTopicId['azure-compute'].tables

export function ComputeReviewTable() {
  return <ComparisonTableFigure table={tables['compute-review']} />
}

export function SetsVsZonesTable() {
  return <ComparisonTableFigure table={tables['sets-vs-zones']} />
}

export function HostingOptionsTable() {
  return <ComparisonTableFigure table={tables['hosting-options']} />
}
