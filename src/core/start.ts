/** Builds the starting deck of a scenario from a short description. Ids are fixed (`s1`, `s1-t1`…) so tests can name them. */
import { libraryPicture } from "./library.ts"
import { type Color, DEFAULT_TEXT_STYLE, type Deck, type Layout, type ShapeKind, type Slide, type SlideElement, type TextElement } from "./model.ts"
import { placeholders } from "./ops.ts"

export interface PictureSpec {
  readonly asset: string
  readonly x: number
  readonly y: number
  /** Height; the width follows the drawing's proportions. Default 200. */
  readonly height?: number
  /** The name in the selection pane; the library name by default. */
  readonly name?: string
  /** Degrees about the top-left corner, as the editor turns objects. Default 0. */
  readonly rotation?: number
}

/** A caption the student did not add: a menu item, a quiz answer. */
export interface TextSpec {
  readonly text: string
  readonly x: number
  readonly y: number
  readonly width: number
  /** Default 50. */
  readonly height?: number
  /** Default «Напис N». */
  readonly name?: string
  /** Points, default 28. */
  readonly size?: number
  readonly color?: Color
  readonly fill?: Color
}

export interface ShapeSpec {
  readonly shape: ShapeKind
  readonly text: string
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
  readonly name?: string
  readonly fill?: Color
}

export interface SlideSpec {
  readonly layout: Layout
  readonly title?: string
  /** Text of the body (or subtitle) placeholder. */
  readonly body?: string
  readonly background?: Color
  readonly pictures?: ReadonlyArray<PictureSpec>
  readonly texts?: ReadonlyArray<TextSpec>
  readonly shapes?: ReadonlyArray<ShapeSpec>
}

const fill = (box: TextElement, text: string | undefined): TextElement => (text === undefined ? box : { ...box, text })

export const buildSlide = (spec: SlideSpec, index: number): Slide => {
  const sid = `s${index + 1}`
  const boxes = placeholders(spec.layout).map((p, i) => ({
    ...fill(p, p.role === "title" ? spec.title : p.role === "body" && i === placeholders(spec.layout).findIndex((q) => q.role === "body") ? spec.body : undefined),
    id: `${sid}-t${i + 1}`
  }))
  const pictures: ReadonlyArray<SlideElement> = (spec.pictures ?? []).map((p, i) => {
    const height = p.height ?? 200
    return {
      id: `${sid}-p${i + 1}`,
      name: p.name ?? libraryPicture(p.asset)?.name ?? "Малюнок",
      kind: "image",
      asset: p.asset,
      x: p.x,
      y: p.y,
      width: Math.round(height * (libraryPicture(p.asset)?.ratio ?? 1)),
      height,
      rotation: p.rotation ?? 0
    }
  })
  const texts: ReadonlyArray<SlideElement> = (spec.texts ?? []).map((t, i) => ({
    id: `${sid}-c${i + 1}`,
    name: t.name ?? `Напис ${i + 1}`,
    kind: "text",
    role: "caption",
    text: t.text,
    x: t.x,
    y: t.y,
    width: t.width,
    height: t.height ?? 50,
    rotation: 0,
    style: { ...DEFAULT_TEXT_STYLE, size: t.size ?? 28, align: "center", color: t.color ?? DEFAULT_TEXT_STYLE.color },
    ...(t.fill === undefined ? {} : { fill: t.fill })
  }))
  const shapes: ReadonlyArray<SlideElement> = (spec.shapes ?? []).map((f, i) => ({
    id: `${sid}-f${i + 1}`,
    name: f.name ?? `Фігура ${i + 1}`,
    kind: "shape",
    shape: f.shape,
    x: f.x,
    y: f.y,
    width: f.width,
    height: f.height,
    rotation: 0,
    fill: f.fill ?? "#9ed8f5",
    stroke: "#2563eb",
    text: f.text,
    style: { ...DEFAULT_TEXT_STYLE, size: 24, align: "center" }
  }))
  return {
    id: sid,
    layout: spec.layout,
    background: spec.background ?? "#ffffff",
    elements: [...boxes, ...pictures, ...shapes, ...texts],
    hidden: false,
    transition: { effect: "none", duration: 1 },
    notes: ""
  }
}

/** An empty list gives one title slide. */
export const buildDeck = (specs: ReadonlyArray<SlideSpec>): Deck => ({
  slides: (specs.length > 0 ? specs : [{ layout: "title" as const }]).map(buildSlide)
})
