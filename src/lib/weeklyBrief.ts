import { nowStampSeoul } from './dates'
import type {
  AppState,
  WeeklyBriefGoal,
  WeeklyBriefing,
  WeeklyBriefNote,
  WeeklyBriefSchedule,
} from '../types'

export const DEFAULT_WEEKLY_BRIEF_TITLE = '금주 주요'

export function emptyWeeklyBriefing(weekStart: string): WeeklyBriefing {
  return {
    weekStart,
    title: '',
    goals: [],
    schedules: [],
    deadlines: [],
    risks: [],
    pinNotice: '',
  }
}

export function displayBriefTitle(title: string | undefined | null): string {
  const t = typeof title === 'string' ? title.trim() : ''
  return t || DEFAULT_WEEKLY_BRIEF_TITLE
}

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`
}

function normalizeGoals(raw: unknown, legacyGoal?: unknown): WeeklyBriefGoal[] {
  if (Array.isArray(raw)) {
    return raw
      .filter((g): g is Record<string, unknown> => Boolean(g && typeof g === 'object'))
      .map((g) => ({
        id: typeof g.id === 'string' && g.id ? g.id : uid('goal'),
        text: typeof g.text === 'string' ? g.text : '',
        assigneeId:
          typeof g.assigneeId === 'string' && g.assigneeId.trim()
            ? g.assigneeId.trim()
            : undefined,
      }))
  }
  // Backfill: old single `goal` string → one list item
  if (typeof legacyGoal === 'string' && legacyGoal.trim()) {
    return [{ id: uid('goal'), text: legacyGoal.trim() }]
  }
  return []
}

function normalizeScheduleOwnerId(s: Record<string, unknown>): string | undefined {
  if (typeof s.ownerId === 'string' && s.ownerId.trim()) return s.ownerId.trim()
  // Legacy free-text `owner` — keep raw value; UI resolves name→id when members load
  if (typeof s.owner === 'string' && s.owner.trim()) return s.owner.trim()
  return undefined
}

export function normalizeWeeklyBriefing(
  raw: Partial<WeeklyBriefing> & { goal?: unknown } | null | undefined,
  weekStart: string,
): WeeklyBriefing {
  const base = emptyWeeklyBriefing(weekStart)
  if (!raw || typeof raw !== 'object') return base
  const legacy = raw as Partial<WeeklyBriefing> & { goal?: unknown }
  return {
    weekStart:
      typeof raw.weekStart === 'string' && raw.weekStart ? raw.weekStart : weekStart,
    title: typeof raw.title === 'string' ? raw.title : '',
    goals: normalizeGoals(raw.goals, legacy.goal),
    schedules: Array.isArray(raw.schedules)
      ? raw.schedules
          .filter((s): s is WeeklyBriefSchedule & Record<string, unknown> =>
            Boolean(s && typeof s === 'object'),
          )
          .map((s) => {
            const row = s as WeeklyBriefSchedule & Record<string, unknown>
            return {
              id:
                typeof row.id === 'string' && row.id
                  ? row.id
                  : uid('sch'),
              date: typeof row.date === 'string' ? row.date : '',
              title: typeof row.title === 'string' ? row.title : '',
              ownerId: normalizeScheduleOwnerId(row),
              place:
                typeof row.place === 'string' && row.place ? row.place : undefined,
            }
          })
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
      id: typeof n.id === 'string' && n.id ? n.id : uid('note'),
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
    b.title.trim() ||
      b.goals.some((g) => g.text.trim()) ||
      b.pinNotice.trim() ||
      b.schedules.some((s) => s.title.trim() || s.date.trim()) ||
      b.deadlines.some((d) => d.text.trim()) ||
      b.risks.some((r) => r.text.trim()),
  )
}

export function stampBriefing(b: WeeklyBriefing, date = b.weekStart): WeeklyBriefing {
  return { ...b, updatedAt: nowStampSeoul(date) }
}

/** Map legacy free-text owner/name → employee id when possible. */
export function resolveMemberId(
  raw: string | undefined,
  employees: { id: string; name: string }[],
): string | undefined {
  if (!raw?.trim()) return undefined
  const value = raw.trim()
  if (employees.some((e) => e.id === value)) return value
  const byName = employees.find((e) => e.name === value)
  return byName?.id
}

export function memberLabel(
  id: string | undefined,
  employees: { id: string; name: string }[],
  fallback?: string,
): string | undefined {
  if (!id) return fallback || undefined
  const emp = employees.find((e) => e.id === id)
  if (emp) return emp.name
  return fallback || id
}
