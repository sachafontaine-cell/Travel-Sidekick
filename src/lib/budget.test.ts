import { describe, expect, it } from 'vitest'
import { budgetBrief, budgetOf, budgetSummary, range } from './budget'
import { autoPlan } from './rebalance'
import { demoTrip } from './demo'
import { dayPlaces } from './planner'

describe('budget as price ranges', () => {
  it('old $/$$/$$$ trips read as Budget/Mid-range/Comfortable', () => {
    expect(budgetOf({ budget: { all: 2, activities: 3 } })).toMatchObject({ all: 3, activities: 4 })
    expect(budgetOf({ budget: { all: 5, v: 2 } }).all).toBe(5)
  })
  it('shows ranges in the home currency', () => {
    expect(range({ home: 'USD' }, 'activities', 1)).toBe('under $20')
    expect(range({ home: 'USD' }, 'activities', 3)).toBe('$50–100')
    expect(range({ home: 'USD' }, 'food', 5)).toBe('$120+')
    expect(range({ home: 'JPY' }, 'food', 2)).toBe('¥2300–4500')
    expect(budgetSummary({ home: 'USD', budget: { all: 3, v: 2 } })).toBe('Mid-range · $50–100')
  })
  it('tells Gemini it is a ceiling and to keep great cheap places', () => {
    const b = budgetBrief({ home: 'USD', budget: { all: 4, v: 2 } })
    expect(b).toContain('$100–200')
    expect(b).toContain('a ceiling')
    expect(b).toContain('never leave out')
  })
})

describe('first plan: how much to fill', () => {
  const { trip, places } = demoTrip()
  const loose = places.map((p) => ({ ...p, day: p.fixed != null ? p.day : null, status: p.must ? 'picked' as const : 'maybe' as const }))
  const count = (ps: typeof places) => ps.filter((p) => p.day != null && p.fixed == null).length
  it('none leaves the days empty; musts places only must-sees; light ≤ full', () => {
    expect(count(autoPlan(trip, loose, {}, 'none'))).toBe(0)
    const m = autoPlan(trip, loose, {}, 'musts')
    expect(m.filter((p) => p.day != null && p.fixed == null).every((p) => p.must)).toBe(true)
    const light = autoPlan(trip, loose, {}, 'light'), full = autoPlan(trip, loose, {}, 'full')
    expect(count(light)).toBeGreaterThanOrEqual(count(m))
    expect(count(full)).toBeGreaterThanOrEqual(count(light))
    for (let d = 1; d <= 7; d++) expect(dayPlaces(light, d).filter((p) => !p.must && p.fixed == null && p.kind !== 'meal').length).toBeLessThanOrEqual(2)
  })
})
