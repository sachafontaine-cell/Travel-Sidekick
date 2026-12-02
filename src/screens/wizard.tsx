// New trip, one question at a time: where & when, who, vibe, budget, day shape, food & notes,
// then a summary and "Build my list". Each step is a route (…/setup/3), so Back works. Built
// trips use the Setup rows instead; both share the same pages (setup.tsx).
import { Icon } from '../ui'
import { trips } from '../lib/data'
import { go, tripPath } from '../lib/nav'
import { askDelete } from '../lib/actions'
import { dateRange, clock } from '../lib/time'
import { describe } from '../lib/vibes'
import { budgetSummary } from '../lib/budget'
import { VIBES, type Trip } from '../lib/model'
import { BudgetBody, FoodBody, ShapeBody, VibeBody, WhereBody, WhoBody } from './setup'

const VIBE_NAMES = Object.fromEntries(VIBES.map((v) => [v.id, v.name]))

const STEPS: [string, string, (p: { id: string }) => preact.JSX.Element | null][] = [
  ['Where and when?', 'The city, your dates, and where you sleep (for travel times).', WhereBody],
  ["Who's coming?", 'Ages shape the ideas, the walking and the breaks.', WhoBody],
  ["What's the vibe?", 'What you love most, as a mix.', VibeBody],
  ["What's your budget?", "Pick the most you'd spend.", BudgetBody],
  ['What do your days look like?', 'When you start and stop, and how full.', ShapeBody],
  ['Food, hard nos, anything else', 'Diets, never-agains, must-dos, what you already booked.', FoodBody],
]
const LAST = STEPS.length // the summary

export function Wizard({ trip, step }: { trip: Trip; step: number }) {
  const t = trips.use()[trip.id] ?? trip
  const i = Math.min(Math.max(0, step), LAST)
  const to = (n: number, replace = false) => go(tripPath(t.id, `setup/${n}`), replace)
  const missing = i === 0 ? (!t.dest.name ? 'Pick a destination.' : !t.start || !t.end ? 'Add your dates.' : '')
    : i === 1 && !t.people.length ? 'Add at least one person.' : ''
  const back = () => (i === 0 ? go('#/') : to(i - 1, true))

  if (i === LAST) {
    const ok = !!t.dest.name && !!t.start && !!t.end && t.people.length > 0
    const row = (n: number, label: string, value: string) => (
      <button class="kv press" onClick={() => to(n)}><span class="strong">{label}</span><span class="v"><span class="trunc">{value}</span><Icon.chev /></span></button>
    )
    return (
      <main class="main" style={{ paddingBottom: '32px' }}>
        <Head t={t} i={i} back={back} />
        <h1 class="h1">Ready to build your list</h1>
        <div class="list">
          {row(0, 'Where & when', t.dest.name ? `${t.name} · ${t.start ? dateRange(t.start, t.end) : 'dates?'}` : 'Not set')}
          {row(1, "Who's coming", t.people.length ? `${t.people.length} · age${t.people.length > 1 ? 's' : ''} ${t.people.map((p) => p.age).join(', ')}` : 'Not set')}
          {row(2, 'Vibe', describe(t.vibes, VIBE_NAMES))}
          {row(3, 'Budget', budgetSummary(t))}
          {row(4, 'Day shape', `${t.pace[0].toUpperCase() + t.pace.slice(1)} · ${clock(t.dayStart)}–${clock(t.dayEnd)}`)}
          {row(5, 'Food & notes', [t.nos.length && `${t.nos.length} hard no${t.nos.length > 1 ? 's' : ''}`, t.food && 'food', t.notes?.trim() && 'notes'].filter(Boolean).join(' · ') || 'None')}
        </div>
        <p class="muted small">Gemini searches Google for your list (1–2 minutes). Then you pick the must-sees and how much to plan. Nothing goes on a day without you.</p>
        <button class="btn btn-primary press" disabled={!ok} onClick={() => go(tripPath(t.id, 'start'))}>Build my list</button>
        <button class="link press" style={{ alignSelf: 'center', color: 'var(--danger)' }} onClick={() => { if (askDelete(t)) go('#/', true) }}>Delete this trip</button>
      </main>
    )
  }

  const [title, sub, Body] = STEPS[i]
  return (
    <main class="main" style={{ paddingBottom: '32px' }}>
      <Head t={t} i={i} back={back} />
      <div class="stack" style={{ gap: '2px' }}><h1 class="h1">{title}</h1><p class="muted">{sub}</p></div>
      <Body id={t.id} />
      {missing && <p class="muted small tcenter">{missing}</p>}
      <div class="row">
        {i > 0 && <button class="btn btn-quiet press" onClick={back}>Back</button>}
        <button class="btn btn-primary grow press" disabled={!!missing} onClick={() => to(i + 1)}>{i === LAST - 1 ? 'Review' : 'Next'}</button>
      </div>
    </main>
  )
}

function Head({ t, i, back }: { t: Trip; i: number; back: () => void }) {
  return (
    <>
      <div class="row">
        <button class="iconbtn ring press" aria-label="Back" onClick={back}><Icon.back /></button>
        <span class="grow muted small">{t.name || 'New trip'} · {i < LAST ? `Step ${i + 1} of ${LAST}` : 'Review'}</span>
      </div>
      <div class="bar" aria-hidden="true"><span style={{ width: `${(Math.min(i + 1, LAST) / LAST) * 100}%` }} /></div>
    </>
  )
}
