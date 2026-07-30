const VERDICT_META = {
  APPROVED: { label: 'APPROVED', color: '#22c55e', bg: '#22c55e15', icon: '✓' },
  VETOED:   { label: 'VETOED',   color: '#ef4444', bg: '#ef444415', icon: '⊘' },
  HITL_REQUIRED: { label: 'HITL', color: '#f59e0b', bg: '#f59e0b15', icon: '👤' },
};

const STATUS_META = {
  PENDING:   { color: '#f59e0b', label: 'Pending' },
  APPROVED:  { color: '#22c55e', label: 'Approved' },
  REJECTED:  { color: '#ef4444', label: 'Rejected' },
  TIMED_OUT: { color: '#94a3b8', label: 'Timed Out' },
};

function VerdictBadge({ verdict }) {
  const meta = VERDICT_META[verdict] || VERDICT_META.HITL_REQUIRED;
  return (
    <span
      style={{
        background: meta.bg,
        color: meta.color,
        border: `1px solid ${meta.color}40`,
        borderRadius: '20px',
        padding: '3px 10px',
        fontSize: '10px',
        fontWeight: '700',
        letterSpacing: '1px',
      }}
    >
      {meta.icon} {meta.label}
    </span>
  );
}

function DecisionRow({ decision }) {
  const meta = VERDICT_META[decision.verdict] || VERDICT_META.HITL_REQUIRED;

  return (
    <div
      style={{
        background: '#ffffff04',
        border: `1px solid ${meta.color}25`,
        borderLeft: `3px solid ${meta.color}`,
        borderRadius: '10px',
        padding: '14px 16px',
        marginBottom: '8px',
        transition: 'background 0.2s',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
        <div>
          <p style={{ margin: '0 0 2px', fontSize: '13px', fontWeight: '700', color: '#f1f5f9' }}>
            {decision.machine_name || decision.machine_id}
          </p>
          <p style={{ margin: 0, fontSize: '10px', color: '#64748b' }}>{decision.machine_id}</p>
        </div>
        <VerdictBadge verdict={decision.verdict} />
      </div>

      <p style={{ margin: '0 0 10px', fontSize: '12px', color: '#94a3b8', lineHeight: '1.5' }}>
        <strong style={{ color: '#64748b' }}>Action: </strong>
        {decision.action}
      </p>

      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '11px', color: '#64748b' }}>
          Risk: <strong style={{ color: '#e2e8f0' }}>{(decision.risk_score || 0).toFixed(0)}/100</strong>
        </span>
        <span style={{ fontSize: '11px', color: '#64748b' }}>
          Savings:{' '}
          <strong style={{ color: '#22c55e' }}>
            ${(decision.estimated_savings_usd || 0).toLocaleString()}
          </strong>
        </span>
        <span style={{ fontSize: '11px', color: '#64748b' }}>
          Downtime:{' '}
          <strong style={{ color: '#f59e0b' }}>
            {(decision.estimated_downtime_hours || 0).toFixed(1)}h
          </strong>
        </span>
      </div>

      {decision.verdict === 'VETOED' && decision.veto_reason && (
        <div
          style={{
            marginTop: '10px',
            background: '#ef444410',
            border: '1px solid #ef444430',
            borderRadius: '6px',
            padding: '8px 10px',
            fontSize: '11px',
            color: '#fca5a5',
          }}
        >
          <strong>Veto Reason:</strong> {decision.veto_reason}
        </div>
      )}

      {decision.rationale && (
        <p style={{ margin: '8px 0 0', fontSize: '11px', color: '#64748b', lineHeight: '1.5', fontStyle: 'italic' }}>
          {decision.rationale}
        </p>
      )}
    </div>
  );
}

