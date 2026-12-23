import { visualsByTopicId } from '../../data/azure'
import { ComparisonTableFigure } from './ComparisonTableFigure'

const tables = visualsByTopicId['azure-virtual-networking'].tables

export function VirtualNetworkingReviewTable() {
  return <ComparisonTableFigure table={tables['virtual-networking-review']} />
}

export function VpnConnectionTypesTable() {
  return <ComparisonTableFigure table={tables['vpn-connection-types']} />
}
