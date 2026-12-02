import assert from 'node:assert/strict'
import {
  DASHBOARD_MAX_INCLUSIVE_DAYS,
  dashboardRangeErrorMessage,
  getCalendarMonthPeriod,
  getDashboardPresetRange,
  getLastDayOfCalendarMonth,
  getMonthlyCalendarPeriods,
  getMonthlySeoPeriod,
  inclusiveDayCount,
  shiftDate,
  validateDashboardRange,
} from './dateUtils'

function test(name: string, fn: () => void) {
  try {
    fn()
    console.log(`✓ ${name}`)
  } catch (e) {
    console.error(`✗ ${name}`)
    throw e
  }
}

test('getLastDayOfCalendarMonth handles leap year February', () => {
  assert.equal(getLastDayOfCalendarMonth(2024, 2), 29)
  assert.equal(getLastDayOfCalendarMonth(2025, 2), 28)
})

test('getLastDayOfCalendarMonth handles 31-day months', () => {
  assert.equal(getLastDayOfCalendarMonth(2026, 7), 31)
  assert.equal(getLastDayOfCalendarMonth(2026, 4), 30)
})

test('getMonthlySeoPeriod returns previous calendar month', () => {
  const period = getMonthlySeoPeriod('2026-08-03')
  assert.equal(period.monthStart, '2026-07-01')
  assert.equal(period.monthEnd, '2026-07-31')
  assert.equal(period.monthKey, '2026-07')
  assert.equal(period.yoyMonthStart, '2025-07-01')
  assert.equal(period.yoyMonthEnd, '2025-07-31')
})

test('getMonthlySeoPeriod handles January reference (previous December)', () => {
  const period = getMonthlySeoPeriod('2026-01-05')
  assert.equal(period.monthStart, '2025-12-01')
  assert.equal(period.monthEnd, '2025-12-31')
  assert.equal(period.monthKey, '2025-12')
  assert.equal(period.yoyMonthStart, '2024-12-01')
  assert.equal(period.yoyMonthEnd, '2024-12-31')
})

test('getMonthlySeoPeriod handles March reference after leap February', () => {
  const period = getMonthlySeoPeriod('2024-03-04')
  assert.equal(period.monthStart, '2024-02-01')
  assert.equal(period.monthEnd, '2024-02-29')
  assert.equal(period.monthKey, '2024-02')
})

test('getCalendarMonthPeriod returns first and last day of the month', () => {
  const august = getCalendarMonthPeriod('2026-08')
  assert.equal(august.monthKey, '2026-08')
  assert.equal(august.monthStart, '2026-08-01')
  assert.equal(august.monthEnd, '2026-08-31')

  const febLeap = getCalendarMonthPeriod('2024-02')
  assert.equal(febLeap.monthStart, '2024-02-01')
  assert.equal(febLeap.monthEnd, '2024-02-29')
})

test('getCalendarMonthPeriod rejects invalid monthKey', () => {
  assert.throws(() => getCalendarMonthPeriod('2026-13'), /Invalid monthKey/)
  assert.throws(() => getCalendarMonthPeriod('202608'), /Invalid monthKey/)
})

test('getMonthlyCalendarPeriods returns 13 months ending at endMonthKey', () => {
  const periods = getMonthlyCalendarPeriods('2026-07', 13)
  assert.equal(periods.length, 13)
  assert.equal(periods[0].monthKey, '2025-07')
  assert.equal(periods[12].monthKey, '2026-07')
  assert.equal(periods[0].monthStart, '2025-07-01')
  assert.equal(periods[12].monthEnd, '2026-07-31')
})

test('getMonthlyCalendarPeriods handles year boundary', () => {
  const periods = getMonthlyCalendarPeriods('2026-02', 3)
  assert.deepEqual(
    periods.map((p) => p.monthKey),
    ['2025-12', '2026-01', '2026-02']
  )
})

test('getDashboardPresetRange is inclusive and ends on the given day', () => {
  const range = getDashboardPresetRange(30, '2026-12-02')
  assert.equal(range.endDate, '2026-12-02')
  assert.equal(range.startDate, '2026-11-03')
  assert.equal(inclusiveDayCount(range.startDate, range.endDate), 30)
})

test('getDashboardPresetRange for 7 and 90 days stays on the calendar', () => {
  assert.deepEqual(getDashboardPresetRange(7, '2026-12-02'), {
    startDate: '2026-11-26',
    endDate: '2026-12-02',
  })
  assert.equal(inclusiveDayCount('2026-09-04', '2026-12-02'), 90)
  assert.equal(getDashboardPresetRange(90, '2026-12-02').startDate, '2026-09-04')
})

test('validateDashboardRange accepts a range inside 16 months ending today', () => {
  assert.equal(validateDashboardRange('2026-06-01', '2026-08-31', '2026-12-02'), null)
  assert.equal(validateDashboardRange('2026-12-02', '2026-12-02', '2026-12-02'), null)
})

test('validateDashboardRange rejects reversed, future, invalid, and over-long ranges', () => {
  assert.equal(validateDashboardRange('2026-12-02', '2026-11-01', '2026-12-02'), 'order')
  assert.equal(validateDashboardRange('2026-12-01', '2026-12-03', '2026-12-02'), 'future')
  assert.equal(validateDashboardRange('2026-02-31', '2026-03-01', '2026-12-02'), 'invalid')
  assert.equal(validateDashboardRange('', '2026-12-02', '2026-12-02'), 'invalid')

  const today = '2026-12-02'
  const maxStart = shiftDate(today, -(DASHBOARD_MAX_INCLUSIVE_DAYS - 1))
  assert.equal(validateDashboardRange(maxStart, today, today), null)
  assert.equal(validateDashboardRange(shiftDate(maxStart, -1), today, today), 'too_long')
  assert.equal(dashboardRangeErrorMessage('too_long'), '期間は16ヶ月以内にしてください')
})

console.log('\nAll dateUtils tests passed.')
