/**
 * The presentation model. It holds plain text, numbers and ids only: no HTML, no URLs of pictures, no scripts.
 * Everything the student makes is shown through Konva (canvas) or React text nodes, so text can never become markup.
 */

/** Slide size in model units, 16:9. */
export const SLIDE_WIDTH = 960
export const SLIDE_HEIGHT = 540

/** A colour as `#rrggbb`. */
export type Color = string

/** Fonts with Cyrillic that every device has or that the page loads. A student cannot type another name. */
export const FONTS = ["Arial", "Georgia", "Verdana", "Trebuchet MS", "Courier New", "Comic Sans MS"] as const
export type Font = (typeof FONTS)[number]

export type Align = "left" | "center" | "right"

/** A list in a text box: each line gets a bullet or a number, as the «Маркери» and «Нумерація» buttons do. */
export const LISTS = ["none", "bullet", "number"] as const
export type ListKind = (typeof LISTS)[number]

export interface TextStyle {
  readonly font: Font
  /** Points as on the ribbon: 8…96. */
  readonly size: number
  readonly color: Color
  readonly bold: boolean
  readonly italic: boolean
  readonly underline: boolean
  readonly strike: boolean
  readonly align: Align
  readonly list: ListKind
  /** Lines of a paragraph, as «Міжрядковий інтервал»: 1, 1.15, 1.5 or 2. */
  readonly lineSpacing: LineSpacing
}

export const LINE_SPACINGS = [1, 1.15, 1.5, 2] as const
export type LineSpacing = (typeof LINE_SPACINGS)[number]

/** Raised or lowered letters: x², H₂O. */
export const SCRIPTS = ["super", "sub"] as const
export type Script = (typeof SCRIPTS)[number]

/** The character formatting of a box: what a part of its text may change. */
export const RUN_KEYS = ["font", "size", "color", "bold", "italic", "underline", "strike", "script"] as const
export type RunKey = (typeof RUN_KEYS)[number]

/** Formatting of a part of the text, as in PowerPoint: what a part leaves out comes from the box style. */
export interface RunStyle {
  readonly font?: Font
  readonly size?: number
  readonly color?: Color
  readonly bold?: boolean
  readonly italic?: boolean
  readonly underline?: boolean
  readonly strike?: boolean
  readonly script?: Script
}

/** A part of the text with its own formatting. The texts of the runs of a box, joined, are the text of the box. */
export interface TextRun {
  readonly text: string
  readonly style: RunStyle
}

export const DEFAULT_TEXT_STYLE: TextStyle = {
  font: "Arial",
  size: 28,
  color: "#1f2937",
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  align: "left",
  list: "none",
  lineSpacing: 1
}

/** What a text box is for: a layout puts a title or body placeholder; a caption is a box the student adds. */
export type TextRole = "title" | "body" | "caption"

export const SHAPES = ["rect", "roundRect", "ellipse", "triangle", "star", "arrow", "callout", "hexagon", "heart", "line"] as const
export type ShapeKind = (typeof SHAPES)[number]

/** Animation effects, grouped as in the textbooks: entrance, emphasis and exit. */
export const EFFECTS = {
  entrance: ["appear", "fade", "flyIn", "zoomIn"],
  emphasis: ["pulse", "spin"],
  exit: ["disappear", "fadeOut", "flyOut"]
} as const
export type EffectGroup = keyof typeof EFFECTS
export type Effect = (typeof EFFECTS)[EffectGroup][number]
export type AnimationStart = "click" | "with" | "after"

export interface Animation {
  readonly group: EffectGroup
  readonly effect: Effect
  readonly start: AnimationStart
  /** Seconds, 0.25…10. */
  readonly duration: number
  /**
   * A trigger: the id of an object of the same slide. The effect waits for a click on that object in the show
   * («Тригер › За клацанням на»), not for a click anywhere. Absent: the effect is in the order of the slide.
   */
  readonly trigger?: string
}

export const TRANSITIONS = ["none", "fade", "push", "wipe", "zoom"] as const
export type TransitionEffect = (typeof TRANSITIONS)[number]

export interface Transition {
  readonly effect: TransitionEffect
  readonly duration: number
}

/** Where a click on an element leads during the show: another slide of this deck, or a web page by `https:`. */
export type Link = { readonly slide: string } | { readonly url: string }

interface ElementBase {
  readonly id: string
  /** The name in the selection pane; triggers in grade 7 refer to objects by it. */
  readonly name: string
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
  /** Degrees. */
  readonly rotation: number
  readonly animation?: Animation
  readonly link?: Link
}

export interface TextElement extends ElementBase {
  readonly kind: "text"
  readonly role: TextRole
  readonly text: string
  readonly style: TextStyle
  /** Words with their own formatting; absent when the whole text has the box style. */
  readonly runs?: ReadonlyArray<TextRun>
  /** Background of the box; none when absent. */
  readonly fill?: Color
}

export interface ShapeElement extends ElementBase {
  readonly kind: "shape"
  readonly shape: ShapeKind
  readonly fill: Color
  readonly stroke: Color
  readonly text: string
  readonly style: TextStyle
  readonly runs?: ReadonlyArray<TextRun>
}

export interface ImageElement extends ElementBase {
  readonly kind: "image"
  /** An id from the picture library (`library:cat`) or of a file the site stored (`upload:<id>`). Never a URL. */
  readonly asset: string
}

