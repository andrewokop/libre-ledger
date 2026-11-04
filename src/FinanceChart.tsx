import { useMemo, useState } from 'react'
import {
  Area,
  Line,
  ComposedChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import { money } from './types'
import type { FlowPeriod } from './financeFlow'

const DAY = 86_400_000
const dateFormat = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric', month: 'short', timeZone: 'UTC'
})

function axisAmount(value: number) {
  if (value >= 1e9) return `${money(Math.round(value / 1e8) / 10)} млрд`
  if (value >= 1e6) return `${money(Math.round(value / 1e5) / 10)} млн`
  if (value >= 1000) return `${money(Math.round(value / 100) / 10)} тыс.`
  return money(value)
}

export default function FinanceChart({
  data,
  unit
}: {
  data: FlowPeriod[]
  unit: 'rub' | 'quantity'
}) {
  const [width, setWidth] = useState(0)
  const points = useMemo(() => data.map((point) => ({
    ...point, time: Date.parse(`${point.start}T00:00:00Z`)
  })), [data])
  const start = points[0]?.time ?? 0
  const end = points.at(-1)?.time ?? start
  const sameMonth = data[0]?.start.slice(0, 7) === data.at(-1)?.start.slice(0, 7)
  // Keep a lone first-of-month point on the left; no future value is added.
  const domainEnd = Math.max(end, start + DAY)
  const tickCount = Math.max(2, Math.min(7, Math.floor((width - 64) / 80) + 1))
  const ticks = useMemo(() => {
    if (!points.length) return []
    if (points.length === 1) return [start]
    const gap = (end - start) / (tickCount - 1)
    const dates = [start]
    for (const point of points.slice(1, -1)) {
      const day = new Date(point.time).getUTCDate()
      const calendarTick = points.length <= 7 || (points.length <= 45
        ? day === 1 || day % 5 === 0
        : day === 1 || (points.length <= 100 && day === 15))
      if (calendarTick && dates.length < tickCount - 1 &&
          point.time - dates[dates.length - 1] >= gap * .8 &&
          end - point.time >= gap * .7) dates.push(point.time)
    }
    return [...dates, end]
  }, [points, tickCount, start, end])

  return (
    <div className="v3-chart-wrap" aria-label="Линейный график продаж по дням">
      <ResponsiveContainer width="100%" height="100%" onResize={setWidth}>
        <ComposedChart
          accessibilityLayer
          aria-label="Продажи по дням: используйте стрелки для просмотра значений"
          data={points}
          margin={{ top: 16, right: 12, left: 0, bottom: 8 }}
        >
          <CartesianGrid vertical={false} stroke="#e5e9f2" />
          <XAxis
            dataKey="time"
            type="number"
            scale="time"
            domain={[start, domainEnd]}
            ticks={ticks}
            interval={0}
            axisLine={false}
            tickLine={false}
            height={38}
            tick={({ x, y, payload }) => (
              <text
                x={x} y={Number(y) + 22}
                textAnchor={payload.value === start ? 'start' : payload.value === end ? 'end' : 'middle'}
                fill="#36425e" fontSize={14}
              >
                {sameMonth && payload.value !== start && payload.value !== end
                  ? new Date(payload.value).getUTCDate()
                  : dateFormat.format(payload.value)}
              </text>
            )}
          />
          <YAxis
            width={64}
            domain={[0, 'auto']}
            axisLine={false}
            tickLine={false}
            tickCount={5}
            tick={({ x, y, payload }) => (
              <text x={Number(x) - 8} y={y} textAnchor="end" dominantBaseline="central" fill="#36425e" fontSize={14}>
                {axisAmount(payload.value)}
              </text>
            )}
            allowDecimals={unit === 'rub'}
          />
          <Tooltip
            isAnimationActive={false}
            wrapperStyle={{ maxWidth: '100%' }}
            cursor={{ stroke: '#98a6ce', strokeDasharray: '4 4' }}
            content={({ active, payload }) => {
              const point: FlowPeriod | undefined = payload?.[0]?.payload
              return active && point ? (
                <div className="v3-chart-tooltip" role="status">
                  <span>{point.range}</span>
                  <strong>{money(point.sales)} ₽</strong>
                  <span>{point.quantity} шт. <span className="v3-tooltip-count">· операций: {point.count}</span></span>
                </div>
              ) : null
            }}
          />
          <Area
            type="linear"
            dataKey={unit === 'rub' ? 'sales' : 'quantity'}
            stroke="none"
            fill="#3046bf"
            fillOpacity={0.045}
            tooltipType="none"
            activeDot={false}
            isAnimationActive={false}
          />
          <Line
            type="linear"
            dataKey={unit === 'rub' ? 'sales' : 'quantity'}
            stroke="#3046bf"
            strokeWidth={2.5}
            dot={({ cx, cy, payload }) => (
              <circle key={payload.key} cx={cx} cy={cy} r={payload.count ? 3 : 0} fill="#fff" stroke="#3046bf" strokeWidth={2} />
            )}
            activeDot={{ r: 5, fill: '#fff', stroke: '#3046bf', strokeWidth: 2.5 }}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
