import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#002855',
          orange: '#F47920',
        },
        surface: {
          page: '#F2F4F7',
          card: '#FFFFFF',
          hover: '#F8F9FA',
          subbar: '#F8F9FA',
        },
        border: {
          card: '#E2E6EA',
          subbar: '#DDE1E6',
        },
        status: {
          pending: '#F5A623',
          confirmed: '#28A745',
          critical: '#DC3545',
          corrected: '#6C757D',
          disputed: '#6F42C1',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'card-title': ['14px', { lineHeight: '1.4', fontWeight: '500' }],
        'card-body': ['13px', { lineHeight: '1.5' }],
        'badge': ['11px', { lineHeight: '1', fontWeight: '600', letterSpacing: '0.05em' }],
      },
      spacing: {
        'card': '6px',
      },
      borderRadius: {
        'badge': '12px',
        'cta': '16px',
      },
      boxShadow: {
        'card': '0 1px 3px rgba(0,0,0,0.07)',
      },
      height: {
        'header': '48px',
        'cta-pill': '32px',
      },
      width: {
        'mini-calendar': '240px',
      },
    },
  },
  plugins: [],
}

export default config
