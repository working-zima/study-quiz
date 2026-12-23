import { visualsByTopicId } from '../../data/azure'
import { ComparisonTableFigure } from './ComparisonTableFigure'

const tables = visualsByTopicId['azure-cloud-computing'].tables

export function CloudComputingReviewTable() {
  return <ComparisonTableFigure table={tables['cloud-computing-review']} />
}

export function PricingModelsTable() {
  return <ComparisonTableFigure table={tables['pricing-models']} />
}