function HITLRow({ req }) {
  const statusMeta = STATUS_META[req.status] || STATUS_META.PENDING;

  return (
    <div
      style={{
        background: '#ffffff04',
        border: '1px solid #f59e0b25',
        borderLeft: '3px solid #f59e0b',
        borderRadius: '10px',
        padding: '14px 16px',
        marginBottom: '8px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
        <p style={{ margin: 0, fontSize: '13px', fontWeight: '700', color: '#f1f5f9' }}>
          {req.machine_name || req.machine_id}
        </p>
        <span
          style={{
            background: `${statusMeta.color}15`,
            color: statusMeta.color,
            border: `1px solid ${statusMeta.color}40`,
            borderRadius: '20px',
            padding: '2px 9px',
            fontSize: '10px',
            fontWeight: '700',
          }}
        >
          {statusMeta.label}
        </span>
      </div>
      <p style={{ margin: '0 0 6px', fontSize: '12px', color: '#94a3b8' }}>{req.action}</p>
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '11px', color: '#64748b' }}>
          Risk Score: <strong style={{ color: '#e2e8f0' }}>{(req.risk_score || 0).toFixed(0)}</strong>
        </span>
        <span style={{ fontSize: '11px', color: '#64748b' }}>
          Savings:{' '}
          <strong style={{ color: '#22c55e' }}>${(req.estimated_savings_usd || 0).toLocaleString()}</strong>
        </span>
        {req.resolved_by && (
          <span style={{ fontSize: '11px', color: '#64748b' }}>
            By: <strong style={{ color: '#e2e8f0' }}>{req.resolved_by}</strong>
          </span>
        )}
      </div>
    </div>
  );
}

export function SafetyDecisionLog({ decisions = {}, hitlRequests = [] }) {
  const decisionList = Object.values(decisions);
  const approved = decisionList.filter((d) => d.verdict === 'APPROVED');
  const vetoed = decisionList.filter((d) => d.verdict === 'VETOED');
  const hitlDecisions = decisionList.filter((d) => d.verdict === 'HITL_REQUIRED');
  const totalSavings = decisionList.reduce((s, d) => s + (d.estimated_savings_usd || 0), 0);

  if (decisionList.length === 0 && hitlRequests.length === 0) {
    return (
      <div
        style={{
          background: '#ffffff06',
          border: '1px solid #ffffff10',
          borderRadius: '12px',
          padding: '32px',
          textAlign: 'center',
          color: '#64748b',
        }}
      >
        <div style={{ fontSize: '40px', marginBottom: '12px' }}>🛡️</div>
        <p style={{ margin: 0, fontSize: '14px' }}>
          No safety evaluations yet. Trigger the AI Pipeline to analyze telemetry and evaluate actions.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '24px' }}>
        {[
          { label: 'Auto-Approved', value: approved.length, color: '#22c55e', icon: '✓' },
          { label: 'Vetoed', value: vetoed.length, color: '#ef4444', icon: '⊘' },
          { label: 'HITL Required', value: hitlDecisions.length, color: '#f59e0b', icon: '👤' },
          { label: 'Total Savings', value: `$${totalSavings.toLocaleString()}`, color: '#6366f1', icon: '💰' },
        ].map((card) => (
          <div
            key={card.label}
            style={{
              background: `${card.color}10`,
              border: `1px solid ${card.color}30`,
              borderRadius: '12px',
              padding: '16px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '22px', marginBottom: '4px' }}>{card.icon}</div>
            <div style={{ fontSize: '22px', fontWeight: '800', color: card.color }}>{card.value}</div>
            <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>{card.label}</div>
          </div>
        ))}
      </div>

      {/* Decision list */}
      {decisionList.length > 0 && (
        <>
          <h4
            style={{
              margin: '0 0 12px',
              fontSize: '13px',
              color: '#64748b',
              letterSpacing: '1px',
              textTransform: 'uppercase',
            }}
          >
            Safety Evaluations
          </h4>
          {decisionList.map((d, i) => (
            <DecisionRow key={d.decision_id || i} decision={d} />
          ))}
        </>
      )}

      {/* HITL Audit Trail */}
      {hitlRequests.length > 0 && (
        <>
          <h4
            style={{
              margin: '20px 0 12px',
              fontSize: '13px',
              color: '#64748b',
              letterSpacing: '1px',
              textTransform: 'uppercase',
            }}
          >
            HITL Audit Trail
          </h4>
          {hitlRequests.map((r, i) => (
            <HITLRow key={r.request_id || i} req={r} />
          ))}
        </>
      )}
    </div>
  );
}
