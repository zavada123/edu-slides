/**
 * Words with their own formatting inside one text box, as in PowerPoint: a box has a style, and its text may be cut
 * into runs that change some of it (bold, a colour, a size). Plain data only: the runs hold strings, never markup.
 *
 * The box style stays the formatting of the whole text: a change that covers every character moves to the box style
 * (`settle`), so the checks of a task («the title is bold») read the box as before.
 */
import { type RunKey, RUN_KEYS, type RunStyle, type Script, type TextRun, type TextStyle } from "./model.ts"

/** The text of a box and its runs. */
export interface Formatted {
  readonly text: string
  readonly style: TextStyle
  readonly runs?: ReadonlyArray<TextRun>
}

/** What a format command changes: a value sets it, `null` takes it back to the box style. */
export type RunPatch = { readonly [K in RunKey]?: RunStyle[K] | null }

/** The formatting of one character: the box style with the run on top. */
export type CharStyle = TextStyle & { readonly script: Script | "none" }

/** The runs of a box; one run with no changes when it has none or they do not match the text. */
export const runsOf = (f: { readonly text: string; readonly runs?: ReadonlyArray<TextRun> }): ReadonlyArray<TextRun> =>
  f.runs && f.runs.map((r) => r.text).join("") === f.text ? f.runs : [{ text: f.text, style: {} }]

export const charStyle = (box: TextStyle, run: RunStyle): CharStyle => ({ ...box, ...run, script: run.script ?? "none" })

const sameValue = (a: RunStyle, b: RunStyle, k: RunKey): boolean => a[k] === b[k]

export const sameStyle = (a: RunStyle, b: RunStyle): boolean => RUN_KEYS.every((k) => sameValue(a, b, k))

/** A style without the keys of `keys`. */
const without = (s: RunStyle, keys: ReadonlyArray<RunKey>): RunStyle => {
  const out: Record<string, unknown> = { ...s }
  for (const k of keys) delete out[k]
  return out as RunStyle
}

/** Joins neighbours of the same style and drops empty runs. */
export const normalize = (runs: ReadonlyArray<TextRun>): ReadonlyArray<TextRun> => {
  const out: TextRun[] = []
  for (const r of runs) {
    if (r.text === "") continue
    const last = out[out.length - 1]
    if (last && sameStyle(last.style, r.style)) out[out.length - 1] = { text: last.text + r.text, style: last.style }
    else out.push(r)
  }
  return out
}

/**
 * The box after an edit: a value that every run with text shares moves to the box style, a run value equal to the
 * box style is dropped, and the runs go away when nothing is left in them.
 */
export const settle = (text: string, style: TextStyle, runs: ReadonlyArray<TextRun>): Formatted => {
  const parts = normalize(runs).filter((r) => r.text !== "")
  if (text === "" || parts.length === 0) return { text, style }
  let box: TextStyle = style
  for (const k of RUN_KEYS) {
    if (k === "script") continue
    const first = parts[0]?.style[k]
    if (first !== undefined && parts.every((r) => r.style[k] === first)) box = { ...box, [k]: first }
  }
  const cleaned = normalize(
    parts.map((r) => ({ text: r.text, style: without(r.style, RUN_KEYS.filter((k) => k !== "script" && r.style[k] === box[k])) }))
  )
  return cleaned.every((r) => Object.keys(r.style).length === 0) ? { text, style: box } : { text, style: box, runs: cleaned }
}

/** Cuts the runs at `at` (a character position), so that a run starts there. */
const splitAt = (runs: ReadonlyArray<TextRun>, at: number): ReadonlyArray<TextRun> => {
  const out: TextRun[] = []
  let pos = 0
  for (const r of runs) {
    const end = pos + r.text.length
    if (at > pos && at < end) out.push({ text: r.text.slice(0, at - pos), style: r.style }, { text: r.text.slice(at - pos), style: r.style })
    else out.push(r)
    pos = end
  }
  return out
}

const patched = (s: RunStyle, patch: RunPatch): RunStyle => {
  const out: Record<string, unknown> = { ...s }
  for (const k of RUN_KEYS) {
    const v = patch[k]
    if (v === null) delete out[k]
    else if (v !== undefined) out[k] = v
  }
  return out as RunStyle
}

