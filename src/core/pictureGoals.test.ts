import { describe, expect, test } from "vitest"
import { checkGoals, describeGoal, type Goal } from "./goals.ts"
import { addElement, newShape, updateElement } from "./ops.ts"
import { buildDeck } from "./start.ts"

const ok = (deck: ReturnType<typeof buildDeck>, goal: Goal): boolean => checkGoals(deck, [goal])[0]?.ok ?? false

/** The hamster at the top right (700…880 × 130…310), the bowl at the bottom left (120…328 × 380…510). */
const meal = buildDeck([
  {
    layout: "titleOnly",
    title: "Обід",
    pictures: [
      { asset: "library:hamster", x: 700, y: 130, height: 180 },
      { asset: "library:bowl", x: 120, y: 380, height: 130 }
    ]
  }
])

/** An arrow with its tail at `tail`, turned by `degrees`, `length` long and 80 high. */
const arrowAt = (tail: readonly [number, number], degrees: number, length: number) => {
  const a = (degrees * Math.PI) / 180
  return { ...newShape("arrow"), width: length, height: 80, rotation: degrees, x: tail[0] + 40 * Math.sin(a), y: tail[1] - 40 * Math.cos(a) }
}

const toBowl: Goal = { type: "arrow", slides: 1, from: "library:hamster", to: "library:bowl" }

describe("arrow", () => {
  test("is met when the tail is at the first picture and the point at the second", () => {
    // Arrange
    const deck = addElement(meal, "s1", arrowAt([690, 300], 165.6, 361))

    // Act + Assert
    expect(ok(deck, toBowl)).toBe(true)
  })

  test("an arrow that points the other way or not far enough is not met", () => {
    // Arrange
    const backwards = addElement(meal, "s1", arrowAt([340, 390], -14.4, 361))
    const short = addElement(meal, "s1", arrowAt([690, 300], 165.6, 180))
    const straight = addElement(meal, "s1", arrowAt([690, 300], 180, 361))

    // Act + Assert
    expect(ok(backwards, toBowl)).toBe(false)
    expect(ok(short, toBowl)).toBe(false)
    expect(ok(straight, toBowl)).toBe(false)
  })

  test("needs both pictures on the slide", () => {
    const deck = addElement(buildDeck([{ layout: "blank", pictures: [{ asset: "library:hamster", x: 700, y: 130 }] }]), "s1", arrowAt([690, 300], 165.6, 361))
    expect(ok(deck, toBowl)).toBe(false)
  })
})

describe("apart", () => {
  const slide = buildDeck([
    {
      layout: "titleOnly",
      title: "Бублик обідає",
      pictures: [{ asset: "library:hamster", x: 180, y: 40, height: 480 }],
      shapes: [{ shape: "callout", text: "Де моя морква?", x: 580, y: 150, width: 320, height: 170 }]
    }
  ])

  test("a picture over a shape is not met; a picture beside it is", () => {
    const moved = updateElement(slide, "s1", "s1-p1", { x: 60, y: 170, width: 260, height: 260 })
    expect(ok(slide, { type: "apart", slides: 1 })).toBe(false)
    expect(ok(moved, { type: "apart", slides: 1 })).toBe(true)
  })

  test("edges that touch by a few units still count as apart", () => {
    const touching = updateElement(slide, "s1", "s1-p1", { x: 325, y: 170, width: 260, height: 260 })
    expect(ok(touching, { type: "apart", slides: 1 })).toBe(true)
  })
})

describe("picture rotation and shape words", () => {
  const rocket = buildDeck([{ layout: "blank", pictures: [{ asset: "library:rocket", x: 560, y: 220, height: 300, rotation: 90 }] }])
  const straight: Goal = { type: "picture", asset: "library:rocket", rotation: 0 }

  test("rotation allows a few degrees either side of the angle", () => {
    expect(ok(rocket, straight)).toBe(false)
    expect(ok(updateElement(rocket, "s1", "s1-p1", { rotation: 354 }), straight)).toBe(true)
    expect(ok(updateElement(rocket, "s1", "s1-p1", { rotation: -6 }), straight)).toBe(true)
    expect(ok(updateElement(rocket, "s1", "s1-p1", { rotation: 20 }), straight)).toBe(false)
  })

  test("shape checks the words inside it and its colour", () => {
    const deck = addElement(buildDeck([{ layout: "blank" }]), "s1", { ...newShape("callout"), text: "Я  ЛЮБЛЮ моркву!", fill: "#e11d48" })
    expect(ok(deck, { type: "shape", shape: "callout", contains: "люблю моркву" })).toBe(true)
    expect(ok(deck, { type: "shape", shape: "callout", contains: "сир" })).toBe(false)
    expect(ok(deck, { type: "shape", fill: "#dc2626" })).toBe(true)
    expect(ok(deck, { type: "shape", fill: "#2563eb" })).toBe(false)
  })

  test("the new goals have Ukrainian text and a hint", () => {
    const goals: ReadonlyArray<Goal> = [toBowl, { type: "apart" }, straight, { type: "shape", shape: "arrow", contains: "А", fill: "#dc2626" }]
    for (const r of checkGoals(meal, goals)) {
      expect(r.text.length).toBeGreaterThan(5)
      expect(r.hint.length).toBeGreaterThan(5)
    }
    expect(describeGoal(toBowl)).toContain("Хом'як Бублик")
    expect(describeGoal({ type: "shape", fill: "#dc2626" })).toContain("червоний")
  })
})
