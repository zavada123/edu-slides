/**
 * «Завантажити PowerPoint»: the deck as a .pptx file that PowerPoint, Google Slides and LibreOffice open. Text,
 * shapes, pictures, backgrounds, notes, links and hidden slides go to the file; transitions and animations stay in the
 * trainer. The slide is 960×540 points (the 13.33×7.5 in "widescreen" size), so a model unit is one point and font
 * sizes stay the same. Pictures go in as PNG, drawn on a canvas. pptxgenjs (MIT) loads only when the student saves.
 */
import type PptxGenJS from "pptxgenjs"
import type { Deck, ShapeKind, Slide, SlideElement, TextStyle } from "../core/model.ts"
import { SLIDE_HEIGHT, SLIDE_WIDTH } from "../core/model.ts"
import { libraryPicture } from "../core/library.ts"
import { deckFileName } from "./deckFile.ts"
import { pictureUrl, type ResolveAsset } from "./pictures.ts"
import { storedPictureBlob } from "./uploads.ts"

const POINTS_PER_INCH = 72
const inch = (points: number): number => points / POINTS_PER_INCH
/** Text boxes keep the inner margin of the trainer (8 units). */
const TEXT_MARGIN = 8
/** Pixels per slide unit for pictures in the file: sharp enough for a projector. */
const PICTURE_SCALE = 2

const SHAPE_NAMES: Readonly<Record<Exclude<ShapeKind, "line">, PptxGenJS.SHAPE_NAME>> = {
  rect: "rect",
  roundRect: "roundRect",
  ellipse: "ellipse",
  triangle: "triangle",
  star: "star5",
  arrow: "rightArrow",
  callout: "wedgeRectCallout",
  hexagon: "hexagon",
  heart: "heart"
}

const hex = (color: string): string => color.replace("#", "").toUpperCase()

const loadImage = (src: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })

/** The address of a picture for this page: a library drawing, a file of the site, or a photo kept in this browser. */
const pictureSource = async (asset: string, resolve: ResolveAsset | undefined): Promise<{ readonly src: string; readonly revoke: boolean } | null> => {
  const direct = pictureUrl(asset, resolve)
  if (direct !== undefined) return { src: direct, revoke: false }
  const blob = await storedPictureBlob(asset)
  return blob ? { src: URL.createObjectURL(blob), revoke: true } : null
}

/**
 * A picture as a PNG data URL of `width`×`height` slide units. `cover` fills the box and cuts off what sticks out
 * (backgrounds); otherwise the picture is stretched to the box, as on the slide.
 */
const pictureData = async (asset: string, resolve: ResolveAsset | undefined, width: number, height: number, cover: boolean): Promise<string | null> => {
  const source = await pictureSource(asset, resolve)
  if (!source) return null
  const img = await loadImage(source.src)
  if (source.revoke) URL.revokeObjectURL(source.src)
  if (!img) return null
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(width * PICTURE_SCALE))
  canvas.height = Math.max(1, Math.round(height * PICTURE_SCALE))
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  if (cover) {
    const ratio = libraryPicture(asset)?.ratio ?? (img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1)
    const w = Math.max(canvas.width, canvas.height * ratio)
    const h = w / ratio
    ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h)
  } else ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  try {
    return canvas.toDataURL("image/png")
  } catch {
    // A picture of another site without CORS taints the canvas: the file goes without it.
    return null
  }
}

const textRuns = (text: string, style: TextStyle): PptxGenJS.TextProps[] =>
  text.split("\n").map((line) => ({
    text: line,
    options: {
      breakLine: true,
      ...(style.list === "none" || line.trim() === "" ? {} : { bullet: style.list === "number" ? { type: "number" } : true })
    }
  }))

const textOptions = (style: TextStyle) => ({
  fontFace: style.font,
  fontSize: style.size,
  color: hex(style.color),
  bold: style.bold,
  italic: style.italic,
  ...(style.underline ? { underline: { style: "sng" as const } } : {}),
  align: style.align
})

