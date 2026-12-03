'use client'

import { useMemo, useState } from 'react'
import {
  briefingHasContent,
  currentWeeklyBriefing,
  emptyWeeklyBriefing,
} from '../lib/weeklyBrief'
import { useStore } from '../store'
import type { WeeklyBriefNote, WeeklyBriefSchedule } from '../types'

function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function PinBanner({ text }: { text: string }) {
  if (!text.trim()) return null
  return (
    <div className="brief-pin sticky-chip" role="status">
      <span className="brief-pin-label">공지</span>
      <span>{text.trim()}</span>
    </div>
  )
}

function ReadOnlyBody({
  goal,
  schedules,
  deadlines,
  risks,
}: {
  goal: string
  schedules: WeeklyBriefSchedule[]
  deadlines: WeeklyBriefNote[]
  risks: WeeklyBriefNote[]
}) {
  const hasSched = schedules.some((s) => s.title.trim() || s.date.trim())
  const hasDead = deadlines.some((d) => d.text.trim())
  const hasRisk = risks.some((r) => r.text.trim())
  return (
    <div className="brief-body">
      {goal.trim() && (
        <div className="brief-row">
          <div className="brief-label">금주 목표</div>
          <div className="brief-goal">{goal.trim()}</div>
        </div>
      )}
      {hasSched && (
        <div className="brief-row">
          <div className="brief-label">일자별 주요 일정</div>
          <ul className="brief-list">
            {schedules
              .filter((s) => s.title.trim() || s.date.trim())
              .map((s) => (
                <li key={s.id}>
                  <strong>{s.date || '—'}</strong>
                  <span>{s.title || '제목 없음'}</span>
                  {(s.owner || s.place) && (
                    <em>
                      {[s.owner, s.place].filter(Boolean).join(' · ')}
                    </em>
                  )}
                </li>
              ))}
          </ul>
        </div>
      )}
      {hasDead && (
        <div className="brief-row">
          <div className="brief-label">마감·납기</div>
          <ul className="brief-list plain">
            {deadlines
              .filter((d) => d.text.trim())
              .map((d) => (
                <li key={d.id}>{d.text}</li>
              ))}
          </ul>
        </div>
      )}
      {hasRisk && (
        <div className="brief-row">
          <div className="brief-label">주의·리스크</div>
          <ul className="brief-list plain">
            {risks
              .filter((r) => r.text.trim())
              .map((r) => (
                <li key={r.id}>{r.text}</li>
              ))}
          </ul>
        </div>
      )}
    </div>
  )
}

