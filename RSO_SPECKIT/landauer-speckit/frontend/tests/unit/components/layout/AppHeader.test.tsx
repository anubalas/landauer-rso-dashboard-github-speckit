import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { AppHeader } from '@/components/layout/AppHeader'

describe('AppHeader', () => {
  it('renders the LANDAUER wordmark', () => {
    render(<AppHeader />)
    expect(screen.getByText('LANDAUER')).toBeInTheDocument()
  })

  it('has the correct navy background color applied via class', () => {
    render(<AppHeader />)
    const header = screen.getByTestId('app-header')
    expect(header.className).toContain('bg-brand-navy')
  })

  it('renders at 48px height', () => {
    render(<AppHeader />)
    const header = screen.getByTestId('app-header')
    expect(header).toHaveStyle({ height: '48px' })
  })

  it('renders the CTA button when ctaLabel provided', () => {
    render(<AppHeader ctaLabel="Add Record" />)
    expect(screen.getByTestId('app-header-cta')).toHaveTextContent('Add Record')
  })

  it('calls onCtaClick when CTA button clicked', () => {
    const handler = vi.fn()
    render(<AppHeader ctaLabel="Add Record" onCtaClick={handler} />)
    fireEvent.click(screen.getByTestId('app-header-cta'))
    expect(handler).toHaveBeenCalledOnce()
  })

  it('does not render CTA when ctaLabel is empty string', () => {
    render(<AppHeader ctaLabel="" />)
    expect(screen.queryByTestId('app-header-cta')).not.toBeInTheDocument()
  })

  it('CTA button has brand-orange background class', () => {
    render(<AppHeader ctaLabel="Test" />)
    const cta = screen.getByTestId('app-header-cta')
    expect(cta.className).toContain('bg-brand-orange')
  })
})
