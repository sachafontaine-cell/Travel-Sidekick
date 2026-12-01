// Budget as price ranges (5 levels) in the home currency, per person. A ceiling, not a target:
// great cheap or free places are always kept.
import type { Level, Trip } from './model'
import { symbol } from './money'

export const LEVEL_NAME = ['Shoestring', 'Budget', 'Mid-range', 'Comfortable', 'Splurge']
type Cat = 'activities' | 'food' | 'lodging'
/** Lower bounds of each level, in US-dollar-like units. */
const BANDS: Record<Cat, number[]> = { activities: [0, 20, 50, 100, 200], food: [0, 15, 30, 60, 120], lodging: [0, 100, 200, 350, 600] }
export const CAT_NAME: Record<Cat, string> = { activities: 'Activities, per person', food: 'Meals, per person', lodging: 'Lodging, per night' }
/** Rough size of one home-currency unit against the dollar, so the ranges read right. */
const SCALE: Record<string, number> = { JPY: 150, KRW: 1400, INR: 85, MXN: 18, CNY: 7, HKD: 8, SEK: 10, NOK: 10, DKK: 7, CZK: 23, PLN: 4, HUF: 360, THB: 35, BRL: 5, ZAR: 18, TRY: 35, ISK: 140 }

const nice = (n: number) => (n < 100 ? Math.round(n / 5) * 5 : n < 1000 ? Math.round(n / 10) * 10 : Math.round(n / 100) * 100)

/** Old trips used $/$$/$$$ (1–3): read them as Budget/Mid-range/Comfortable. */
export function budgetOf(t: Pick<Trip, 'budget'>): { all: Level; lodging?: Level; food?: Level; activities?: Level } {
  const b = t.budget
  if (b.v === 2) return b
  const up = (l?: Level) => (l ? (Math.min(5, l + 1) as Level) : undefined)
  return { all: up(b.all)!, lodging: up(b.lodging), food: up(b.food), activities: up(b.activities) }
}

/** "$20–50", "Under $20", "$200+". */
export function range(t: Pick<Trip, 'home'>, cat: Cat, level: Level): string {
  const cur = t.home || 'USD'
  const k = SCALE[cur] ?? 1
  const s = symbol(cur)
  const lo = nice(BANDS[cat][level - 1] * k), hi = level < 5 ? nice(BANDS[cat][level] * k) : 0
  const code = /^[A-Z]{3}$/.test(s)
  const f = (n: number | string) => (code ? `${n} ${s}` : `${s}${n}`)
  return level === 1 ? `under ${f(hi)}` : level === 5 ? `${f(lo)}+` : f(`${lo}–${hi}`)
}

/** The level for each category (its own, or the overall one). */
export const levelFor = (t: Pick<Trip, 'budget'>, cat: Cat) => { const b = budgetOf(t); return b[cat] ?? b.all }

/** One line for the trip settings row: "Mid-range · $50–100 activities". */
export function budgetSummary(t: Pick<Trip, 'budget' | 'home'>): string {
  const b = budgetOf(t)
  const custom = b.lodging || b.food || b.activities
  return `${LEVEL_NAME[b.all - 1]}${custom ? ' · custom' : ` · ${range(t, 'activities', b.all)}`}`
}

/** For Gemini: the ranges, and that cheaper standouts stay in. */
export function budgetBrief(t: Pick<Trip, 'budget' | 'home'>): string {
  const cur = t.home || 'USD'
  const part = (c: Cat, label: string) => `${label} ${range(t, c, levelFor(t, c))}`
  return `Budget (${cur}, a ceiling, not a target): ${part('activities', 'activities per person')}; ${part('food', 'meals per person')}; ${part('lodging', 'lodging per night')}. Include outstanding free and inexpensive places too: never leave out or mark down a great place because it costs less than their budget.`
}
