import type { AppState } from '../types'
import type { ViewerSession } from './auth'

/**
 * Employees only receive their own employee row + reports.
 * Managers receive the full app state. Unscoped role gets an empty shell.
 */
export function scopeAppStateForViewer(
  state: AppState,
  session: ViewerSession,
): AppState {
  if (session.role === 'manager') return state

  if (session.role === 'employee' && session.employeeId) {
    const eid = session.employeeId
    return {
      ...state,
      employees: state.employees.filter((e) => e.id === eid),
      reports: state.reports.filter((r) => r.employeeId === eid),
      topics: [],
      weeklyTodos: (state.weeklyTodos ?? []).filter((t) => t.assigneeId === eid),
      // Company-wide: employees always receive 금주 주요
      weeklyBriefings: state.weeklyBriefings ?? [],
      joinApplications: [],
    }
  }

  return {
    ...state,
    employees: [],
    reports: [],
    topics: [],
    weeklyTodos: [],
    weeklyBriefings: [],
    joinApplications: [],
  }
}
