/**
 * «Завантажити PowerPoint»: the deck as a .pptx file that PowerPoint, Google Slides and LibreOffice open. Text,
 * shapes, pictures, backgrounds, notes, links, hidden slides, transitions and animations go to the file (pptxgenjs writes
 * no motion, so `pptxMotion.ts` adds it to the slide XML). The slide is 960×540 points (the 13.33×7.5 in "widescreen"
 * size), so a model unit is one point and font sizes stay the same. Pictures go in as PNG, drawn on a canvas. pptxgenjs (MIT) loads only when the student saves.
 */
import type PptxGenJS from "pptxgenjs"
import type { Deck, ShapeKind, Slide, SlideElement, TextStyle } from "../core/model.ts"
import { type CharStyle, charStyle, type Formatted, runsOf } from "../core/richText.ts"
import { SLIDE_HEIGHT, SLIDE_WIDTH } from "../core/model.ts"
import { libraryPicture } from "../core/library.ts"
import { timingXml, transitionXml, withMotion, type MotionItem, type TriggerMotion } from "../core/pptxMotion.ts"
import { animationSteps, type StepItem, triggerIds, triggerSteps } from "../core/steps.ts"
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

/**
 * Letters of a run as pptxgenjs options, all of them: pptxgenjs fills a run's missing or `false` options from the
 * box, so a run that is not bold in a bold box must not get `bold` from the box (the box options carry no letters).
 */
const runOptions = (s: CharStyle) => ({
  fontFace: s.font,
  fontSize: s.size,
  color: hex(s.color),
  bold: s.bold,
  italic: s.italic,
  ...(s.underline ? { underline: { style: "sng" as const } } : {}),
  ...(s.strike ? { strike: "sngStrike" as const } : {}),
  ...(s.script === "super" ? { superscript: true } : s.script === "sub" ? { subscript: true } : {})
})

/** The text of a box as runs of pptxgenjs: each paragraph ends with a line break, each part keeps its formatting. */
const textRuns = (f: Formatted): PptxGenJS.TextProps[] => {
  const paragraphs: Array<Array<{ text: string; style: CharStyle }>> = [[]]
  for (const r of runsOf(f))
    r.text.split("\n").forEach((part, i) => {
      if (i > 0) paragraphs.push([])
      if (part !== "") paragraphs[paragraphs.length - 1]?.push({ text: part, style: charStyle(f.style, r.style) })
    })
  const bullet = f.style.list === "none" ? {} : { bullet: f.style.list === "number" ? { type: "number" as const } : true }
  return paragraphs.flatMap((para): PptxGenJS.TextProps[] => {
    const listed = para.some((p) => p.text.trim() !== "") ? bullet : {}
    if (para.length === 0) return [{ text: "", options: { breakLine: true } }]
    return para.map((p, i) => ({ text: p.text, options: { ...runOptions(p.style), ...listed, ...(i === para.length - 1 ? { breakLine: true } : {}) } }))
  })
}

/** Options of the box: the paragraph and the size of an empty line; the letters come with each run. */
const textOptions = (style: TextStyle) => ({
  fontFace: style.font,
  fontSize: style.size,
  color: hex(style.color),
  ...(style.lineSpacing === 1 ? {} : { lineSpacingMultiple: style.lineSpacing }),
  align: style.align
})

const formattedOf = (el: Extract<SlideElement, { kind: "text" | "shape" }>): Formatted => ({ text: el.text, style: el.style, ...(el.runs ? { runs: el.runs } : {}) })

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

/** What became of an object: in the file, left out on purpose (an empty text box), or lost (a picture that did not load). */
type Added = "added" | "empty" | "missing"

