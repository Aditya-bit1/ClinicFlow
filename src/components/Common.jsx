import { AlertTriangle } from 'lucide-react'
import { fmtMinutes, DETECTION_LIMITATION } from '../utils.js'

export const StatusBadge = ({ status }) => (
  <span className={`badge s-${status.toLowerCase().replace(/\s+/g, '-')}`}>{status}</span>
)

export const Wait = ({ minutes }) => <span>{fmtMinutes(minutes)}</span>

export const StatCard = ({ label, value, hint }) => (
  <div className="card stat">
    <div className="stat-label">{label}</div>
    <div className="stat-value">{value}</div>
    {hint && <div className="muted small">{hint}</div>}
  </div>
)

export const ReviewFlag = ({ terms, compact }) => (
  <span className={`flag ${compact ? 'compact' : ''}`}>
    <AlertTriangle size={compact ? 13 : 15} />
    <span>
      {!compact && <>Text mentions: {terms.join(', ')}. </>}
      <strong>Requires medical staff review.</strong>
    </span>
  </span>
)

export const DetectionNotice = () => (
  <div className="disclosure" role="note">
    <AlertTriangle size={14} /> <span><strong>Limited keyword check (English only).</strong> {DETECTION_LIMITATION}</span>
  </div>
)
