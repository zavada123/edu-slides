import type { Slide, SlideElement } from "./model.ts"

export interface StepItem {
  readonly el: SlideElement
  /** Seconds after the click. */
  readonly delay: number
}

/** Groups animations into clicks: «За клацанням» starts a new click, «Разом» and «Після» join the last one. */
const stepsOf = (elements: ReadonlyArray<SlideElement>): ReadonlyArray<ReadonlyArray<StepItem>> => {
  const steps: StepItem[][] = []
  let lastDelay = 0
  let lastDuration = 0
  for (const el of elements) {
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

/** The clicks of a slide in its order. Effects with a trigger wait for their object and are not here. */
export const animationSteps = (slide: Slide): ReadonlyArray<ReadonlyArray<StepItem>> =>
  stepsOf(slide.elements.filter((e) => e.animation !== undefined && e.animation.trigger === undefined))

/**
 * The clicks on one trigger object, as PowerPoint's interactive sequence: each click on the object plays the next
 * group of its effects («Разом» and «Після» join the group before them).
 */
export const triggerSteps = (slide: Slide, triggerId: string): ReadonlyArray<ReadonlyArray<StepItem>> =>
  stepsOf(slide.elements.filter((e) => e.animation?.trigger === triggerId))

/** Ids of the objects of a slide that trigger effects, in the order of the slide. */
export const triggerIds = (slide: Slide): ReadonlyArray<string> => {
  const used = new Set(slide.elements.flatMap((e) => (e.animation?.trigger === undefined ? [] : [e.animation.trigger])))
  return slide.elements.filter((e) => used.has(e.id)).map((e) => e.id)
}
