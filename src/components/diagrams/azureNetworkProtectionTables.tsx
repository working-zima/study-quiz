import { visualsByTopicId } from '../../data/azure'
import { ComparisonTableFigure } from './ComparisonTableFigure'

const tables = visualsByTopicId['azure-network-protection'].tables

export function NetworkProtectionReviewTable() {
  return <ComparisonTableFigure table={tables['network-protection-review']} />
}
