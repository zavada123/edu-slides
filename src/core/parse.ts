/**
 * Reads a deck from untrusted JSON (a saved answer, a request body). Every field is checked and copied, unknown fields
 * are dropped, strings are cut to the limits. Returns `null` for anything that is not a deck or is too large.
 */
import { isAssetId } from "./library.ts"
import {
  type Align,
  type Animation,
  type Color,
  type Deck,
  DEFAULT_TEXT_STYLE,
  EFFECTS,
  type EffectGroup,
  FONTS,
  LAYOUTS,
  LIMITS,
  type Link,
  LINE_SPACINGS,
  LISTS,
  type RunStyle,
  SCRIPTS,
  SHAPES,
  type Slide,
  type SlideElement,
  type TextRole,
  type TextStyle,
  type Transition,
  TRANSITIONS
} from "./model.ts"
import { checkedRuns, type Formatted, settle } from "./richText.ts"

type Obj = Readonly<Record<string, unknown>>

class Invalid extends Error {}

const fail = (): never => {
  throw new Invalid()
}

const obj = (v: unknown): Obj => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Obj) : fail())

const num = (v: unknown, min: number, max: number): number =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fail()

const bool = (v: unknown): boolean => (typeof v === "boolean" ? v : fail())

/** Text without control characters except line breaks and tabs, cut to `max`. */
const text = (v: unknown, max: number): string =>
  typeof v === "string" ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").slice(0, max) : fail()

const oneOf = <T extends string>(v: unknown, list: ReadonlyArray<T>): T => (list.includes(v as T) ? (v as T) : fail())

const id = (v: unknown): string => (typeof v === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(v) ? v : fail())

const color = (v: unknown): Color => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : fail())

const COORD = 4 * 960

const style = (v: unknown): TextStyle => {
  const o = obj(v)
  return {
    font: oneOf(o.font ?? DEFAULT_TEXT_STYLE.font, FONTS),
    size: num(o.size ?? DEFAULT_TEXT_STYLE.size, 8, 96),
    color: color(o.color ?? DEFAULT_TEXT_STYLE.color),
    bold: bool(o.bold ?? false),
    italic: bool(o.italic ?? false),
    underline: bool(o.underline ?? false),
    strike: bool(o.strike ?? false),
    align: oneOf<Align>(o.align ?? "left", ["left", "center", "right"]),
    list: oneOf(o.list ?? "none", LISTS),
    lineSpacing: LINE_SPACINGS.find((l) => l === (o.lineSpacing ?? 1)) ?? fail()
  }
}

const runStyle = (v: unknown): RunStyle => {
  const o = obj(v)
  return {
    ...(o.font === undefined ? {} : { font: oneOf(o.font, FONTS) }),
    ...(o.size === undefined ? {} : { size: num(o.size, 8, 96) }),
    ...(o.color === undefined ? {} : { color: color(o.color) }),
    ...(o.bold === undefined ? {} : { bold: bool(o.bold) }),
    ...(o.italic === undefined ? {} : { italic: bool(o.italic) }),
    ...(o.underline === undefined ? {} : { underline: bool(o.underline) }),
    ...(o.strike === undefined ? {} : { strike: bool(o.strike) }),
    ...(o.script === undefined ? {} : { script: oneOf(o.script, SCRIPTS) })
  }
}

/** The text, the style and the runs of a box. Runs that do not add up to the text are dropped: the text stays. */
const formatted = (o: Obj): Formatted => {
  const t = text(o.text ?? "", LIMITS.textLength)
  const s = style(o.style ?? {})
  if (o.runs === undefined) return { text: t, style: s }
  if (!Array.isArray(o.runs) || o.runs.length > LIMITS.runsPerText) return fail()
  const runs = checkedRuns(t, o.runs.map((r) => ({ text: text(obj(r).text, LIMITS.textLength), style: runStyle(obj(r).style ?? {}) })), LIMITS.runsPerText)
  return runs ? settle(t, s, runs) : { text: t, style: s }
}

const animation = (v: unknown): Animation => {
  const o = obj(v)
  const group = oneOf<EffectGroup>(o.group, ["entrance", "emphasis", "exit"])
  return {
    group,
    effect: oneOf(o.effect, EFFECTS[group]),
    start: oneOf(o.start, ["click", "with", "after"] as const),
    duration: num(o.duration, 0.25, 10),
    ...(o.trigger === undefined ? {} : { trigger: id(o.trigger) })
  }
}

