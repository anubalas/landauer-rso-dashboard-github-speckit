import type { ReactNode } from 'react'

interface AppHeaderProps {
  ctaLabel?: string
  onCtaClick?: () => void
  ctaIcon?: ReactNode
}

export function AppHeader({ ctaLabel = 'Add Record', onCtaClick, ctaIcon }: AppHeaderProps) {
  return (
    <header
      className="flex items-center justify-between px-6 bg-brand-navy shrink-0"
      style={{ height: '48px' }}
      data-testid="app-header"
    >
      <span
        className="text-white font-bold tracking-widest"
        style={{ fontSize: '18px', letterSpacing: '0.15em' }}
        aria-label="Landauer RSO"
      >
        LANDAUER
      </span>

      {ctaLabel && (
        <button
          onClick={onCtaClick}
          className="flex items-center gap-1.5 px-4 text-white font-semibold bg-brand-orange hover:bg-orange-600 transition-colors"
          style={{ borderRadius: '16px', height: '32px', fontSize: '13px' }}
          data-testid="app-header-cta"
        >
          {ctaIcon}
          {ctaLabel}
        </button>
      )}
    </header>
  )
}
