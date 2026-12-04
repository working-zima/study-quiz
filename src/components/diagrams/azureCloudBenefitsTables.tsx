import { visualsByTopicId } from '../../data/azure'
import { ComparisonTableFigure } from './ComparisonTableFigure'

const tables = visualsByTopicId['azure-cloud-benefits'].tables

export function CloudBenefitsReviewTable() {
  return <ComparisonTableFigure table={tables['cloud-benefits-review']} />
}
