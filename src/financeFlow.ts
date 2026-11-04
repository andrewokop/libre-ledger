import { isActive, type Workspace } from './types'

export type FlowMonths = 1 | 2 | 3 | 6
export type FlowPeriod = {
  key: string
  label: string
  range: string
  start: string
  end: string
  sales: number
  quantity: number
  count: number
}
const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const asDate = (value: string) => new Date(`${value}T12:00:00`)
const formatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  year: 'numeric'
})
export const formatFlowRange = (start: string, end: string) =>
  start === end
    ? formatter.format(asDate(start))
    : formatter.formatRange(asDate(start), asDate(end))

// One point per calendar day, including days without sales, through today.
export function salesFlow(
  workspace: Workspace,
  months: FlowMonths,
  end: string
) {
  const endDate = asDate(end)
  const first = new Date(
    endDate.getFullYear(),
    endDate.getMonth() - months + 1,
    1,
    12
  )
  const start = dateKey(first)
  const periods: FlowPeriod[] = []
  for (const cursor = new Date(first); cursor <= endDate; cursor.setDate(cursor.getDate() + 1)) {
    const from = dateKey(cursor)
    periods.push({
      key: from,
      start: from,
      end: from,
      label: `${cursor.getDate()}.${String(cursor.getMonth() + 1).padStart(2, '0')}`,
      range: formatFlowRange(from, from),
      sales: 0,
      quantity: 0,
      count: 0
    })
  }
  const byDate = new Map(periods.map((period) => [period.start, period]))
  for (const sale of workspace.sales.filter(isActive)) {
    const period = byDate.get(sale.date)
    if (period) {
      period.sales += sale.quantity * sale.unitPrice
      period.quantity += sale.quantity
      period.count++
    }
  }
  return {
    periods,
    start,
    end,
    range: formatFlowRange(start, end),
    sales: periods.reduce((sum, item) => sum + item.sales, 0),
    quantity: periods.reduce((sum, item) => sum + item.quantity, 0),
    count: periods.reduce((sum, item) => sum + item.count, 0)
  }
}
export const financeFlow = salesFlow
