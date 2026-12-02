import {
  applyEveningCarryTransfer,
  buildCarryoverItems,
  deleteItemFromReport,
  moveItemBetweenSections,
} from '../src/lib/carryover'
import { nowStampSeoul, todaySeoul } from '../src/lib/dates'
import { formatItemDate, stampItemForSection } from '../src/lib/itemDates'
import type { DailyReport, WorkItem } from '../src/types'

function item(id: string, text: string, status?: WorkItem['status']): WorkItem {
  return { id, text, status, attachments: [] }
}

const report: DailyReport = {
  id: 'r1',
  employeeId: 'e1',
  date: '2026-11-25',
  status: 'draft',
  memo: '',
  plan: [item('p1', '계획 잔여')],
  progress: [item('pr1', '진행 중', 'in_progress'), item('pr2', '블로커', 'blocker')],
  execution: [item('x1', '완료', 'done')],
  carryover: [item('c1', '기존 이월', 'in_progress')],
  instructions: [],
}

const moved = moveItemBetweenSections(report, 'x1', 'plan')
if (!(moved.plan.some((i) => i.id === 'x1') && !moved.execution.some((i) => i.id === 'x1'))) {
  throw new Error('move execution→plan failed')
}
console.log('ok move execution→plan')

const evening = applyEveningCarryTransfer(report)
if (evening.plan.length !== 0) throw new Error('plan should clear')
if (!evening.carryover.some((i) => i.text === '계획 잔여')) throw new Error('plan not in carry')
if (!evening.carryover.some((i) => i.text === '진행 중')) throw new Error('progress not in carry')
if (!evening.execution.some((i) => i.id === 'x1')) throw new Error('done should stay in execution')
console.log('ok evening carry transfer', evening.carryover.map((i) => i.text).join(', '))

const next = buildCarryoverItems(report, (p) => `${p}-new`)
if (next.length < 4) throw new Error('expected unfinished carry seed')
if (!next.every((i) => (i.consecutiveDays ?? 0) >= 1)) throw new Error('days')
console.log('ok next-day seed', next.length)

const today = todaySeoul()
const stamp = nowStampSeoul(today)
if (!stamp.startsWith(today + ' ')) throw new Error('stamp date')
console.log('ok dates', today, stamp)

const stamped = stampItemForSection(item('n1', '신규'), 'plan', '2026-12-02')
if (stamped.plannedAt !== '2026-12-02') throw new Error('plannedAt missing')
const started = stampItemForSection(stamped, 'progress', '2026-12-03')
if (started.startedAt !== '2026-12-03' || started.plannedAt !== '2026-12-02') {
  throw new Error('startedAt / plannedAt preserve failed')
}
const done = moveItemBetweenSections(
  {
    ...report,
    plan: [started],
    progress: [],
    execution: [],
    carryover: [],
  },
  'n1',
  'execution',
  '2026-12-04',
)
const doneItem = done.execution.find((i) => i.id === 'n1')
if (!doneItem || doneItem.completedAt !== '2026-12-04') {
  throw new Error('completedAt on move to execution failed')
}
if (formatItemDate(undefined) !== '—') throw new Error('backfill dash')
if (formatItemDate('2026-12-04') !== '12-04') throw new Error('format MM-DD')
console.log('ok item lifecycle dates')

const deleted = deleteItemFromReport(report, 'pr1')
if ((deleted.progress ?? []).some((i) => i.id === 'pr1')) {
  throw new Error('deleteWorkItem failed')
}
if (deleted.plan.length !== report.plan.length) throw new Error('delete touched other section')
console.log('ok delete item')

console.log('ALL PASS')