/** Sticky pin + 금주 주요. Manager can edit; employees always see read-only. */
export function WeeklyBriefPanel({ editable = false }: { editable?: boolean }) {
  const { state, updateWeeklyBriefing } = useStore()
  const saved = useMemo(() => currentWeeklyBriefing(state), [state])
  const weekLabel = `${state.weekRange.start} ~ ${state.weekRange.end}`

  const [goal, setGoal] = useState(saved.goal)
  const [pinNotice, setPinNotice] = useState(saved.pinNotice)
  const [schedules, setSchedules] = useState<WeeklyBriefSchedule[]>(saved.schedules)
  const [deadlines, setDeadlines] = useState<WeeklyBriefNote[]>(saved.deadlines)
  const [risks, setRisks] = useState<WeeklyBriefNote[]>(saved.risks)
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)

  const loadFromSaved = () => {
    setGoal(saved.goal)
    setPinNotice(saved.pinNotice)
    setSchedules(saved.schedules)
    setDeadlines(saved.deadlines)
    setRisks(saved.risks)
  }

  const showEmpty = !briefingHasContent(saved) && !editable

  if (showEmpty) {
    return null
  }

  const save = async () => {
    setBusy(true)
    const result = await updateWeeklyBriefing({
      goal,
      pinNotice,
      schedules,
      deadlines,
      risks,
    })
    setBusy(false)
    if (result.ok) setEditing(false)
  }

  const resetDraft = () => {
    const blank = emptyWeeklyBriefing(state.weekRange.start)
    setGoal(blank.goal)
    setPinNotice(blank.pinNotice)
    setSchedules([])
    setDeadlines([])
    setRisks([])
    setEditing(true)
  }

  return (
    <div className="weekly-brief">
      <PinBanner text={editing ? pinNotice : saved.pinNotice} />

      <section className="panel panel-pad brief-panel">
        <div className="brief-head">
          <div>
            <h2>금주 주요</h2>
            <p>
              {weekLabel}
              {saved.updatedAt ? ` · 저장 ${saved.updatedAt}` : ''}
            </p>
          </div>
          {editable && !editing && (
            <div className="brief-actions">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  loadFromSaved()
                  setEditing(true)
                }}
              >
                편집
              </button>
            </div>
          )}
        </div>

        {!editing && (
          <>
            {briefingHasContent(saved) ? (
              <ReadOnlyBody
                goal={saved.goal}
                schedules={saved.schedules}
                deadlines={saved.deadlines}
                risks={saved.risks}
              />
            ) : (
              <p className="hint">아직 등록된 금주 주요가 없습니다. 편집에서 작성하세요.</p>
            )}
          </>
        )}

        {editable && editing && (
          <div className="brief-edit">
            <label className="brief-field">
              <span>공지 고정</span>
              <input
                value={pinNotice}
                onChange={(e) => setPinNotice(e.target.value)}
                placeholder="앱 열 때 상단에 고정 표시"
                maxLength={300}
              />
            </label>
            <label className="brief-field">
              <span>금주 목표 한 줄</span>
              <input
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="이번 주 목표"
                maxLength={200}
              />
            </label>

            <div className="brief-field">
              <div className="brief-field-head">
                <span>일자별 주요 일정</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    setSchedules((list) => [
                      ...list,
                      { id: uid('sch'), date: state.currentDate, title: '', owner: '', place: '' },
                    ])
                  }
                >
                  + 일정
                </button>
              </div>
              <div className="brief-edit-rows">
                {schedules.map((s, idx) => (
                  <div key={s.id} className="brief-edit-row schedule">
                    <input
                      type="date"
                      value={s.date}
                      onChange={(e) =>
                        setSchedules((list) =>
                          list.map((x, i) =>
                            i === idx ? { ...x, date: e.target.value } : x,
                          ),
                        )
                      }
                      aria-label="날짜"
                    />
                    <input
                      value={s.title}
                      onChange={(e) =>
                        setSchedules((list) =>
                          list.map((x, i) =>
                            i === idx ? { ...x, title: e.target.value } : x,
                          ),
                        )
                      }
                      placeholder="제목"
                    />
                    <input
                      value={s.owner ?? ''}
                      onChange={(e) =>
                        setSchedules((list) =>
                          list.map((x, i) =>
                            i === idx ? { ...x, owner: e.target.value } : x,
                          ),
                        )
                      }
                      placeholder="담당(선택)"
                    />
                    <input
                      value={s.place ?? ''}
                      onChange={(e) =>
                        setSchedules((list) =>
                          list.map((x, i) =>
                            i === idx ? { ...x, place: e.target.value } : x,
                          ),
                        )
                      }
                      placeholder="장소/채널"
                    />
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        setSchedules((list) => list.filter((_, i) => i !== idx))
                      }
                      aria-label="일정 삭제"
                    >
                      삭제
                    </button>
                  </div>
                ))}
                {!schedules.length && (
                  <p className="hint">일정이 없습니다. + 일정으로 추가하세요.</p>
                )}
              </div>
            </div>

            <NoteEditor
              label="마감·납기"
              placeholder="외부 약속 / 출고 / 보고 마감"
              notes={deadlines}
              onChange={setDeadlines}
            />
            <NoteEditor
              label="주의·리스크"
              placeholder="짧게 기록"
              notes={risks}
              onChange={setRisks}
            />

            <div className="brief-actions">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={busy}
                onClick={() => void save()}
              >
                {busy ? '저장 중…' : '저장'}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={busy}
                onClick={() => {
                  loadFromSaved()
                  setEditing(false)
                }}
              >
                취소
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={busy}
                onClick={resetDraft}
              >
                비우기
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

function NoteEditor({
  label,
  placeholder,
  notes,
  onChange,
}: {
  label: string
  placeholder: string
  notes: WeeklyBriefNote[]
  onChange: (next: WeeklyBriefNote[]) => void
}) {
  return (
    <div className="brief-field">
      <div className="brief-field-head">
        <span>{label}</span>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onChange([...notes, { id: uid('note'), text: '' }])}
        >
          + 추가
        </button>
      </div>
      <div className="brief-edit-rows">
        {notes.map((n, idx) => (
          <div key={n.id} className="brief-edit-row note">
            <input
              value={n.text}
              onChange={(e) =>
                onChange(
                  notes.map((x, i) => (i === idx ? { ...x, text: e.target.value } : x)),
                )
              }
              placeholder={placeholder}
            />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onChange(notes.filter((_, i) => i !== idx))}
              aria-label={`${label} 삭제`}
            >
              삭제
            </button>
          </div>
        ))}
        {!notes.length && <p className="hint">항목이 없습니다.</p>}
      </div>
    </div>
  )
}
