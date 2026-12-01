import type { GoalResult } from "../core/goals.ts"
import type { Scenario } from "../scenarios/types.ts"

interface Props {
  readonly scenario: Scenario
  readonly results: ReadonlyArray<GoalResult> | null
  readonly open: boolean
  readonly selfCheck: boolean
  readonly onNext: (() => void) | undefined
  readonly onToggle: () => void
  readonly onCheck: () => void
  readonly onReset: () => void
}

/** The task card: what to do, «Перевірити» and the result of each condition. Same layout as in edu-sheets. */
export const TaskPanel = ({ scenario, results, open, selfCheck, onNext, onToggle, onCheck, onReset }: Props) => {
  const solved = results !== null && results.length > 0 && results.every((r) => r.ok)
  return (
    <div className={`esl-task ${open ? "is-open" : ""}`}>
      <div className="esl-task-head">
        {scenario.grade > 0 && <span className="esl-grade">{scenario.grade} клас</span>}
        <h2>{scenario.title}</h2>
        <button type="button" className="esl-icon-btn" aria-expanded={open} aria-label={open ? "Сховати завдання" : "Показати завдання"} onClick={onToggle}>
          {open ? "▴" : "▾"}
        </button>
      </div>
      {open && (
        <>
          <ol className="esl-task-steps">
            {scenario.task.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <div className="esl-task-actions">
            {selfCheck && (
              <button type="button" className="esl-check" data-command="task.check" onClick={onCheck}>
                Перевірити
              </button>
            )}
            <button type="button" className="esl-reset" onClick={onReset}>
              Почати спочатку
            </button>
          </div>
          {results !== null && (
            <div className={`esl-results ${solved ? "is-solved" : ""}`} role="status">
              <p className="esl-results-head">{solved ? "🎉 Молодець! Усе виконано." : `Виконано ${results.filter((r) => r.ok).length} з ${results.length}`}</p>
              <ul>
                {results.map((r) => (
                  <li key={r.text} className={r.ok ? "is-ok" : "is-bad"}>
                    <span aria-hidden="true">{r.ok ? "✅" : "❌"}</span> {r.text}
                    {!r.ok && r.hint !== "" && <small>{r.hint}</small>}
                  </li>
                ))}
              </ul>
              {solved && onNext !== undefined && (
                <button type="button" className="esl-next" onClick={onNext}>
                  Наступна вправа →
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
