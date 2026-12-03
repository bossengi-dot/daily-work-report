import { nowStampSeoul } from './dates'
import type { AppState, WeeklyBriefing, WeeklyBriefNote, WeeklyBriefSchedule } from '../types'

export function emptyWeeklyBriefing(weekStart: string): WeeklyBriefing {
  return {
    weekStart,
    goal: '',
    schedules: [],
    deadlines: [],
    risks: [],
    pinNotice: '',
  }
}

export function normalizeWeeklyBriefing(
  raw: Partial<WeeklyBriefing> | null | undefined,
  weekStart: string,
): WeeklyBriefing {
  const base = emptyWeeklyBriefing(weekStart)
  if (!raw || typeof raw !== 'object') return base
  return {
    weekStart: typeof raw.weekStart === 'string' && raw.weekStart ? raw.weekStart : weekStart,
    goal: typeof raw.goal === 'string' ? raw.goal : '',
    schedules: Array.isArray(raw.schedules)
      ? raw.schedules
          .filter((s): s is WeeklyBriefSchedule => Boolean(s && typeof s === 'object'))
          .map((s) => ({
            id: typeof s.id === 'string' && s.id ? s.id : `sch-${Math.random().toString(36).slice(2, 8)}`,
            date: typeof s.date === 'string' ? s.date : '',
            title: typeof s.title === 'string' ? s.title : '',
            owner: typeof s.owner === 'string' && s.owner ? s.owner : undefined,
            place: typeof s.place === 'string' && s.place ? s.place : undefined,
          }))
      : [],
    deadlines: normalizeNotes(raw.deadlines),
    risks: normalizeNotes(raw.risks),
    pinNotice: typeof raw.pinNotice === 'string' ? raw.pinNotice : '',
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined,
  }
}

function normalizeNotes(raw: unknown): WeeklyBriefNote[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((n): n is WeeklyBriefNote => Boolean(n && typeof n === 'object'))
    .map((n) => ({
      id: typeof n.id === 'string' && n.id ? n.id : `note-${Math.random().toString(36).slice(2, 8)}`,
      text: typeof n.text === 'string' ? n.text : '',
    }))
}

export function normalizeWeeklyBriefings(
  raw: unknown,
  fallbackWeekStart: string,
): WeeklyBriefing[] {
  if (!Array.isArray(raw)) return []
  const byWeek = new Map<string, WeeklyBriefing>()
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const weekStart =
      typeof (item as WeeklyBriefing).weekStart === 'string' &&
      (item as WeeklyBriefing).weekStart
        ? (item as WeeklyBriefing).weekStart
        : fallbackWeekStart
    byWeek.set(weekStart, normalizeWeeklyBriefing(item as WeeklyBriefing, weekStart))
  }
  return [...byWeek.values()].sort((a, b) => a.weekStart.localeCompare(b.weekStart))
}

/** Current Asia/Seoul week briefing (empty shell if none saved yet). */
export function currentWeeklyBriefing(state: AppState): WeeklyBriefing {
  const weekStart = state.weekRange.start
  const found = (state.weeklyBriefings ?? []).find((b) => b.weekStart === weekStart)
  return found
    ? normalizeWeeklyBriefing(found, weekStart)
    : emptyWeeklyBriefing(weekStart)
}

export function briefingHasContent(b: WeeklyBriefing): boolean {
  return Boolean(
    b.goal.trim() ||
      b.pinNotice.trim() ||
      b.schedules.some((s) => s.title.trim() || s.date.trim()) ||
      b.deadlines.some((d) => d.text.trim()) ||
      b.risks.some((r) => r.text.trim()),
  )
}

export function stampBriefing(b: WeeklyBriefing, date = b.weekStart): WeeklyBriefing {
  return { ...b, updatedAt: nowStampSeoul(date) }
}