/** A trigger must name an object of the same slide (the object itself too); a trigger to nothing is dropped, so the effect runs in order. */
const checkTrigger = (e: SlideElement, ids: ReadonlySet<string>): SlideElement => {
  const trigger = e.animation?.trigger
  if (e.animation === undefined || trigger === undefined || ids.has(trigger)) return e
  const { trigger: _dropped, ...animation } = e.animation
  return { ...e, animation }
}

/** Only links to a slide of this deck or to a `https:` page: `javascript:`, `data:` and the rest are refused. */
const link = (v: unknown, slideIds: ReadonlySet<string>): Link | undefined => {
  const o = obj(v)
  if (o.slide !== undefined) {
    const target = id(o.slide)
    return slideIds.has(target) ? { slide: target } : undefined
  }
  return { url: safeUrl(o.url) ?? fail() }
}

/** A web address a student may link to: `https:` only, no user name or password inside. */
export const safeUrl = (v: unknown): string | null => {
  if (typeof v !== "string" || v.length > 500) return null
  let url: URL
  try {
    url = new URL(v.trim())
  } catch {
    return null
  }
  if (url.protocol !== "https:" || url.username !== "" || url.password !== "") return null
  return url.href
}

const element = (v: unknown, slideIds: ReadonlySet<string>): SlideElement => {
  const o = obj(v)
  const base = {
    id: id(o.id),
    name: text(o.name ?? "", LIMITS.nameLength),
    x: num(o.x, -COORD, COORD),
    y: num(o.y, -COORD, COORD),
    width: num(o.width, 1, COORD),
    height: num(o.height, 1, COORD),
    rotation: num(o.rotation ?? 0, -360, 360)
  }
  const extra = {
    ...(o.animation === undefined ? {} : { animation: animation(o.animation) }),
    ...(o.link === undefined ? {} : (() => {
      const l = link(o.link, slideIds)
      return l === undefined ? {} : { link: l }
    })())
  }
  switch (o.kind) {
    case "text":
      return {
        ...base,
        ...extra,
        kind: "text",
        role: oneOf<TextRole>(o.role ?? "caption", ["title", "body", "caption"]),
        ...(typeof o.text === "string" ? formatted(o) : fail()),
        ...(o.fill === undefined ? {} : { fill: color(o.fill) })
      }
    case "shape":
      return {
        ...base,
        ...extra,
        kind: "shape",
        shape: oneOf(o.shape, SHAPES),
        fill: color(o.fill),
        stroke: color(o.stroke),
        ...formatted(o)
      }
    case "image": {
      const asset = typeof o.asset === "string" && isAssetId(o.asset) ? o.asset : fail()
      return { ...base, ...extra, kind: "image", asset }
    }
    default:
      return fail()
  }
}

const transition = (v: unknown): Transition => {
  const o = obj(v)
  return { effect: oneOf(o.effect, TRANSITIONS), duration: num(o.duration, 0.25, 5) }
}

const slide = (v: unknown, slideIds: ReadonlySet<string>): Slide => {
  const o = obj(v)
  const elements = Array.isArray(o.elements) && o.elements.length <= LIMITS.elementsPerSlide ? o.elements : fail()
  const parsed = elements.map((e) => element(e, slideIds))
  const elementIds = new Set(parsed.map((e) => e.id))
  if (elementIds.size !== parsed.length) fail()
  return {
    id: id(o.id),
    layout: oneOf(o.layout, LAYOUTS),
    background: color(o.background),
    ...(o.backgroundImage === undefined ? {} : { backgroundImage: typeof o.backgroundImage === "string" && isAssetId(o.backgroundImage) ? o.backgroundImage : fail() }),
    elements: parsed.map((e) => checkTrigger(e, elementIds)),
    hidden: bool(o.hidden ?? false),
    transition: transition(o.transition ?? { effect: "none", duration: 1 }),
    notes: text(o.notes ?? "", LIMITS.notesLength)
  }
}

export const parseDeck = (input: unknown): Deck | null => {
  try {
    const o = obj(input)
    const slides = Array.isArray(o.slides) && o.slides.length >= 1 && o.slides.length <= LIMITS.slides ? o.slides : fail()
    const ids = new Set(slides.map((s) => id(obj(s).id)))
    if (ids.size !== slides.length) fail()
    return { slides: slides.map((s) => slide(s, ids)) }
  } catch (e) {
    if (e instanceof Invalid) return null
    throw e
  }
}
