import type { Scenario } from "./types.ts"

/** Free mode: one empty title slide, no task and nothing to check. Use it with `<EduSlides free />`. */
export const freeScenario: Scenario = {
  id: "free",
  grade: 0,
  title: "Вільна презентація",
  task: [],
  start: [{ layout: "title" }],
  goals: []
}
