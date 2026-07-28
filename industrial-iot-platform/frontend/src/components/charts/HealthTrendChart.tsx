import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts'
import type { HealthTrendEntry } from '@/types'
import { getHealthScoreColor } from '@/lib/utils'

interface HealthTrendChartProps {
  data: HealthTrendEntry[]
  machineId?: string
}

function formatTime(ts: string) {
  try {
    const d = new Date(ts)
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`
  } catch {
    return ts
  }
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  const score = payload[0]?.value as number
  return (
    <div className="glass-card p-2.5 text-xs border-primary/20">
      <div className="text-muted-foreground mb-1">{label}</div>
      <div className="font-semibold" style={{ color: getHealthScoreColor(score) }}>
        Health: {score?.toFixed(1)}
      </div>
      <div className="text-muted-foreground">{payload[0]?.payload?.risk_level}</div>
    </div>
  )
}

export function HealthTrendChart({ data }: HealthTrendChartProps) {
  const chartData = data.map((d) => ({
    time: formatTime(d.timestamp),
    score: d.health_score,
    risk_level: d.risk_level,
  }))

  const lastScore = data[data.length - 1]?.health_score ?? 100
  const color = getHealthScoreColor(lastScore)

  return (
    <ResponsiveContainer width="100%" height={200}>
      <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="healthGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={color} stopOpacity={0.3} />
            <stop offset="95%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(217 33% 17%)" />
        <XAxis
          dataKey="time"
          tick={{ fill: 'hsl(215 20% 55%)', fontSize: 10 }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          domain={[0, 100]}
          tick={{ fill: 'hsl(215 20% 55%)', fontSize: 10 }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip content={<CustomTooltip />} />
        <ReferenceLine y={70} stroke="hsl(245 58% 51% / 0.3)" strokeDasharray="4 4" />
        <ReferenceLine y={50} stroke="hsl(0 72% 51% / 0.3)" strokeDasharray="4 4" />
        <Area
          type="monotone"
          dataKey="score"
          stroke={color}
          strokeWidth={2}
          fill="url(#healthGrad)"
          dot={false}
          activeDot={{ r: 4, fill: color }}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
