import { useState, useCallback } from 'react'

interface MiniCalendarProps {
  selectedDate?: Date
  rangeStart?: Date
  rangeEnd?: Date
  onDateSelect?: (date: Date) => void
  onRangeSelect?: (start: Date, end: Date) => void
  mode?: 'single' | 'range'
}

const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
}

function isInRange(date: Date, start?: Date, end?: Date) {
  if (!start || !end) return false
  return date > start && date < end
}

export function MiniCalendar({
  selectedDate,
  rangeStart,
  rangeEnd,
  onDateSelect,
  onRangeSelect,
  mode = 'single',
}: MiniCalendarProps) {
  const today = new Date()
  const [viewYear, setViewYear] = useState(selectedDate?.getFullYear() ?? today.getFullYear())
  const [viewMonth, setViewMonth] = useState(selectedDate?.getMonth() ?? today.getMonth())
  const [rangePickStart, setRangePickStart] = useState<Date | undefined>(rangeStart)

  const firstDay = new Date(viewYear, viewMonth, 1).getDay()
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()

  const prevMonth = useCallback(() => {
    if (viewMonth === 0) {
      setViewMonth(11)
      setViewYear(y => y - 1)
    } else {
      setViewMonth(m => m - 1)
    }
  }, [viewMonth])

  const nextMonth = useCallback(() => {
    if (viewMonth === 11) {
      setViewMonth(0)
      setViewYear(y => y + 1)
    } else {
      setViewMonth(m => m + 1)
    }
  }, [viewMonth])

  const handleDayClick = useCallback((day: number) => {
    const clicked = new Date(viewYear, viewMonth, day)
    if (mode === 'single') {
      onDateSelect?.(clicked)
    } else {
      if (!rangePickStart) {
        setRangePickStart(clicked)
      } else {
        const start = rangePickStart < clicked ? rangePickStart : clicked
        const end = rangePickStart < clicked ? clicked : rangePickStart
        onRangeSelect?.(start, end)
        setRangePickStart(undefined)
      }
    }
  }, [mode, viewYear, viewMonth, rangePickStart, onDateSelect, onRangeSelect])

  const cells: (number | null)[] = [
    ...Array<null>(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  return (
    <div
      className="bg-surface-card border border-border-card rounded shadow-card select-none"
      style={{ width: '240px', padding: '12px' }}
      data-testid="mini-calendar"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={prevMonth}
          className="w-7 h-7 flex items-center justify-center rounded hover:bg-surface-page text-gray-600"
          aria-label="Previous month"
          data-testid="mini-calendar-prev"
        >
          ‹
        </button>
        <span
          className="text-sm font-semibold text-brand-navy"
          data-testid="mini-calendar-month-label"
        >
          {MONTHS[viewMonth]} {viewYear}
        </span>
        <button
          onClick={nextMonth}
          className="w-7 h-7 flex items-center justify-center rounded hover:bg-surface-page text-gray-600"
          aria-label="Next month"
          data-testid="mini-calendar-next"
        >
          ›
        </button>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 mb-1">
        {DAYS.map(d => (
          <div key={d} className="text-center text-gray-400" style={{ fontSize: '11px', fontWeight: 600 }}>
            {d}
          </div>
        ))}
      </div>

      {/* Day cells */}
      <div className="grid grid-cols-7 gap-px">
        {cells.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} />
          }

          const date = new Date(viewYear, viewMonth, day)
          const isToday = isSameDay(date, today)
          const isSelected = selectedDate ? isSameDay(date, selectedDate) : false
          const isRangeStart = rangeStart ? isSameDay(date, rangeStart) : false
          const isRangeEnd = rangeEnd ? isSameDay(date, rangeEnd) : false
          const inRange = isInRange(date, rangeStart, rangeEnd)

          let cellStyle: React.CSSProperties = {}
          let textStyle: React.CSSProperties = { fontSize: '12px', color: '#374151' }

          if (isSelected || isRangeStart || isRangeEnd) {
            cellStyle = { backgroundColor: '#002855', borderRadius: '50%' }
            textStyle = { ...textStyle, color: '#fff', fontWeight: 600 }
          } else if (isToday) {
            cellStyle = { backgroundColor: '#F47920', borderRadius: '50%' }
            textStyle = { ...textStyle, color: '#fff', fontWeight: 600 }
          } else if (inRange) {
            cellStyle = { backgroundColor: 'rgba(0,40,85,0.08)', borderRadius: '2px' }
          }

          return (
            <button
              key={day}
              onClick={() => handleDayClick(day)}
              className="flex items-center justify-center w-full hover:bg-surface-page transition-colors"
              style={{ height: '28px', ...cellStyle }}
              aria-label={`${MONTHS[viewMonth]} ${day}, ${viewYear}${isToday ? ' (today)' : ''}${isSelected ? ' (selected)' : ''}`}
              data-testid={`mini-calendar-day-${day}`}
            >
              <span style={textStyle}>{day}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
