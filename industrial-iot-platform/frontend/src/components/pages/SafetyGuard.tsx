import { useState, useEffect } from 'react'
import { SafetyDecisionLog } from '@/components/safety/SafetyDecisionLog'
import type { SafetyDecision, HITLRequest, SafetyStatsResponse } from '@/types'

const API_BASE = 'http://localhost:8000'

function StatCard({ label, value, color, icon, sub }: {
  label: string
  value: string | number
  color: string
  icon: string
  sub?: string
}) {
  return (
    <div style={{
      background: 'linear-gradient(145deg, #0f172a, #1e293b)',
      border: `1px solid ${color}25`,
      borderTop: `3px solid ${color}`,
      borderRadius: '16px',
      padding: '20px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      <div style={{
        position: 'absolute', top: '16px', right: '16px',
        fontSize: '28px', opacity: 0.15,
      }}>{icon}</div>
      <p style={{ margin: '0 0 8px', fontSize: '11px', color: '#64748b', letterSpacing: '1px', textTransform: 'uppercase', fontWeight: '600' }}>
        {label}
      </p>
      <p style={{ margin: '0', fontSize: '32px', fontWeight: '800', color }}>
        {value}
      </p>
      {sub && <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#475569' }}>{sub}</p>}
    </div>
  )
}

export function SafetyGuard() {
  const [decisions, setDecisions] = useState<Record<string, SafetyDecision>>({})
  const [hitlRequests, setHitlRequests] = useState<HITLRequest[]>([])
  const [stats, setStats] = useState<SafetyStatsResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<string | null>(null)

  const fetchData = async () => {
    setLoading(true)
    try {
      const [pendingRes, historyRes, statsRes] = await Promise.all([
        fetch(`${API_BASE}/safety/pending`),
        fetch(`${API_BASE}/safety/history`),
        fetch(`${API_BASE}/safety/stats`),
      ])

      if (historyRes.ok) {
        const history: HITLRequest[] = await historyRes.json()
        setHitlRequests(history)
      }
      if (statsRes.ok) {
        setStats(await statsRes.json())
      }

      setLastUpdated(new Date().toLocaleTimeString())
    } catch {
      // Backend offline — show placeholder state
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 15000)
    return () => clearInterval(interval)
  }, [])

  const totalDecisions = Object.values(decisions).length
  const approved = Object.values(decisions).filter((d) => d.verdict === 'APPROVED').length
  const vetoed = Object.values(decisions).filter((d) => d.verdict === 'VETOED').length
  const hitl = Object.values(decisions).filter((d) => d.verdict === 'HITL_REQUIRED').length
  const totalSavings = Object.values(decisions).reduce((s, d) => s + d.estimated_savings_usd, 0)

  return (
    <div style={{ padding: '0', color: '#e2e8f0' }}>
      {/* Hero Header */}
      <div style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e0938 50%, #0f172a 100%)',
        borderBottom: '1px solid #6366f120',
        padding: '28px 32px',
        marginBottom: '28px',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Animated background glow */}
        <div style={{
          position: 'absolute', top: '-60px', right: '-60px',
          width: '200px', height: '200px',
          background: 'radial-gradient(circle, #6366f130 0%, transparent 70%)',
          borderRadius: '50%',
          animation: 'pulse 4s ease-in-out infinite',
        }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <div style={{
                width: '40px', height: '40px',
                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                borderRadius: '10px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '20px',
                boxShadow: '0 4px 15px rgba(99,102,241,0.4)',
              }}>
                🛡️
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: '22px', fontWeight: '800', color: '#f1f5f9' }}>
                  Machine Safety Guard Agent
                </h1>
                <p style={{ margin: 0, fontSize: '12px', color: '#6366f1' }}>
                  Powered by Gemini 2.5 Flash · OpenRouter
                </p>
              </div>
            </div>
            <p style={{ margin: '0', fontSize: '13px', color: '#64748b', maxWidth: '560px', lineHeight: '1.6' }}>
              Independent validator and veto gatekeeper for all maintenance recommendations.
              Classifies actions as <strong style={{ color: '#22c55e' }}>APPROVED</strong>,{' '}
              <strong style={{ color: '#ef4444' }}>VETOED</strong>, or{' '}
              <strong style={{ color: '#f59e0b' }}>HITL_REQUIRED</strong> based on industrial safety rules.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
            <button
              id="safety-refresh-btn"
              onClick={fetchData}
              disabled={loading}
              style={{
                background: loading ? '#1e293b' : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                border: 'none',
                borderRadius: '10px',
                padding: '10px 20px',
                color: '#fff',
                fontSize: '13px',
                fontWeight: '600',
                cursor: loading ? 'wait' : 'pointer',
                transition: 'all 0.2s',
                boxShadow: loading ? 'none' : '0 4px 15px rgba(99,102,241,0.35)',
              }}
            >
              {loading ? '⟳ Refreshing...' : '↻ Refresh'}
            </button>
            {lastUpdated && (
              <p style={{ margin: 0, fontSize: '10px', color: '#475569' }}>
                Last updated: {lastUpdated}
              </p>
            )}
          </div>
        </div>
      </div>

      <div style={{ padding: '0 32px 32px' }}>
        {/* Agent Status Banner */}
        <div style={{
          background: 'linear-gradient(135deg, #6366f110, #8b5cf610)',
          border: '1px solid #6366f130',
          borderRadius: '12px',
          padding: '14px 18px',
          marginBottom: '24px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
        }}>
          <div style={{
            width: '8px', height: '8px', borderRadius: '50%',
            background: '#6366f1',
            boxShadow: '0 0 8px #6366f1',
            animation: 'pulse 2s ease-in-out infinite',
          }} />
          <span style={{ fontSize: '13px', color: '#a5b4fc', fontWeight: '600' }}>
            Safety Guard Agent Active
          </span>
          <span style={{ fontSize: '12px', color: '#64748b', marginLeft: '4px' }}>
            · WebSocket: <code style={{ color: '#818cf8', background: '#6366f110', padding: '1px 6px', borderRadius: '4px' }}>
              ws://localhost:8000/safety/ws
            </code>
          </span>
          {stats && (
            <span style={{ fontSize: '12px', color: '#64748b', marginLeft: 'auto' }}>
              {stats.active_ws_connections} client{stats.active_ws_connections !== 1 ? 's' : ''} connected
            </span>
          )}
        </div>

        {/* Stats Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: '16px',
          marginBottom: '28px',
        }}>
          <StatCard label="Total Evaluated" value={totalDecisions} color="#6366f1" icon="🔍" />
          <StatCard label="Auto-Approved" value={approved} color="#22c55e" icon="✅" sub="Low-risk" />
          <StatCard label="Vetoed" value={vetoed} color="#ef4444" icon="🚫" sub="Blocked" />
          <StatCard label="HITL Pending" value={stats?.pending ?? hitl} color="#f59e0b" icon="👤" sub="Awaiting human" />
          <StatCard
            label="Total Savings"
            value={`$${totalSavings.toLocaleString()}`}
            color="#10b981"
            icon="💰"
            sub="Estimated USD"
          />
        </div>

        {/* Decision log */}
        <div style={{
          background: 'linear-gradient(145deg, #0f172a, #1a2540)',
          border: '1px solid #ffffff0d',
          borderRadius: '16px',
          padding: '24px',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div>
              <h2 style={{ margin: '0 0 4px', fontSize: '16px', fontWeight: '700', color: '#f1f5f9' }}>
                Safety Evaluation Log
              </h2>
              <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>
                All Gemini verdicts from this session's pipeline run
              </p>
            </div>
            {totalDecisions > 0 && (
              <div style={{
                background: '#6366f115',
                border: '1px solid #6366f130',
                borderRadius: '8px',
                padding: '6px 12px',
                fontSize: '12px',
                color: '#818cf8',
              }}>
                {totalDecisions} decision{totalDecisions !== 1 ? 's' : ''}
              </div>
            )}
          </div>

          <SafetyDecisionLog decisions={decisions} hitlRequests={hitlRequests} />
        </div>

        {/* Veto Rules Reference */}
        <div style={{
          marginTop: '24px',
          background: '#0f172a',
          border: '1px solid #ffffff08',
          borderRadius: '16px',
          padding: '24px',
        }}>
          <h3 style={{ margin: '0 0 16px', fontSize: '14px', fontWeight: '700', color: '#f1f5f9' }}>
            🔒 Agent Veto Rules (Gemini System Prompt)
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            {[
              { color: '#ef4444', title: 'Auto-VETO Conditions', rules: [
                'Emergency shutdown of the only coolant source',
                'Load-cut drops plant capacity below 40%',
                'Action on machine with health score > 85',
                'Contradictory actions (e.g., load increase on overheating machine)',
                '>72 hour downtime during peak production',
              ]},
              { color: '#f59e0b', title: 'HITL Escalation Conditions', rules: [
                'Risk score between 60–80',
                'Estimated downtime > 4 hours',
                'Cost savings > $10,000',
                'Critical machine full shutdown',
                'Action affects > 3 interconnected machines',
              ]},
            ].map((section) => (
              <div key={section.title} style={{
                background: `${section.color}08`,
                border: `1px solid ${section.color}20`,
                borderRadius: '10px',
                padding: '16px',
              }}>
                <h4 style={{ margin: '0 0 12px', fontSize: '12px', color: section.color, letterSpacing: '1px', textTransform: 'uppercase' }}>
                  {section.title}
                </h4>
                <ul style={{ margin: 0, padding: '0 0 0 16px' }}>
                  {section.rules.map((rule, i) => (
                    <li key={i} style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '6px', lineHeight: '1.5' }}>
                      {rule}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.7; transform: scale(1.05); }
        }
      `}</style>
    </div>
  )
}
