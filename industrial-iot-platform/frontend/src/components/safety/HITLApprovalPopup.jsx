import { useEffect, useRef, useState, useCallback } from 'react';
import { approveHitl, rejectHitl } from '../../services/api';

const WS_URL =
  window.location.protocol === 'https:'
    ? `wss://${window.location.host}/safety/ws`
    : `ws://${window.location.hostname}:8000/safety/ws`;

const RISK_COLORS = {
  LOW: '#22c55e',
  MEDIUM: '#f59e0b',
  HIGH: '#f97316',
  CRITICAL: '#ef4444',
};

function CountdownRing({ seconds, total }) {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const progress = (seconds / total) * circumference;

  return (
    <svg width="60" height="60" style={{ transform: 'rotate(-90deg)' }}>
      <circle cx="30" cy="30" r={radius} fill="none" stroke="#1e293b" strokeWidth="4" />
      <circle
        cx="30"
        cy="30"
        r={radius}
        fill="none"
        stroke={seconds <= 10 ? '#ef4444' : '#6366f1'}
        strokeWidth="4"
        strokeDasharray={circumference}
        strokeDashoffset={circumference - progress}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.3s ease' }}
      />
      <text
        x="30"
        y="34"
        textAnchor="middle"
        fill={seconds <= 10 ? '#ef4444' : '#e2e8f0'}
        fontSize="13"
        fontWeight="700"
        style={{ transform: 'rotate(90deg)', transformOrigin: '30px 30px' }}
      >
        {seconds}s
      </text>
    </svg>
  );
}

function PopupCard({ req, onApprove, onReject, onTimeout }) {
  const [seconds, setSeconds] = useState(req.deadline_seconds || 60);
  const totalSeconds = req.deadline_seconds || 60;

  useEffect(() => {
    if (seconds <= 0) {
      onTimeout();
      return;
    }
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds, onTimeout]);

  const riskColor = RISK_COLORS[req.risk_level] || '#6366f1';

  return (
    <div
      className="hitl-card"
      style={{
        background: 'linear-gradient(145deg, #0f172a 0%, #1e293b 100%)',
        border: `1px solid ${riskColor}40`,
        borderLeft: `4px solid ${riskColor}`,
        borderRadius: '16px',
        padding: '24px',
        width: '420px',
        boxShadow: `0 25px 60px rgba(0,0,0,0.6), 0 0 0 1px ${riskColor}20`,
        backdropFilter: 'blur(20px)',
        animation: 'slideInRight 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span
              style={{
                background: `${riskColor}20`,
                color: riskColor,
                fontSize: '10px',
                fontWeight: '700',
                padding: '3px 8px',
                borderRadius: '20px',
                letterSpacing: '1px',
                border: `1px solid ${riskColor}40`,
              }}
            >
              ⚠ {req.risk_level} RISK
            </span>
            <span
              style={{
                background: '#6366f120',
                color: '#818cf8',
                fontSize: '10px',
                fontWeight: '700',
                padding: '3px 8px',
                borderRadius: '20px',
                letterSpacing: '1px',
                border: '1px solid #6366f140',
              }}
            >
              HITL REQUIRED
            </span>
          </div>
          <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: '#f1f5f9' }}>
            {req.machine_name}
          </h3>
          <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#64748b' }}>{req.machine_id}</p>
        </div>
        <CountdownRing seconds={seconds} total={totalSeconds} />
      </div>

      {/* Action */}
      <div
        style={{
          background: '#ffffff08',
          border: '1px solid #ffffff10',
          borderRadius: '10px',
          padding: '12px 14px',
          marginBottom: '14px',
        }}
      >
        <p
          style={{
            margin: '0 0 6px',
            fontSize: '10px',
            color: '#64748b',
            letterSpacing: '1px',
            fontWeight: '600',
            textTransform: 'uppercase',
          }}
        >
          Proposed Action
        </p>
        <p style={{ margin: 0, fontSize: '13px', color: '#cbd5e1', lineHeight: '1.5' }}>{req.action}</p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginBottom: '14px' }}>
        <div style={{ textAlign: 'center', background: '#ffffff06', borderRadius: '10px', padding: '10px 6px' }}>
          <p style={{ margin: '0 0 4px', fontSize: '10px', color: '#64748b' }}>Risk Score</p>
          <p style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: riskColor }}>
            {(req.risk_score || 50).toFixed(0)}
          </p>
        </div>
        <div style={{ textAlign: 'center', background: '#ffffff06', borderRadius: '10px', padding: '10px 6px' }}>
          <p style={{ margin: '0 0 4px', fontSize: '10px', color: '#64748b' }}>Savings</p>
          <p style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: '#22c55e' }}>
            ${(req.estimated_savings_usd || 0).toLocaleString()}
          </p>
        </div>
        <div style={{ textAlign: 'center', background: '#ffffff06', borderRadius: '10px', padding: '10px 6px' }}>
          <p style={{ margin: '0 0 4px', fontSize: '10px', color: '#64748b' }}>Downtime</p>
          <p style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: '#f59e0b' }}>
            {(req.estimated_downtime_hours || 0).toFixed(1)}h
          </p>
        </div>
      </div>

      {/* Rationale */}
      <p style={{ margin: '0 0 16px', fontSize: '12px', color: '#94a3b8', lineHeight: '1.6' }}>
        {req.rationale}
      </p>

      {/* Buttons */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        <button
          id={`hitl-reject-${req.request_id?.slice(0, 8)}`}
          onClick={onReject}
          style={{
            background: 'transparent',
            border: '1px solid #ef444440',
            borderRadius: '10px',
            padding: '12px',
            color: '#ef4444',
            fontSize: '13px',
            fontWeight: '600',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = '#ef444415';
            e.currentTarget.style.borderColor = '#ef4444';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.borderColor = '#ef444440';
          }}
        >
          ✕ Reject Action
        </button>
        <button
          id={`hitl-approve-${req.request_id?.slice(0, 8)}`}
          onClick={onApprove}
          style={{
            background: 'linear-gradient(135deg, #22c55e, #16a34a)',
            border: 'none',
            borderRadius: '10px',
            padding: '12px',
            color: '#fff',
            fontSize: '13px',
            fontWeight: '700',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            boxShadow: '0 4px 15px rgba(34,197,94,0.3)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-1px)';
            e.currentTarget.style.boxShadow = '0 6px 20px rgba(34,197,94,0.4)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 4px 15px rgba(34,197,94,0.3)';
          }}
        >
          ✓ Approve Action
        </button>
      </div>
    </div>
  );
}

