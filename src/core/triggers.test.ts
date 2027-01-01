import { describe, expect, test } from "vitest"
import { scenarioById } from "../scenarios/index.ts"
import { solutions } from "../scenarios/solutions.ts"
import { checkGoals, type GoalResult } from "./goals.ts"
import type { Animation, Deck } from "./model.ts"
import { deleteElement, duplicateSlide, renameElement, setTrigger, updateElement } from "./ops.ts"
import { parseDeck } from "./parse.ts"
import { timingXml } from "./pptxMotion.ts"
import { buildDeck } from "./start.ts"
import { animationSteps, triggerIds, triggerSteps } from "./steps.ts"

const fadeIn: Animation = { group: "entrance", effect: "fade", start: "click", duration: 1 }

/** One slide: a picture (`s1-p1`) and two captions (`s1-c1`, `s1-c2`). */
const quiz = (): Deck =>
  buildDeck([
    {
      layout: "blank",
      pictures: [{ asset: "library:sun", x: 100, y: 100, name: "Малюнок 1" }],
      texts: [
        { text: "Правильно!", x: 100, y: 400, width: 300 },
        { text: "Далі", x: 500, y: 400, width: 300 }
      ]
    }
  ])

const withEffects = (deck: Deck): Deck =>
  setTrigger(updateElement(updateElement(deck, "s1", "s1-c1", { animation: fadeIn }), "s1", "s1-c2", { animation: fadeIn }), "s1", "s1-c1", "s1-p1")

const failed = (results: ReadonlyArray<GoalResult>): ReadonlyArray<string> => results.filter((r) => !r.ok).map((r) => r.text)

describe("triggers", () => {
  test("an effect with a trigger leaves the order of clicks and waits for its object", () => {
    // Arrange
    const deck = withEffects(quiz())
    const slide = deck.slides[0]
    if (!slide) throw new Error("no slide")

    // Act
    const main = animationSteps(slide)
    const bySun = triggerSteps(slide, "s1-p1")

    // Assert
    expect(main.map((s) => s.map((i) => i.el.id))).toEqual([["s1-c2"]])
    expect(bySun.map((s) => s.map((i) => i.el.id))).toEqual([["s1-c1"]])
    expect(triggerIds(slide)).toEqual(["s1-p1"])
  })

  test("a trigger needs an animation and an object of the same slide", () => {
    const deck = quiz()
    expect(setTrigger(deck, "s1", "s1-c1", "s1-p1")).toEqual(deck)
    const animated = updateElement(deck, "s1", "s1-c1", { animation: fadeIn })
    expect(setTrigger(animated, "s1", "s1-c1", "nothing")).toEqual(animated)
    const off = setTrigger(setTrigger(animated, "s1", "s1-c1", "s1-p1"), "s1", "s1-c1", null)
    expect(off.slides[0]?.elements.find((e) => e.id === "s1-c1")?.animation).toEqual(fadeIn)
  })

  test("deleting the trigger object puts its effects back in order", () => {
    const deck = deleteElement(withEffects(quiz()), "s1", "s1-p1")
    expect(deck.slides[0]?.elements.find((e) => e.id === "s1-c1")?.animation).toEqual(fadeIn)
  })

  test("a copy of a slide keeps its triggers on the copied objects", () => {
    const { deck, slideId } = duplicateSlide(withEffects(quiz()), "s1")
    const copy = deck.slides.find((s) => s.id === slideId)
    const picture = copy?.elements.find((e) => e.kind === "image")
    const caption = copy?.elements.find((e) => e.kind === "text" && e.text === "Правильно!")
    expect(picture?.id).not.toBe("s1-p1")
    expect(caption?.animation?.trigger).toBe(picture?.id)
  })

  test("parseDeck keeps a trigger to an object of the slide and drops one to nothing", () => {
    // Arrange
    const deck = withEffects(quiz())
    const raw = JSON.parse(JSON.stringify(deck))
    raw.slides[0].elements[1].animation.trigger = "lost"

    // Act
    const kept = parseDeck(JSON.parse(JSON.stringify(deck)))
    const dropped = parseDeck(raw)

    // Assert
    expect(kept?.slides[0]?.elements.find((e) => e.id === "s1-c1")?.animation?.trigger).toBe("s1-p1")
    expect(dropped?.slides[0]?.elements.find((e) => e.id === "s1-c1")?.animation).toEqual(fadeIn)
  })

  test("the PowerPoint timing has an interactive sequence on a click of the trigger shape", () => {
    const item = { spid: 3, animation: fadeIn, delay: 0, hasText: true }
    const xml = timingXml([], [{ spid: 2, steps: [[item]] }])
    expect(xml).toContain('nodeType="interactiveSeq"')
    expect(xml).toContain('<p:cond evt="onClick" delay="0"><p:tgtEl><p:spTgt spid="2"/></p:tgtEl></p:cond>')
    expect(xml).not.toContain("mainSeq")
    const ids = xml.match(/<p:cTn id="\d+"/g) ?? []
    expect(new Set(ids).size).toBe(ids.length)
  })

  test("renaming trims the name and refuses an empty one", () => {
    const deck = quiz()
    expect(renameElement(deck, "s1", "s1-p1", "  Сонце ").slides[0]?.elements.find((e) => e.id === "s1-p1")?.name).toBe("Сонце")
    expect(renameElement(deck, "s1", "s1-p1", "   ")).toEqual(deck)
  })
})

