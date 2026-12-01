import type { Slide, SlideElement } from "./model.ts"

export interface StepItem {
  readonly el: SlideElement
  /** Seconds after the click. */
  readonly delay: number
}

/** Groups a slide's animations into clicks: «За клацанням» starts a new click, «Разом» and «Після» join the last one. */
export const animationSteps = (slide: Slide): ReadonlyArray<ReadonlyArray<StepItem>> => {
  const steps: StepItem[][] = []
  let lastDelay = 0
  let lastDuration = 0
  for (const el of slide.elements) {
    const a = el.animation
    if (!a) continue
    const current = steps[steps.length - 1]
    if (a.start === "click" || !current) {
      steps.push([{ el, delay: 0 }])
      lastDelay = 0
    } else {
      lastDelay = a.start === "with" ? lastDelay : lastDelay + lastDuration
      current.push({ el, delay: lastDelay })
    }
    lastDuration = a.duration
  }
  return steps
}