/** A patch for every run, or one that depends on the formatting of the run (Ctrl+] makes each size larger). */
export type Format = RunPatch | ((s: CharStyle) => RunPatch)

/** Formats the characters from `start` to `end` and gives the box back settled. An empty box takes it as its style. */
export const formatRange = (f: Formatted, start: number, end: number, format: Format): Formatted => {
  const patchFor = (s: RunStyle): RunPatch => (typeof format === "function" ? format(charStyle(f.style, s)) : format)
  if (f.text === "") {
    const p = patchFor({})
    let box: TextStyle = f.style
    for (const k of RUN_KEYS) {
      const v = p[k]
      if (k !== "script" && v !== undefined && v !== null) box = { ...box, [k]: v }
    }
    return { text: f.text, style: box }
  }
  const a = Math.max(0, Math.min(start, end))
  const b = Math.min(f.text.length, Math.max(start, end))
  if (a === b) return f
  let pos = 0
  const runs = splitAt(splitAt(runsOf(f), a), b).map((r) => {
    const inside = pos >= a && pos + r.text.length <= b
    pos += r.text.length
    return inside ? { text: r.text, style: patched(r.style, patchFor(r.style)) } : r
  })
  return settle(f.text, f.style, runs)
}

/** Formats the whole text: the box buttons when the box is selected, not typed in. */
export const formatAll = (f: Formatted, format: Format): Formatted => formatRange(f, 0, f.text.length, format)

/** Puts `insert` in place of the characters from `start` to `end`, with the run style `style`. */
export const replaceRange = (f: Formatted, start: number, end: number, insert: string, style: RunStyle): Formatted => {
  const a = Math.max(0, Math.min(start, end, f.text.length))
  const b = Math.min(f.text.length, Math.max(start, end))
  const parts = splitAt(splitAt(runsOf(f), a), b)
  const before: TextRun[] = []
  const after: TextRun[] = []
  let pos = 0
  for (const r of parts) {
    if (pos + r.text.length <= a) before.push(r)
    else if (pos >= b) after.push(r)
    pos += r.text.length
  }
  const text = f.text.slice(0, a) + insert + f.text.slice(b)
  return settle(text, f.style, [...before, { text: insert, style }, ...after])
}

/** The run style of the character before `at` (the one typing continues), or after it at the start. */
export const runStyleAt = (f: Formatted, at: number): RunStyle => {
  let pos = 0
  let found: RunStyle | undefined
  for (const r of runsOf(f)) {
    const end = pos + r.text.length
    if (at > pos && at <= end) return r.style
    if (found === undefined && at === pos && r.text !== "") found = r.style
    pos = end
  }
  return found ?? {}
}

/**
 * The formatting shown on the ribbon for the characters from `start` to `end`: a key that the characters do not
 * share shows the first one (bold, italic and the rest are «on» only when every character has them).
 */
export const rangeStyle = (f: Formatted, start: number, end: number): CharStyle => {
  const a = Math.min(start, end)
  const b = Math.max(start, end)
  if (a === b || f.text === "") return charStyle(f.style, runStyleAt(f, a))
  const styles: CharStyle[] = []
  let pos = 0
  for (const r of runsOf(f)) {
    const end2 = pos + r.text.length
    if (end2 > a && pos < b && r.text.trim() !== "") styles.push(charStyle(f.style, r.style))
    pos = end2
  }
  const first = styles[0] ?? charStyle(f.style, runStyleAt(f, a))
  return {
    ...first,
    bold: styles.every((s) => s.bold),
    italic: styles.every((s) => s.italic),
    underline: styles.every((s) => s.underline),
    strike: styles.every((s) => s.strike),
    script: styles.every((s) => s.script === first.script) ? first.script : "none"
  }
}

/** Keeps the runs that fit the text and the limits; used by the parser. */
export const checkedRuns = (text: string, runs: ReadonlyArray<TextRun>, max: number): ReadonlyArray<TextRun> | undefined => {
  if (runs.length === 0 || runs.length > max || runs.map((r) => r.text).join("") !== text) return undefined
  return runs
}