const addElement = async (out: PptxGenJS.Slide, el: SlideElement, resolve: ResolveAsset | undefined, slideNumbers: ReadonlyMap<string, number>): Promise<Added> => {
  const margin = inch(TEXT_MARGIN) * POINTS_PER_INCH
  switch (el.kind) {
    case "text": {
      if (el.text.trim() === "") return "empty"
      out.addText(textRuns(formattedOf(el)), {
        ...box(el),
        ...textOptions(el.style),
        ...link(el, slideNumbers),
        objectName: el.name,
        margin,
        valign: el.role === "title" ? "middle" : "top",
        ...(el.fill === undefined ? {} : { fill: { color: hex(el.fill) } })
      })
      return "added"
    }
    case "shape": {
      if (el.shape === "line") {
        out.addShape("line", { x: inch(el.x), y: inch(el.y + el.height / 2), w: inch(el.width), h: 0, line: { color: hex(el.stroke), width: 3 }, objectName: el.name, ...(el.rotation === 0 ? {} : { rotate: el.rotation }) })
        return "added"
      }
      out.addText(el.text === "" ? "" : textRuns(formattedOf(el)), {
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
      return "added"
    }
    case "image": {
      const data = await pictureData(el.asset, resolve, el.width, el.height, false)
      if (data === null) return "missing"
      out.addImage({ data, ...box(el), ...link(el, slideNumbers), altText: el.name, objectName: el.name })
      return "added"
    }
  }
}

interface SlideOut {
  readonly missing: number
  /** `<p:transition>` and `<p:timing>` for the slide XML. */
  readonly transition: string
  readonly timing: string
}

const addSlide = async (pptx: PptxGenJS, slide: Slide, resolve: ResolveAsset | undefined, slideNumbers: ReadonlyMap<string, number>): Promise<SlideOut> => {
  const out = pptx.addSlide()
  out.background = { color: hex(slide.background) }
  let missing = 0
  if (slide.backgroundImage !== undefined) {
    const data = await pictureData(slide.backgroundImage, resolve, SLIDE_WIDTH, SLIDE_HEIGHT, true)
    if (data === null) missing += 1
    else out.background = { data }
  }
  if (slide.hidden) out.hidden = true
  // pptxgenjs gives the n-th object of a slide the shape id n + 2.
  const spids = new Map<string, number>()
  for (const el of slide.elements) {
    const added = await addElement(out, el, resolve, slideNumbers)
    if (added === "added") spids.set(el.id, spids.size + 2)
    else if (added === "missing") missing += 1
  }
  if (slide.notes.trim() !== "") out.addNotes(slide.notes)
  const motion = (steps: ReadonlyArray<ReadonlyArray<StepItem>>): ReadonlyArray<ReadonlyArray<MotionItem>> =>
    steps.map((step) =>
      step.flatMap((item): MotionItem[] => {
        const spid = spids.get(item.el.id)
        return spid === undefined || !item.el.animation ? [] : [{ spid, animation: item.el.animation, delay: item.delay, hasText: item.el.kind !== "image" }]
      })
    )
  const triggers = triggerIds(slide).flatMap((id): TriggerMotion[] => {
    const spid = spids.get(id)
    return spid === undefined ? [] : [{ spid, steps: motion(triggerSteps(slide, id)) }]
  })
  return { missing, transition: transitionXml(slide.transition), timing: timingXml(motion(animationSteps(slide)), triggers) }
}

/** Adds the transitions and animations to the slide XML of the file that pptxgenjs wrote. */
const addMotion = async (file: ArrayBuffer, slides: ReadonlyArray<SlideOut>): Promise<Blob> => {
  const { default: JSZip } = await import("jszip")
  const zip = await JSZip.loadAsync(file)
  for (const [i, s] of slides.entries()) {
    if (s.transition + s.timing === "") continue
    const path = `ppt/slides/slide${i + 1}.xml`
    const xml = await zip.file(path)?.async("string")
    if (xml !== undefined) zip.file(path, withMotion(xml, s.transition, s.timing))
  }
  return zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation", compression: "DEFLATE" })
}

/** Builds the .pptx file. `missing` counts the pictures that could not be read (the file goes without them). */
export const buildPptx = async (deck: Deck, resolve: ResolveAsset | undefined): Promise<{ readonly file: Blob; readonly missing: number }> => {
  const { default: Pptx } = await import("pptxgenjs")
  const pptx = new Pptx()
  pptx.defineLayout({ name: "EDU_SLIDES", width: inch(SLIDE_WIDTH), height: inch(SLIDE_HEIGHT) })
  pptx.layout = "EDU_SLIDES"
  pptx.title = deckFileName(deck, "")
  const slideNumbers = new Map(deck.slides.map((s, i) => [s.id, i + 1]))
  const slides: SlideOut[] = []
  for (const slide of deck.slides) slides.push(await addSlide(pptx, slide, resolve, slideNumbers))
  const written = await pptx.write({ outputType: "arraybuffer" })
  if (!(written instanceof ArrayBuffer)) throw new Error("pptxgenjs gave no ArrayBuffer")
  const file = await addMotion(written, slides)
  return { file, missing: slides.reduce((n, s) => n + s.missing, 0) }
}
