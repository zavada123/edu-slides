/**
 * Draws the text of a box on the canvas: each piece of `layoutText` with its own font, colour and lines. Text goes to
 * the canvas as strings, so nothing a student types can become markup.
 */
import type Konva from "konva"
import { useEffect, useState } from "react"
import { cssFont, type Formatted, layoutText, type Measure, type TextLayout } from "../core/richText.ts"

let measureContext: CanvasRenderingContext2D | null = null
const widths = new Map<string, number>()
const MAX_CACHED = 5000

/** Width of a text in a font, by the browser; cached, because a slide is drawn many times while it is edited. */
export const measureText: Measure = (text, font) => {
  const key = `${font}\u0000${text}`
  const known = widths.get(key)
  if (known !== undefined) return known
  measureContext ??= document.createElement("canvas").getContext("2d")
  if (!measureContext) return text.length * 10
  measureContext.font = font
  const w = measureContext.measureText(text).width
  if (widths.size > MAX_CACHED) widths.clear()
  widths.set(key, w)
  return w
}

/** Fonts load after the first drawing: the widths measured with a fallback font must go. */
export const forgetWidths = (): void => widths.clear()

export const layoutBox = (f: Formatted, width: number, height: number, middle: boolean): TextLayout => layoutText(f, width, height, middle, measureText)

/** The scene function of a Konva shape that draws a laid-out text. */
export const drawText = (layout: TextLayout, colour?: string) => (ctx: Konva.Context) => {
  ctx.setAttr("textBaseline", "alphabetic")
  for (const p of layout.pieces) {
    const fill = colour ?? p.style.color
    ctx.setAttr("font", cssFont(p.style, p.size))
    ctx.setAttr("fillStyle", fill)
    ctx.fillText(p.text, p.x, p.y)
    const thick = Math.max(1, p.size / 16)
    if (p.style.underline) ctx.fillRect(p.x, p.y + p.size * 0.1, p.width, thick)
    if (p.style.strike) ctx.fillRect(p.x, p.y - p.size * 0.3, p.width, thick)
  }
}

/** Grows when the page has loaded a font, so the text is laid out again with its real widths. */
export const useFontsVersion = (): number => {
  const [version, setVersion] = useState(0)
  useEffect(() => {
    const fonts = typeof document === "undefined" ? undefined : document.fonts
    if (!fonts) return undefined
    let alive = true
    const on = () => {
      if (!alive) return
      forgetWidths()
      setVersion((v) => v + 1)
    }
    fonts.addEventListener("loadingdone", on)
    void fonts.ready.then(on)
    return () => {
      alive = false
      fonts.removeEventListener("loadingdone", on)
    }
  }, [])
  return version
}