// ——— Layout: where each piece of text goes in the box. Measuring is given from outside, so the tests need no canvas.

/** Width of a text in a CSS font, in model units. */
export type Measure = (text: string, font: string) => number

/** The inner margin of a text box, as in the trainer before (Konva `padding`). */
export const TEXT_MARGIN = 8
/** A raised or lowered letter is this part of the size. */
export const SCRIPT_SCALE = 0.6

export interface Piece {
  readonly text: string
  /** Left end and baseline, in the box. */
  readonly x: number
  readonly y: number
  readonly width: number
  /** The size the letters are drawn at (smaller for x² and H₂O). */
  readonly size: number
  readonly style: CharStyle
}

export interface TextLayout {
  readonly pieces: ReadonlyArray<Piece>
  readonly height: number
}

export const cssFont = (s: CharStyle, size: number): string => `${s.italic ? "italic " : ""}${s.bold ? "bold " : ""}${size}px "${s.font}"`

export const drawnSize = (s: CharStyle): number => (s.script === "none" ? s.size : s.size * SCRIPT_SCALE)

interface Bit {
  readonly text: string
  readonly style: CharStyle
  readonly width: number
}

interface Line {
  readonly bits: Bit[]
  readonly indent: number
  /** The first line of a paragraph keeps its leading spaces; a wrapped line does not. */
  readonly first: boolean
}

/** Paragraphs of the text, each a list of styled parts. */
const paragraphs = (f: Formatted): Array<Array<{ text: string; style: CharStyle }>> => {
  const out: Array<Array<{ text: string; style: CharStyle }>> = [[]]
  for (const r of runsOf(f)) {
    const style = charStyle(f.style, r.style)
    r.text.split("\n").forEach((part, i) => {
      if (i > 0) out.push([])
      if (part !== "") out[out.length - 1]?.push({ text: part.replace(/\t/g, "    "), style })
    })
  }
  return out
}

/** Words and spaces of a paragraph; a word keeps its parts when its letters change style inside. */
const tokens = (para: ReadonlyArray<{ text: string; style: CharStyle }>, measure: Measure): Array<{ space: boolean; bits: Bit[] }> => {
  const out: Array<{ space: boolean; bits: Bit[] }> = []
  for (const part of para) {
    for (const m of part.text.match(/\s+|\S+/g) ?? []) {
      const space = /^\s/.test(m)
      const bit = { text: m, style: part.style, width: measure(m, cssFont(part.style, drawnSize(part.style))) }
      const last = out[out.length - 1]
      if (last && last.space === space) last.bits.push(bit)
      else out.push({ space, bits: [bit] })
    }
  }
  return out
}

const widthOf = (bits: ReadonlyArray<Bit>): number => bits.reduce((w, b) => w + b.width, 0)

/** Breaks a word that is wider than the box into parts that fit, letter by letter. */
const breakWord = (bits: ReadonlyArray<Bit>, max: number, measure: Measure): Bit[][] => {
  const lines: Bit[][] = [[]]
  let w = 0
  for (const b of bits) {
    const font = cssFont(b.style, drawnSize(b.style))
    let cur = ""
    for (const ch of b.text) {
      const cw = measure(ch, font)
      if (w + cw > max && (cur !== "" || w > 0)) {
        if (cur !== "") lines[lines.length - 1]?.push({ text: cur, style: b.style, width: measure(cur, font) })
        lines.push([])
        cur = ""
        w = 0
      }
      cur += ch
      w += cw
    }
    if (cur !== "") lines[lines.length - 1]?.push({ text: cur, style: b.style, width: measure(cur, font) })
  }
  return lines
}

const marker = (list: TextStyle["list"], n: number): string => (list === "bullet" ? "• " : `${n}. `)

