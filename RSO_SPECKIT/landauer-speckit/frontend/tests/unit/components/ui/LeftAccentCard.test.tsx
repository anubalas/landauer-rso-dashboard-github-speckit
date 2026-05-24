import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { LeftAccentCard } from '@/components/ui/LeftAccentCard'

describe('LeftAccentCard', () => {
  it('renders children', () => {
    render(<LeftAccentCard accentColor="#F5A623">Card content</LeftAccentCard>)
    expect(screen.getByText('Card content')).toBeInTheDocument()
  })

  it('applies the accent color as left border', () => {
    render(<LeftAccentCard accentColor="#F5A623">content</LeftAccentCard>)
    const card = screen.getByTestId('left-accent-card')
    expect(card).toHaveStyle({ borderLeft: '4px solid #F5A623' })
  })

  it('applies the card shadow', () => {
    render(<LeftAccentCard accentColor="#28A745">content</LeftAccentCard>)
    const card = screen.getByTestId('left-accent-card')
    expect(card).toHaveStyle({ boxShadow: '0 1px 3px rgba(0,0,0,0.07)' })
  })

  it('renders with white background class', () => {
    render(<LeftAccentCard accentColor="#002855">content</LeftAccentCard>)
    const card = screen.getByTestId('left-accent-card')
    expect(card.className).toContain('bg-surface-card')
  })

  it('calls onClick when clicked', () => {
    const handler = vi.fn()
    render(<LeftAccentCard accentColor="#DC3545" onClick={handler}>clickable</LeftAccentCard>)
    fireEvent.click(screen.getByTestId('left-accent-card'))
    expect(handler).toHaveBeenCalledOnce()
  })

  it('has role=button when onClick provided', () => {
    render(<LeftAccentCard accentColor="#DC3545" onClick={() => undefined}>clickable</LeftAccentCard>)
    expect(screen.getByRole('button')).toBeInTheDocument()
  })

  it('does not have role=button without onClick', () => {
    render(<LeftAccentCard accentColor="#DC3545">static</LeftAccentCard>)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('accepts custom data-testid', () => {
    render(<LeftAccentCard accentColor="#F5A623" data-testid="my-card">content</LeftAccentCard>)
    expect(screen.getByTestId('my-card')).toBeInTheDocument()
  })
})