export function HITLApprovalPopup({ onApprove, onReject, hitlRequests = [] }) {
  const [queue, setQueue] = useState([]);
  const wsRef = useRef(null);

  useEffect(() => {
    if (hitlRequests.length > 0) {
      setQueue((prev) => {
        const existingIds = new Set(prev.map((r) => r.request_id));
        const newReqs = hitlRequests.filter((r) => r.status === 'PENDING' && !existingIds.has(r.request_id));
        return [...prev, ...newReqs];
      });
    }
  }, [hitlRequests]);

  const removeFromQueue = useCallback((requestId) => {
    setQueue((q) => q.filter((r) => r.request_id !== requestId));
  }, []);

  const handleApprove = useCallback(
    async (requestId) => {
      try {
        await approveHitl(requestId);
        if (onApprove) onApprove(requestId);
      } catch (err) {
        console.warn('Approve call failed:', err);
      }
      removeFromQueue(requestId);
    },
    [onApprove, removeFromQueue]
  );

  const handleReject = useCallback(
    async (requestId) => {
      try {
        await rejectHitl(requestId);
        if (onReject) onReject(requestId);
      } catch (err) {
        console.warn('Reject call failed:', err);
      }
      removeFromQueue(requestId);
    },
    [onReject, removeFromQueue]
  );

  const handleTimeout = useCallback(
    (requestId) => {
      removeFromQueue(requestId);
    },
    [removeFromQueue]
  );

  useEffect(() => {
    let reconnectTimeout;

    const connect = () => {
      try {
        const ws = new WebSocket(WS_URL);
        wsRef.current = ws;

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.event === 'hitl_request') {
              const req = msg.data;
              setQueue((q) => {
                if (q.some((r) => r.request_id === req.request_id)) return q;
                return [...q, req];
              });
            } else if (msg.event === 'hitl_resolved') {
              removeFromQueue(msg.data.request_id);
            }
          } catch (e) {
            console.error('WS message parse error:', e);
          }
        };

        ws.onerror = () => {};
        ws.onclose = () => {
          reconnectTimeout = setTimeout(connect, 4000);
        };
      } catch (e) {
        console.error('WS connection error:', e);
      }
    };

    connect();
    return () => {
      clearTimeout(reconnectTimeout);
      wsRef.current?.close();
    };
  }, [removeFromQueue]);

  if (queue.length === 0) return null;

  return (
    <>
      <style>{`
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(60px) scale(0.95); }
          to   { opacity: 1; transform: translateX(0)    scale(1);    }
        }
      `}</style>
      <div
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 9999,
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          alignItems: 'flex-end',
          maxHeight: '90vh',
          overflowY: 'auto',
          pointerEvents: 'none',
        }}
      >
        {queue.slice(0, 3).map((req) => (
          <div key={req.request_id} style={{ pointerEvents: 'all' }}>
            <PopupCard
              req={req}
              onApprove={() => handleApprove(req.request_id)}
              onReject={() => handleReject(req.request_id)}
              onTimeout={() => handleTimeout(req.request_id)}
            />
          </div>
        ))}
      </div>
    </>
  );
}
