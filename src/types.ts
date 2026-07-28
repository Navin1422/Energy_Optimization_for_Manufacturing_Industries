export type AgentState = 'monitoring' | 'reasoning' | 'veto'

export type AgentCard = {
  id: string
  name: string
  state: AgentState
  detail: string
}

export type TelemetryPoint = {
  label: string
  load: number
  timestamp: number
}

export type LogLine = {
  id: string
  time: string
  source: string
  message: string
  level: 'alert' | 'veto' | 'info' | 'exec'
}

export type AuditEntry = {
  id: string
  rule: string
  triggeredBy: string
  timestamp: string
  reason: string
  status: 'VETO' | 'CLEARED'
}

export type TariffRule = {
  window: string
  price: string
  status: string
  note: string
}
