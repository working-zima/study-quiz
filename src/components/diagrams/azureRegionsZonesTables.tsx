import { visualsByTopicId } from '../../data/azure'
import { ComparisonTableFigure } from './ComparisonTableFigure'

const tables = visualsByTopicId['azure-regions-zones'].tables

export function RegionsReviewTable() {
  return <ComparisonTableFigure table={tables['regions-review']} />
}
