import type { ReactNode, CSSProperties } from 'react'

interface LeftAccentCardProps {
  accentColor: string
  children: ReactNode
  className?: string
  onClick?: () => void
  'data-testid'?: string
}

export function LeftAccentCard({
  accentColor,
  children,
  className = '',
  onClick,
  'data-testid': testId,
}: LeftAccentCardProps) {
  const style: CSSProperties = {
    borderLeft: `4px solid ${accentColor}`,
    boxShadow: '0 1px 3px rgba(0,0,0,0.07)',
  }

  return (
    <div
      className={`relative bg-surface-card border border-border-card rounded hover:bg-surface-hover transition-colors ${onClick ? 'cursor-pointer' : ''} ${className}`}
      style={style}
      onClick={onClick}
      data-testid={testId ?? 'left-accent-card'}
      role={onClick ? 'button' : undefined}
    >
      {children}
    </div>
  )
}
