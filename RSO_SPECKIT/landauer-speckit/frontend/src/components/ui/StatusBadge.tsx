export type DoseStatus = 'PENDING_REVIEW' | 'CONFIRMED' | 'CORRECTED' | 'CRITICAL' | 'DISPUTED'

interface StatusVariant {
  bg: string
  text: string
  border: string
  label: string
}

const STATUS_VARIANTS: Record<DoseStatus, StatusVariant> = {
  PENDING_REVIEW: {
    bg: 'rgba(245,166,35,0.12)',
    text: '#B8800F',
    border: 'rgba(245,166,35,0.4)',
    label: 'Pending Review',
  },
  CONFIRMED: {
    bg: 'rgba(40,167,69,0.12)',
    text: '#1A7A37',
    border: 'rgba(40,167,69,0.4)',
    label: 'Confirmed',
  },
  CORRECTED: {
    bg: 'rgba(108,117,125,0.12)',
    text: '#4A5568',
    border: 'rgba(108,117,125,0.4)',
    label: 'Corrected',
  },
  CRITICAL: {
    bg: 'rgba(220,53,69,0.12)',
    text: '#A91E2E',
    border: 'rgba(220,53,69,0.4)',
    label: 'Critical',
  },
  DISPUTED: {
    bg: 'rgba(111,66,193,0.12)',
    text: '#5931AB',
    border: 'rgba(111,66,193,0.4)',
    label: 'Disputed',
  },
}

interface StatusBadgeProps {
  status: DoseStatus
  className?: string
}

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  const variant = STATUS_VARIANTS[status]

  return (
    <span
      className={`inline-flex items-center uppercase font-semibold ${className}`}
      style={{
        backgroundColor: variant.bg,
        color: variant.text,
        border: `1px solid ${variant.border}`,
        borderRadius: '12px',
        fontSize: '11px',
        fontWeight: 600,
        letterSpacing: '0.05em',
        padding: '2px 8px',
      }}
      data-testid={`status-badge-${status.toLowerCase()}`}
    >
      {variant.label}
    </span>
  )
}
