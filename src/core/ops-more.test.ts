import { describe, expect, test } from "vitest"
import { listText, THEMES } from "./model.ts"
import { addSlide, alignToSlide, applyTheme, backgroundToAll, cloneElement, newShape, setBackgroundImage } from "./ops.ts"
import { parseDeck } from "./parse.ts"
import { buildDeck } from "./start.ts"

const deck = () => buildDeck([{ layout: "title", title: "А", background: "#facc15" }, { layout: "titleContent", title: "Б", body: "текст" }])

describe("lists", () => {
  test("bullets and numbers go before lines that are not empty", () => {
    expect(listText("один\n\nдва", "bullet")).toBe("• один\n\n• два")
    expect(listText("один\n\nдва\nтри", "number")).toBe("1. один\n\n2. два\n3. три")
    expect(listText("один", "none")).toBe("один")
  })

  test("the parser reads a list and gives none to old decks", () => {
    const raw = JSON.parse(JSON.stringify(deck()))
    raw.slides[1].elements[1].style.list = "number"
    delete raw.slides[1].elements[0].style.list
    const parsed = parseDeck(raw)
    const [title, body] = parsed?.slides[1]?.elements ?? []
    expect(title?.kind === "text" && title.style.list).toBe("none")
    expect(body?.kind === "text" && body.style.list).toBe("number")
    raw.slides[1].elements[1].style.list = "<b>"
    expect(parseDeck(raw)).toBeNull()
  })
})

describe("objects", () => {
  test("a clone has a new id and moves by the offset", () => {
    const shape = newShape("heart")
    const copy = cloneElement(shape, 20)
    expect(copy.id).not.toBe(shape.id)
    expect([copy.x - shape.x, copy.y - shape.y]).toEqual([20, 20])
  })

  test("align puts an object at the edges and in the middle of the slide", () => {
    const d = deck()
    const id = "s2-t2"
    const at = (where: Parameters<typeof alignToSlide>[3]) => alignToSlide(d, "s2", id, where).slides[1]?.elements.find((e) => e.id === id)
    expect(at("left")?.x).toBe(0)
    expect(at("right")?.x).toBe(960 - 840)
    expect(at("center")?.x).toBe(60)
    expect(at("bottom")?.y).toBe(540 - 360)
  })
})

describe("background pictures and themes", () => {
  test("a background picture goes on and off, and to all slides", () => {
    const d = setBackgroundImage(deck(), "s1", "upload:abc-123")
    expect(d.slides[0]?.backgroundImage).toBe("upload:abc-123")
    const all = backgroundToAll(d, d.slides[0] ?? d.slides[1]!)
    expect(all.slides.map((s) => [s.background, s.backgroundImage])).toEqual([["#facc15", "upload:abc-123"], ["#facc15", "upload:abc-123"]])
    expect("backgroundImage" in (setBackgroundImage(d, "s1", null).slides[0] ?? {})).toBe(false)
    expect(parseDeck(JSON.parse(JSON.stringify(all)))).toEqual(all)
  })

  test("the parser refuses a background picture that is a URL", () => {
    const raw = JSON.parse(JSON.stringify(deck()))
    raw.slides[0].backgroundImage = "https://example.com/a.png"
    expect(parseDeck(raw)).toBeNull()
  })

  test("a theme colours every slide and its text and takes away background pictures", () => {
    const night = THEMES.find((t) => t.id === "night")!
    const d = applyTheme(setBackgroundImage(deck(), "s1", "library:sun"), night)
    expect(d.slides.every((s) => s.background === night.background && s.backgroundImage === undefined)).toBe(true)
    const [title, body] = d.slides[1]?.elements ?? []
    expect(title?.kind === "text" && [title.style.color, title.style.font]).toEqual([night.title, night.font])
    expect(body?.kind === "text" && body.style.color).toBe(night.text)
  })

  test("a new slide follows the design of the slide before it", () => {
    const night = THEMES.find((t) => t.id === "night")!
    const d = setBackgroundImage(applyTheme(deck(), night), "s2", "library:sun")
    const { deck: next, slideId } = addSlide(d, 1, "titleContent")
    const added = next.slides.find((s) => s.id === slideId)
    expect([added?.background, added?.backgroundImage]).toEqual([night.background, "library:sun"])
    const [title, body] = added?.elements ?? []
    expect(title?.kind === "text" && title.style.color).toBe(night.title)
    expect(body?.kind === "text" && [body.style.color, body.style.font]).toEqual([night.text, night.font])
  })
})
