import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import type { ProcessedMachineTelemetry } from '@/types'

interface TelemetryChartsProps {
  machines: ProcessedMachineTelemetry[]
}

function toChartData(machines: ProcessedMachineTelemetry[]) {
  return machines.map((m) => ({
    name: m.machine_name,
    temp: m.temperature_c,
    vib: m.vibration_mms,
    power: m.power_kw,
    load: m.load_pct,
  }))
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-card p-2.5 text-xs space-y-1">
      <div className="text-foreground font-medium mb-1">{label}</div>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-muted-foreground">{p.name}:</span>
          <span className="font-medium" style={{ color: p.color }}>
            {p.value?.toFixed(1) ?? '—'}
          </span>
        </div>
      ))}
    </div>
  )
}

export function TemperatureChart({ machines }: TelemetryChartsProps) {
  const data = toChartData(machines)
  return (
    <ResponsiveContainer width="100%" height={180}>
      <LineChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(217 33% 17%)" />
        <XAxis dataKey="name" tick={{ fill: 'hsl(215 20% 55%)', fontSize: 10 }} tickLine={false} axisLine={false} />
        <YAxis tick={{ fill: 'hsl(215 20% 55%)', fontSize: 10 }} tickLine={false} axisLine={false} unit="°C" />
        <Tooltip content={<CustomTooltip />} />
        <Line type="monotone" dataKey="temp" stroke="#f59e0b" strokeWidth={2} dot={{ r: 4, fill: '#f59e0b' }} name="Temp (°C)" />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function VibrationChart({ machines }: TelemetryChartsProps) {
  const data = toChartData(machines)
  return (
    <ResponsiveContainer width="100%" height={180}>
      <LineChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(217 33% 17%)" />
        <XAxis dataKey="name" tick={{ fill: 'hsl(215 20% 55%)', fontSize: 10 }} tickLine={false} axisLine={false} />
        <YAxis tick={{ fill: 'hsl(215 20% 55%)', fontSize: 10 }} tickLine={false} axisLine={false} unit=" mm/s" />
        <Tooltip content={<CustomTooltip />} />
        <Line type="monotone" dataKey="vib" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 4, fill: '#8b5cf6' }} name="Vibration (mm/s)" />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function PowerChart({ machines }: TelemetryChartsProps) {
  const data = toChartData(machines)
  return (
    <ResponsiveContainer width="100%" height={180}>
      <LineChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(217 33% 17%)" />
        <XAxis dataKey="name" tick={{ fill: 'hsl(215 20% 55%)', fontSize: 10 }} tickLine={false} axisLine={false} />
        <YAxis tick={{ fill: 'hsl(215 20% 55%)', fontSize: 10 }} tickLine={false} axisLine={false} unit=" kW" />
        <Tooltip content={<CustomTooltip />} />
        <Line type="monotone" dataKey="power" stroke="#06b6d4" strokeWidth={2} dot={{ r: 4, fill: '#06b6d4' }} name="Power (kW)" />
      </LineChart>
    </ResponsiveContainer>
  )
}
