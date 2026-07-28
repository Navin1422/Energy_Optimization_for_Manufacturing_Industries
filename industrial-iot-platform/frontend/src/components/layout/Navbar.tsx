import { useSystemHealth } from '@/hooks/useApi'
import { Activity, ShieldCheck, Server, Database, Network } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Navbar() {
  const { data: health } = useSystemHealth()

  const services = health?.services || {}

  return (
    <header className="h-16 border-b border-border/50 bg-card/20 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-10">
      <div className="flex items-center gap-3">
        <h2 className="font-semibold text-sm tracking-wide text-foreground">
          Autonomous Energy & Predictive Maintenance Platform
        </h2>
        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-primary/10 text-primary border border-primary/20">
          Plant-01: Main Refinery
        </span>
      </div>

      {/* Service Health Indicators */}
      <div className="flex items-center gap-4 text-xs font-mono">
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <Server className="w-3.5 h-3.5" />
          <span>MLX:</span>
          <span className="text-emerald-400">ONLINE</span>
        </div>

        <div className="flex items-center gap-1.5 text-muted-foreground">
          <Database className="w-3.5 h-3.5" />
          <span>Redis:</span>
          <span className={cn(services.redis === 'healthy' ? 'text-emerald-400' : 'text-amber-400')}>
            {services.redis === 'healthy' ? 'HEALTHY' : 'DOWN'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-muted-foreground">
          <Network className="w-3.5 h-3.5" />
          <span>Neo4j:</span>
          <span className={cn(services.neo4j === 'healthy' ? 'text-emerald-400' : 'text-amber-400')}>
            {services.neo4j === 'healthy' ? 'HEALTHY' : 'DOWN'}
          </span>
        </div>

        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[11px] font-sans font-medium">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>100% Offline Mode</span>
        </div>
      </div>
    </header>
  )
}
