/**
 * Smoke: employee state scoping + employee updateReport patch allowlist helpers.
 */
import { scopeAppStateForViewer } from '../src/server/scopeState'
import type { AppState } from '../src/types'
import type { ViewerSession } from '../src/server/auth'

const state: AppState = {
  employees: [
    { id: 'e1', name: 'A', role: '팀원', dept: '기술', initials: 'A' },
    { id: 'e2', name: 'B', role: '팀원', dept: '기술', initials: 'B' },
  ],
  reports: [
    {
      id: 'r1',
      employeeId: 'e1',
      date: '2026-12-02',
      status: 'draft',
      memo: 'mine',
      plan: [],
      progress: [],
      execution: [],
      carryover: [],
      instructions: [],
    },
    {
      id: 'r2',
      employeeId: 'e2',
      date: '2026-12-02',
      status: 'submitted',
      memo: 'theirs',
      plan: [],
      progress: [],
      execution: [],
      carryover: [],
      instructions: [],
    },
  ],
  topics: [{ id: 't1', date: '2026-12-02', weekday: '수', title: 'x', status: 'done', people: ['A'] }],
  weeklyBriefings: [
    {
      weekStart: '2026-12-01',
      title: '',
      goals: [{ id: 'g1', text: 'shared goal', assigneeId: 'e1' }],
      schedules: [],
      deadlines: [],
      risks: [],
      pinNotice: '핀 공지',
    },
  ],
  weeklyTodos: [
    {
      id: 'w1',
      priority: '중간',
      text: 'todo',
      assigneeId: 'e1',
      topic: 'x',
      startDate: '2026-12-01',
      dueDate: '2026-12-02',
      consecutiveDays: 1,
      status: 'in_progress',
    },
    {
      id: 'w2',
      priority: '중간',
      text: 'other',
      assigneeId: 'e2',
      topic: 'x',
      startDate: '2026-12-01',
      dueDate: '2026-12-02',
      consecutiveDays: 1,
      status: 'in_progress',
    },
  ],
  joinApplications: [
    {
      id: 'j1',
      name: 'C',
      dept: '기술',
      memo: '',
      status: 'pending',
      createdAt: '2026-12-02',
    },
  ],
  currentDate: '2026-12-02',
  weekRange: { start: '2026-12-01', end: '2026-12-05' },
  monthRange: { start: '2026-12-01', end: '2026-12-31' },
  settings: {},
}

const empSession: ViewerSession = {
  role: 'employee',
  employeeId: 'e1',
  displayName: 'A',
  cursorSub: 'sub-e1',
  email: 'a@example.com',
  stage: 'production',
  simulated: false,
  needsJoin: false,
  kind: 'person',
  authMode: 'cursor',
}

const scoped = scopeAppStateForViewer(state, empSession)
if (scoped.employees.length !== 1 || scoped.employees[0]?.id !== 'e1') {
  throw new Error('employee list not scoped')
}
if (scoped.reports.length !== 1 || scoped.reports[0]?.id !== 'r1') {
  throw new Error('reports not scoped')
}
if (scoped.topics.length !== 0) throw new Error('topics should be empty for employee')
if (scoped.joinApplications.length !== 0) throw new Error('joins leaked')
if (scoped.weeklyTodos.length !== 1 || scoped.weeklyTodos[0]?.assigneeId !== 'e1') {
  throw new Error('weeklyTodos not scoped')
}
if (
  scoped.weeklyBriefings.length !== 1 ||
  scoped.weeklyBriefings[0]?.pinNotice !== '핀 공지'
) {
  throw new Error('weeklyBriefings should remain visible to employees')
}

const mgr: ViewerSession = { ...empSession, role: 'manager', employeeId: null }
const full = scopeAppStateForViewer(state, mgr)
if (full.reports.length !== 2) throw new Error('manager should see all reports')

console.log('ok scopeAppStateForViewer')
console.log('ALL PASS')
