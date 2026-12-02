import { describe, expect, it } from "vitest"
import { DEFAULT_TEXT_STYLE } from "./model.ts"
import { parseDeck } from "./parse.ts"
import { formatAll, formatRange, type Formatted, layoutText, rangeStyle, replaceRange, runsOf, settle } from "./richText.ts"

const box = (text: string): Formatted => ({ text, style: DEFAULT_TEXT_STYLE })
/** Every letter is 10 units wide, a space too. */
const measure = (t: string) => t.length * 10

describe("formatRange", () => {
  it("makes one word bold and keeps the rest", () => {
    const f = formatRange(box("Мій кіт"), 4, 7, { bold: true })
    expect(f.style.bold).toBe(false)
    expect(f.runs).toEqual([{ text: "Мій ", style: {} }, { text: "кіт", style: { bold: true } }])
  })
  it("moves a change of the whole text to the box style", () => {
    const f = formatRange(formatRange(box("Мій кіт"), 4, 7, { bold: true }), 0, 4, { bold: true })
    expect(f.style.bold).toBe(true)
    expect(f.runs).toBeUndefined()
  })
  it("takes a value back to the box style with null", () => {
    const f = formatRange(formatRange(box("abc"), 0, 1, { script: "super" }), 0, 3, { script: null })
    expect(f.runs).toBeUndefined()
  })
  it("changes each size by its own value", () => {
    const f = formatAll(formatRange(box("ab"), 0, 1, { size: 40 }), (s) => ({ size: s.size + 4 }))
    expect(runsOf(f).map((r) => r.style.size ?? f.style.size)).toEqual([44, 32])
  })
  it("sets the box style of an empty box", () => {
    expect(formatAll(box(""), { italic: true }).style.italic).toBe(true)
  })
})

describe("replaceRange", () => {
  it("types with the style of the letter before", () => {
    const f = formatRange(box("ab"), 1, 2, { color: "#ff0000" })
    const g = replaceRange(f, 2, 2, "c", { color: "#ff0000" })
    expect(g.text).toBe("abc")
    expect(g.runs).toEqual([{ text: "a", style: {} }, { text: "bc", style: { color: "#ff0000" } }])
  })
  it("deletes across runs", () => {
    const f = formatRange(box("abcd"), 1, 3, { bold: true })
    expect(replaceRange(f, 0, 2, "", {})).toEqual({ text: "cd", style: DEFAULT_TEXT_STYLE, runs: [{ text: "c", style: { bold: true } }, { text: "d", style: {} }] })
  })
})

describe("rangeStyle", () => {
  it("shows bold only when every letter is bold", () => {
    const f = formatRange(box("ab cd"), 0, 2, { bold: true })
    expect(rangeStyle(f, 0, 2).bold).toBe(true)
    expect(rangeStyle(f, 0, 5).bold).toBe(false)
    expect(rangeStyle(f, 1, 1).bold).toBe(true)
  })
})

describe("settle", () => {
  it("drops run values equal to the box", () => {
    expect(settle("ab", DEFAULT_TEXT_STYLE, [{ text: "a", style: { bold: false } }, { text: "b", style: { italic: true } }]).runs).toEqual([
      { text: "a", style: {} },
      { text: "b", style: { italic: true } }
    ])
  })
})

describe("layoutText", () => {
  it("wraps at word ends", () => {
    const l = layoutText(box("aaa bbb ccc"), 16 + 75, 100, false, measure)
    expect(l.pieces.map((p) => [p.text, p.x, Math.round(p.y)])).toEqual([
      ["aaa", 8, 30],
      [" ", 38, 30],
      ["bbb", 48, 30],
      ["ccc", 8, 58]
    ])
  })
  it("centres a line and the block", () => {
    const f: Formatted = { text: "ab", style: { ...DEFAULT_TEXT_STYLE, align: "center" } }
    const p = layoutText(f, 116, 100, true, measure).pieces[0]
    expect(p?.x).toBe(8 + 40)
    expect(Math.round(p?.y ?? 0)).toBe(Math.round(8 + (84 - 28) / 2 + 28 * 0.8))
  })
  it("puts list markers and a hanging indent", () => {
    const f: Formatted = { text: "aaaa bbbb\ncc", style: { ...DEFAULT_TEXT_STYLE, list: "number" } }
    const l = layoutText(f, 16 + 75, 200, false, measure)
    expect(l.pieces.filter((p) => p.x === 8).map((p) => p.text)).toEqual(["1. ", "2. "])
    expect(l.pieces.find((p) => p.text === "bbbb")?.x).toBe(8 + 30)
  })
  it("breaks a word wider than the box", () => {
    const l = layoutText(box("abcdefgh"), 16 + 30, 200, false, measure)
    expect(l.pieces.map((p) => p.text)).toEqual(["abc", "def", "gh"])
  })
  it("draws x² smaller and higher", () => {
    const f = formatRange(box("x2"), 1, 2, { script: "super" })
    const [x, two] = layoutText(f, 200, 100, false, measure).pieces
    expect(two?.size).toBeCloseTo(28 * 0.6)
    expect(two?.y ?? 0).toBeLessThan(x?.y ?? 0)
  })
  it("uses the line spacing", () => {
    const f: Formatted = { text: "a\nb", style: { ...DEFAULT_TEXT_STYLE, lineSpacing: 2 } }
    expect(layoutText(f, 200, 200, false, measure).height).toBe(28 * 2 * 2)
  })
})

describe("parseDeck runs", () => {
  const deck = (runs: unknown) => ({
    slides: [{ id: "s1", layout: "blank", background: "#ffffff", hidden: false, transition: { effect: "none", duration: 1 }, notes: "", elements: [{ id: "t1", kind: "text", role: "caption", x: 0, y: 0, width: 100, height: 50, rotation: 0, name: "", text: "ab", style: {}, runs }] }]
  })
  const textOf = (d: ReturnType<typeof parseDeck>) => d?.slides[0]?.elements[0]
  it("keeps runs that add up to the text", () => {
    const el = textOf(parseDeck(deck([{ text: "a", style: { bold: true, script: "sub" } }, { text: "b", style: {} }])))
    expect(el && "runs" in el ? el.runs : null).toEqual([{ text: "a", style: { bold: true, script: "sub" } }, { text: "b", style: {} }])
  })
  it("drops runs that do not match the text", () => {
    const el = textOf(parseDeck(deck([{ text: "zz", style: { bold: true } }])))
    expect(el && "runs" in el).toBe(false)
  })
  it("refuses a bad run style", () => {
    expect(parseDeck(deck([{ text: "ab", style: { color: "red" } }]))).toBeNull()
  })
})