/** Lines of one paragraph that fit `max`; the lines after the first start after the list marker. */
const wrap = (para: ReadonlyArray<{ text: string; style: CharStyle }>, box: TextStyle, n: number, max: number, measure: Measure): Line[] => {
  const first = para[0]
  const lead: Bit[] = []
  if (box.list !== "none" && first && para.some((p) => p.text.trim() !== "")) {
    const text = marker(box.list, n)
    const style = { ...first.style, script: "none" as const, underline: false, strike: false }
    lead.push({ text, style, width: measure(text, cssFont(style, style.size)) })
  }
  const indent = widthOf(lead)
  const lines: Line[] = [{ bits: [...lead], indent: 0, first: true }]
  const room = (l: Line) => max - l.indent
  for (const t of tokens(para, measure)) {
    const line = lines[lines.length - 1]
    if (!line) break
    const w = widthOf(t.bits)
    const hasWord = line.bits.length > (line.first ? lead.length : 0)
    if (t.space) {
      if (hasWord || line.first) line.bits.push(...t.bits)
      continue
    }
    if (widthOf(line.bits) + w <= room(line) || (!hasWord && w <= room(line))) {
      line.bits.push(...t.bits)
      continue
    }
    if (hasWord) {
      trimEnd(line)
      lines.push({ bits: [], indent, first: false })
    }
    const target = lines[lines.length - 1]
    if (!target) break
    if (w <= room(target)) target.bits.push(...t.bits)
    else {
      const parts = breakWord(t.bits, Math.max(1, room(target) - widthOf(target.bits)), measure)
      parts.forEach((p, i) => {
        if (i > 0) lines.push({ bits: [], indent, first: false })
        lines[lines.length - 1]?.bits.push(...p)
      })
    }
  }
  return lines
}

/** Spaces at the end of a wrapped line take no room. */
const trimEnd = (line: Line): void => {
  while (line.bits.length > 0 && /^\s+$/.test(line.bits[line.bits.length - 1]?.text ?? "")) line.bits.pop()
}

/** Baseline under the top of a line: about four fifths of the size, as most fonts. */
const ASCENT = 0.8

/**
 * Places the text of a box of `width`×`height`: lines wrap at word ends, align left, centre or right, and the block
 * sits at the top or in the middle (`middle`). Text that does not fit goes on below, as in PowerPoint.
 */
export const layoutText = (f: Formatted, width: number, height: number, middle: boolean, measure: Measure): TextLayout => {
  const max = Math.max(1, width - 2 * TEXT_MARGIN)
  const lines: Array<Line & { readonly size: number }> = []
  let n = 0
  for (const para of paragraphs(f)) {
    if (para.some((p) => p.text.trim() !== "")) n += 1
    const fallback = para[0]?.style.size ?? f.style.size
    for (const l of wrap(para, f.style, n, max, measure)) {
      const size = l.bits.reduce((m, b) => Math.max(m, b.style.size), 0) || fallback
      lines.push({ ...l, size })
    }
  }
  const spacing = f.style.lineSpacing
  const total = lines.reduce((h, l) => h + l.size * spacing, 0)
  let top = TEXT_MARGIN + (middle ? (height - 2 * TEXT_MARGIN - total) / 2 : 0)
  const pieces: Piece[] = []
  for (const l of lines) {
    trimEnd(l)
    const lineHeight = l.size * spacing
    const baseline = top + (lineHeight - l.size) / 2 + l.size * ASCENT
    const room = max - l.indent
    const used = widthOf(l.bits)
    const shift = f.style.align === "center" ? (room - used) / 2 : f.style.align === "right" ? room - used : 0
    let x = TEXT_MARGIN + l.indent + shift
    for (const b of l.bits) {
      const size = drawnSize(b.style)
      const y = b.style.script === "super" ? baseline - b.style.size * 0.35 : b.style.script === "sub" ? baseline + b.style.size * 0.12 : baseline
      pieces.push({ text: b.text, x, y, width: b.width, size, style: b.style })
      x += b.width
    }
    top += lineHeight
  }
  return { pieces, height: total }
}

/** The run style of the next letters typed after a format command with nothing selected. */
export const pendingStyle = (box: TextStyle, run: RunStyle, format: Format): RunStyle =>
  patched(run, typeof format === "function" ? format(charStyle(box, run)) : format)