export type SlideElement = TextElement | ShapeElement | ImageElement

export const LAYOUTS = ["title", "titleContent", "twoContent", "titleOnly", "blank"] as const
export type Layout = (typeof LAYOUTS)[number]

export interface Slide {
  readonly id: string
  readonly layout: Layout
  readonly background: Color
  /** A picture over the whole slide, under the objects (library or upload id). The colour shows while it loads. */
  readonly backgroundImage?: string
  readonly elements: ReadonlyArray<SlideElement>
  readonly hidden: boolean
  readonly transition: Transition
  readonly notes: string
}

export interface Deck {
  readonly slides: ReadonlyArray<Slide>
}

/** Limits for one deck: the page and the server refuse anything larger. */
export const LIMITS = {
  slides: 40,
  elementsPerSlide: 60,
  textLength: 2000,
  runsPerText: 400,
  notesLength: 4000,
  nameLength: 60,
  idLength: 40
} as const

export const LAYOUT_NAMES: Readonly<Record<Layout, string>> = {
  title: "Титульний слайд",
  titleContent: "Заголовок і об'єкт",
  twoContent: "Два об'єкти",
  titleOnly: "Лише заголовок",
  blank: "Пустий слайд"
}

export const SHAPE_NAMES: Readonly<Record<ShapeKind, string>> = {
  rect: "Прямокутник",
  roundRect: "Заокруглений прямокутник",
  ellipse: "Овал",
  triangle: "Трикутник",
  star: "Зірка",
  arrow: "Стрілка",
  callout: "Виноска",
  hexagon: "Шестикутник",
  heart: "Серце",
  line: "Лінія"
}

export const EFFECT_NAMES: Readonly<Record<Effect, string>> = {
  appear: "Поява",
  fade: "Вицвітання",
  flyIn: "Виліт",
  zoomIn: "Масштабування",
  pulse: "Пульсація",
  spin: "Обертання",
  disappear: "Зникнення",
  fadeOut: "Вицвітання (вихід)",
  flyOut: "Виліт за край"
}

export const GROUP_NAMES: Readonly<Record<EffectGroup, string>> = {
  entrance: "Вхід",
  emphasis: "Виділення",
  exit: "Вихід"
}

export const TRANSITION_NAMES: Readonly<Record<TransitionEffect, string>> = {
  none: "Немає",
  fade: "Вицвітання",
  push: "Виштовхування",
  wipe: "Витирання",
  zoom: "Масштаб"
}

/** Colours on the palette, with names a teacher can use in a task («зроби тло блакитним»). */
export const PALETTE: ReadonlyArray<{ readonly color: Color; readonly name: string }> = [
  { color: "#ffffff", name: "білий" },
  { color: "#1f2937", name: "чорний" },
  { color: "#9ca3af", name: "сірий" },
  { color: "#dc2626", name: "червоний" },
  { color: "#f97316", name: "помаранчевий" },
  { color: "#facc15", name: "жовтий" },
  { color: "#16a34a", name: "зелений" },
  { color: "#9ed8f5", name: "блакитний" },
  { color: "#2563eb", name: "синій" },
  { color: "#7c3aed", name: "фіолетовий" },
  { color: "#ec4899", name: "рожевий" },
  { color: "#8b5a2b", name: "коричневий" },
  { color: "#fef3c7", name: "кремовий" },
  { color: "#dcfce7", name: "м'ятний" }
]

export const isElementOf = <K extends SlideElement["kind"]>(kind: K) =>
  (element: SlideElement): element is Extract<SlideElement, { kind: K }> => element.kind === kind

/** A ready design for the whole deck («Теми» on «Конструктор»): background and the colours and font of the text. */
export interface Theme {
  readonly id: string
  readonly name: string
  readonly background: Color
  readonly title: Color
  readonly text: Color
  readonly font: Font
}

export const THEMES: ReadonlyArray<Theme> = [
  { id: "office", name: "Звичайна", background: "#ffffff", title: "#1f2937", text: "#374151", font: "Arial" },
  { id: "sky", name: "Небо", background: "#dbeafe", title: "#1e3a8a", text: "#1e40af", font: "Verdana" },
  { id: "forest", name: "Ліс", background: "#dcfce7", title: "#14532d", text: "#166534", font: "Trebuchet MS" },
  { id: "sun", name: "Сонечко", background: "#fef3c7", title: "#9a3412", text: "#78350f", font: "Comic Sans MS" },
  { id: "night", name: "Ніч", background: "#1e1b4b", title: "#fde68a", text: "#e0e7ff", font: "Georgia" },
  { id: "berry", name: "Ягідка", background: "#fce7f3", title: "#9d174d", text: "#831843", font: "Verdana" },
  { id: "school", name: "Шкільна дошка", background: "#14532d", title: "#ffffff", text: "#dcfce7", font: "Comic Sans MS" },
  { id: "ukraine", name: "Синьо-жовта", background: "#2563eb", title: "#facc15", text: "#ffffff", font: "Arial" }
]

/** The text as a list shows it: «• » or «1. » before each line that is not empty. */
export const listText = (text: string, list: ListKind): string => {
  if (list === "none") return text
  let n = 0
  return text
    .split("\n")
    .map((line) => {
      if (line.trim() === "") return line
      n += 1
      return `${list === "bullet" ? "•" : `${n}.`} ${line}`
    })
    .join("\n")
}