const box = (el: SlideElement) => ({
  x: inch(el.x),
  y: inch(el.y),
  w: inch(el.width),
  h: inch(el.height),
  ...(el.rotation === 0 ? {} : { rotate: el.rotation })
})

const link = (el: SlideElement, slideNumbers: ReadonlyMap<string, number>): { hyperlink?: PptxGenJS.HyperlinkProps } => {
  if (!el.link) return {}
  if ("url" in el.link) return { hyperlink: { url: el.link.url } }
  const n = slideNumbers.get(el.link.slide)
  return n === undefined ? {} : { hyperlink: { slide: n } }
}

const addElement = async (out: PptxGenJS.Slide, el: SlideElement, resolve: ResolveAsset | undefined, slideNumbers: ReadonlyMap<string, number>): Promise<boolean> => {
  const margin = inch(TEXT_MARGIN) * POINTS_PER_INCH
  switch (el.kind) {
    case "text": {
      if (el.text.trim() === "") return true
      out.addText(textRuns(el.text, el.style), {
        ...box(el),
        ...textOptions(el.style),
        ...link(el, slideNumbers),
        objectName: el.name,
        margin,
        valign: el.role === "title" ? "middle" : "top",
        ...(el.fill === undefined ? {} : { fill: { color: hex(el.fill) } })
      })
      return true
    }
    case "shape": {
      if (el.shape === "line") {
        out.addShape("line", { x: inch(el.x), y: inch(el.y + el.height / 2), w: inch(el.width), h: 0, line: { color: hex(el.stroke), width: 3 }, objectName: el.name, ...(el.rotation === 0 ? {} : { rotate: el.rotation }) })
        return true
      }
      out.addText(el.text === "" ? "" : textRuns(el.text, el.style), {
        ...box(el),
        ...textOptions(el.style),
        ...link(el, slideNumbers),
        objectName: el.name,
        shape: SHAPE_NAMES[el.shape],
        fill: { color: hex(el.fill) },
        line: { color: hex(el.stroke), width: 2.25 },
        margin,
        valign: "middle"
      })
      return true
    }
    case "image": {
      const data = await pictureData(el.asset, resolve, el.width, el.height, false)
      if (data === null) return false
      out.addImage({ data, ...box(el), ...link(el, slideNumbers), altText: el.name, objectName: el.name })
      return true
    }
  }
}

const addSlide = async (pptx: PptxGenJS, slide: Slide, resolve: ResolveAsset | undefined, slideNumbers: ReadonlyMap<string, number>): Promise<number> => {
  const out = pptx.addSlide()
  out.background = { color: hex(slide.background) }
  let missing = 0
  if (slide.backgroundImage !== undefined) {
    const data = await pictureData(slide.backgroundImage, resolve, SLIDE_WIDTH, SLIDE_HEIGHT, true)
    if (data === null) missing += 1
    else out.background = { data }
  }
  if (slide.hidden) out.hidden = true
  for (const el of slide.elements) if (!(await addElement(out, el, resolve, slideNumbers))) missing += 1
  if (slide.notes.trim() !== "") out.addNotes(slide.notes)
  return missing
}

/** Builds the .pptx file. `missing` counts the pictures that could not be read (the file goes without them). */
export const buildPptx = async (deck: Deck, resolve: ResolveAsset | undefined): Promise<{ readonly file: Blob; readonly missing: number }> => {
  const { default: Pptx } = await import("pptxgenjs")
  const pptx = new Pptx()
  pptx.defineLayout({ name: "EDU_SLIDES", width: inch(SLIDE_WIDTH), height: inch(SLIDE_HEIGHT) })
  pptx.layout = "EDU_SLIDES"
  pptx.title = deckFileName(deck, "")
  const slideNumbers = new Map(deck.slides.map((s, i) => [s.id, i + 1]))
  let missing = 0
  for (const slide of deck.slides) missing += await addSlide(pptx, slide, resolve, slideNumbers)
  const file = await pptx.write({ outputType: "blob" })
  if (!(file instanceof Blob)) throw new Error("pptxgenjs gave no Blob")
  return { file, missing }
}
