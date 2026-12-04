import { visualsByTopicId } from '../../data/azure'
import { ComparisonTableFigure } from './ComparisonTableFigure'

export function ResourceScopeTable() {
  return <ComparisonTableFigure table={visualsByTopicId['azure-resource-hierarchy'].tables['resource-scope']} />
}
