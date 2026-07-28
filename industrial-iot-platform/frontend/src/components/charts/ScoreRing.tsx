import { cn, getHealthScoreColor } from '@/lib/utils'

interface ScoreRingProps {
  score: number
  size?: number
  strokeWidth?: number
  label?: string
  className?: string
}

export function ScoreRing({ score, size = 120, strokeWidth = 10, label, className }: ScoreRingProps) {
  const r = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * r
  const filled = circumference * (score / 100)
  const color = getHealthScoreColor(score)

  return (
    <div className={cn('flex flex-col items-center', className)}>
      <svg width={size} height={size} className="score-ring-svg">
        <circle
          className="score-ring-track"
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={strokeWidth}
        />
        <circle
          className="score-ring-fill"
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={strokeWidth}
          stroke={color}
          strokeDasharray={circumference}
          strokeDashoffset={circumference - filled}
        />
        <text
          x={size / 2}
          y={size / 2 + 2}
          textAnchor="middle"
          dominantBaseline="middle"
          fill={color}
          fontSize={size / 4.5}
          fontWeight="700"
          fontFamily="Inter, sans-serif"
          style={{ transform: 'rotate(90deg)', transformOrigin: 'center' }}
        >
          {Math.round(score)}
        </text>
        <text
          x={size / 2}
          y={size / 2 + size / 6}
          textAnchor="middle"
          fill="hsl(215 20% 55%)"
          fontSize={size / 9}
          fontFamily="Inter, sans-serif"
          style={{ transform: 'rotate(90deg)', transformOrigin: 'center' }}
        >
          / 100
        </text>
      </svg>
      {label && (
        <span className="text-xs text-muted-foreground mt-1 font-medium">{label}</span>
      )}
    </div>
  )
}
