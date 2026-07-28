import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Activity,
  Cpu,
  TrendingDown,
  AlertTriangle,
  ClipboardList,
  FileText,
  Zap,
  Server,
  RefreshCw,
  Sliders,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface SidebarProps {
  onTriggerDemo?: () => void
  isProcessing?: boolean
}

export function Sidebar({ onTriggerDemo, isProcessing }: SidebarProps) {
  const location = useLocation()

  const links = [
    { name: 'Plant Overview', href: '/', icon: Zap },
    { name: 'Machine Overview', href: '/machines', icon: Cpu },
    { name: 'Live Telemetry', href: '/telemetry', icon: Activity },
    { name: 'Health Timeline', href: '/timeline', icon: TrendingDown },
    { name: 'Failure Predictions', href: '/predictions', icon: AlertTriangle },
    { name: 'Maintenance Queue', href: '/queue', icon: ClipboardList },
    { name: 'Health Report', href: '/report', icon: FileText },
  ]

  return (
    <aside className="w-64 border-r border-border/50 bg-card/40 backdrop-blur-md flex flex-col justify-between h-screen sticky top-0">
      <div>
        {/* Logo / Header */}
        <div className="p-5 border-b border-border/50 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/20 border border-primary/40 flex items-center justify-center text-primary shadow-[0_0_15px_rgba(6,182,212,0.25)]">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-sm text-foreground tracking-tight">Industrial AI</h1>
            <p className="text-[10px] text-muted-foreground font-mono">LANGGRAPH SWARM</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-3 space-y-1">
          <div className="px-3 py-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
            Control & Monitoring
          </div>
          {links.map((link) => {
            const Icon = link.icon
            const active = location.pathname === link.href
            return (
              <Link
                key={link.href}
                to={link.href}
                className={cn('sidebar-link', active && 'active')}
              >
                <Icon className={cn('w-4 h-4', active ? 'text-primary' : 'text-muted-foreground')} />
                <span className="font-medium text-xs">{link.name}</span>
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Trigger Simulation Button */}
      <div className="p-4 border-t border-border/50 space-y-3">
        <div className="p-3 rounded-lg bg-secondary/30 border border-border/30 text-xs">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold mb-1">
            <span className="status-dot status-running" />
            <span>OFFLINE MLX ACTIVE</span>
          </div>
          <p className="text-[11px] text-muted-foreground">Qwen3.5-4B-8bit @ localhost:8080</p>
        </div>

        <button
          onClick={onTriggerDemo}
          disabled={isProcessing}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-primary text-primary-foreground font-semibold rounded-lg text-xs hover:bg-primary/90 transition-all disabled:opacity-50 shadow-[0_0_15px_rgba(6,182,212,0.3)]"
        >
          <RefreshCw className={cn('w-3.5 h-3.5', isProcessing && 'animate-spin')} />
          <span>{isProcessing ? 'Agent Swarm Executing...' : 'Simulate Telemetry Batch'}</span>
        </button>
      </div>
    </aside>
  )
}