describe("grade 7 goals refuse wrong answers", () => {
  const solve = (id: string): { readonly start: Deck; readonly solved: Deck; readonly goals: NonNullable<ReturnType<typeof scenarioById>>["goals"] } => {
    const scenario = scenarioById(id)
    const solution = solutions[id]
    if (!scenario || !solution) throw new Error(id)
    const start = buildDeck(scenario.start)
    return { start, solved: solution(start), goals: scenario.goals }
  }

  test("a menu item that leads to the wrong slide does not count", () => {
    // Arrange
    const { solved, goals } = solve("g7-lviv-menu")
    const opera = solved.slides[1]?.elements.find((e) => e.kind === "text" && e.text === "Оперний театр")
    if (!opera) throw new Error("no menu item")

    // Act
    const wrong = updateElement(solved, "s2", opera.id, { link: { slide: "s5" } })

    // Assert
    expect(failed(checkGoals(wrong, goals))).toEqual(["На слайді 2 «Оперний театр» — посилання на слайд «Оперний театр»"])
  })

  test("a link from the title instead of the menu item does not count", () => {
    const { start, goals } = solve("g7-lviv-menu")
    const fromTitle = updateElement(start, "s2", "s2-t1", { link: { slide: "s3" } })
    expect(checkGoals(fromTitle, goals)[0]?.ok).toBe(false)
  })

  test("a web link needs the right page", () => {
    const { solved, goals } = solve("g7-kyiv-web")
    const other = updateElement(solved, "s2", "s2-c1", { link: { url: "https://uk.wikipedia.org/wiki/Львів" } })
    expect(checkGoals(other, goals)[0]?.ok).toBe(false)
  })

  test("«Правильно!» on a click of the rocket is a wrong trigger", () => {
    // Arrange
    const { solved, goals } = solve("g7-star-quiz")

    // Act
    const swapped = setTrigger(solved, "s1", "s1-c2", "s1-p1")

    // Assert
    expect(failed(checkGoals(swapped, goals))).toEqual(["Напис «Правильно!» з'являється після клацання на сонце"])
  })

  test("captions that only appear in order, without triggers, do not count", () => {
    const { start, goals } = solve("g7-riddles")
    const inOrder = updateElement(updateElement(start, "s1", "s1-c1", { animation: fadeIn }), "s1", "s1-c2", { animation: fadeIn })
    expect(checkGoals(inOrder, goals).every((r) => !r.ok)).toBe(true)
  })
})
