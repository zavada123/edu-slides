import { StrictMode, useState } from "react"
import { createRoot } from "react-dom/client"
import { parseDeck } from "../core/parse.ts"
import { freeScenario } from "../scenarios/free.ts"
import { nextScenario, scenarioById, scenarios } from "../scenarios/index.ts"
import { EduSlides } from "../react.ts"
import "../ui/slides.css"
import "../ui/ribbon.css"
import "./demo.css"

const FREE = "free"
const FREE_KEY = "edu-slides:free-deck"

const readFreeDeck = () => {
  try {
    const text = localStorage.getItem(FREE_KEY)
    return text === null ? null : parseDeck(JSON.parse(text))
  } catch {
    return null
  }
}

const saveFreeDeck = (deck: unknown) => {
  try {
    localStorage.setItem(FREE_KEY, JSON.stringify(deck))
  } catch {
    // Private mode or full storage: the deck stays only on this page.
  }
}

const Demo = () => {
  const initial = new URLSearchParams(location.search).get("task") ?? scenarios[0]?.id ?? ""
  const [id, setId] = useState(initial === FREE ? FREE : scenarioById(initial)?.id ?? scenarios[0]?.id ?? "")
  const [solved, setSolved] = useState<ReadonlyArray<string>>([])
  const scenario = id === FREE ? freeScenario : scenarioById(id)
  if (!scenario) return null
  const next = nextScenario(id)
  const saved = id === FREE ? readFreeDeck() : null
  return (
    <main className="demo">
      <header className="demo-head">
        <h1>Тренажер «Презентації»</h1>
        <label>
          Вправа:{" "}
          <select value={id} onChange={(e) => setId(e.target.value)}>
            <option value={FREE}>Вільний режим: своя презентація</option>
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.grade} кл. · {s.title} {solved.includes(s.id) ? "✓" : ""}
              </option>
            ))}
          </select>
        </label>
      </header>
      {id === FREE ? (
        <EduSlides key={FREE} scenario={freeScenario} free selfCheck={false} onChange={saveFreeDeck} {...(saved === null ? {} : { initialDeck: saved })} />
      ) : (
        <EduSlides
          key={scenario.id}
          scenario={scenario}
          onCheck={(ok) => ok && setSolved((list) => (list.includes(id) ? list : [...list, id]))}
          {...(next ? { onNext: () => setId(next.id) } : {})}
        />
      )}
    </main>
  )
}

const root = document.getElementById("root")
if (root) createRoot(root).render(<StrictMode><Demo /></StrictMode>)
