import { todaySeoul } from './dates'
import type { WorkItem } from '../types'
import type { WorkSection } from './carryover'

/** Stamp lifecycle dates when an item enters a section (Asia/Seoul calendar day). */
export function stampItemForSection(
  item: WorkItem,
  section: WorkSection,
  date = todaySeoul(),
): WorkItem {
  if (section === 'plan') {
    return { ...item, plannedAt: item.plannedAt ?? date }
  }
  if (section === 'progress') {
    return {
      ...item,
      plannedAt: item.plannedAt,
      startedAt: item.startedAt ?? date,
    }
  }
  if (section === 'execution') {
    return {
      ...item,
      startedAt: item.startedAt ?? date,
      completedAt: date,
    }
  }
  // carryover — treat as still in-progress; keep existing stamps
  return {
    ...item,
    startedAt: item.startedAt ?? date,
  }
}

/** Compact MM-DD for UI; missing → em dash. */
export function formatItemDate(iso?: string): string {
  if (!iso) return '—'
  const day = iso.slice(0, 10)
  return day.length >= 10 ? day.slice(5) : day
}
