/** Editing operations. Each one returns a new deck and never changes the one it got. */
import { libraryPicture } from "./library.ts"
import type { Formatted } from "./richText.ts"
import {
  type Deck,
  DEFAULT_TEXT_STYLE,
  type ImageElement,
  type Layout,
  LIMITS,
  SLIDE_HEIGHT,
  SLIDE_WIDTH,
  type ShapeElement,
  type ShapeKind,
  SHAPE_NAMES,
  type Slide,
  type SlideElement,
  type TextElement,
  type TextRole,
  type TextStyle,
  type Theme,
  type Transition
} from "./model.ts"

let counter = 0

/** A short id, unique within a page. */
export const newId = (prefix: string): string => {
  counter += 1
  return `${prefix}${Date.now().toString(36)}${counter.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`
}

const textBox = (role: TextRole, name: string, x: number, y: number, width: number, height: number, style: Partial<TextStyle>): TextElement => ({
  id: newId("t"),
  name,
  kind: "text",
  role,
  text: "",
  x,
  y,
  width,
  height,
  rotation: 0,
  style: { ...DEFAULT_TEXT_STYLE, ...style }
})

/** The placeholders a layout puts on a new slide, all empty. */
export const placeholders = (layout: Layout): ReadonlyArray<TextElement> => {
  const title = (y: number, h: number, size: number) => textBox("title", "Заголовок", 60, y, SLIDE_WIDTH - 120, h, { size, align: "center" })
  switch (layout) {
    case "title":
      return [
        title(150, 130, 48),
        textBox("body", "Підзаголовок", 160, 300, SLIDE_WIDTH - 320, 80, { size: 28, align: "center", color: "#4b5563" })
      ]
    case "titleContent":
      return [title(30, 90, 40), textBox("body", "Текст", 60, 140, SLIDE_WIDTH - 120, 360, { size: 28 })]
    case "twoContent":
      return [
        title(30, 90, 40),
        textBox("body", "Текст ліворуч", 60, 140, 400, 360, { size: 24 }),
        textBox("body", "Текст праворуч", 500, 140, 400, 360, { size: 24 })
      ]
    case "titleOnly":
      return [title(30, 90, 40)]
    case "blank":
      return []
  }
}

const NO_TRANSITION: Transition = { effect: "none", duration: 1 }

export const newSlide = (layout: Layout, background = "#ffffff"): Slide => ({
  id: newId("s"),
  layout,
  background,
  elements: placeholders(layout),
  hidden: false,
  transition: NO_TRANSITION,
  notes: ""
})

export const newDeck = (layout: Layout = "title"): Deck => ({ slides: [newSlide(layout)] })

const replaceSlide = (deck: Deck, slideId: string, f: (s: Slide) => Slide): Deck => ({
  slides: deck.slides.map((s) => (s.id === slideId ? f(s) : s))
})

/**
 * A new slide looks like the slide before it, as after a theme in PowerPoint: the same background picture, and the
 * colour and font of its title and of its other text.
 */
const followDesign = (slide: Slide, before: Slide): Slide => {
  const styleOf = (title: boolean) =>
    before.elements.find((e): e is TextElement => e.kind === "text" && (e.role === "title") === title)?.style
  const title = styleOf(true)
  // The subtitle of a title slide is grey on purpose; the text of the next slide takes the colour of the title then.
  const text = before.layout === "title" ? title : styleOf(false) ?? title
  return {
    ...slide,
    ...(before.backgroundImage === undefined ? {} : { backgroundImage: before.backgroundImage }),
    elements: slide.elements.map((e) => {
      if (e.kind !== "text") return e
      const from = e.role === "title" ? title : text
      return from ? { ...e, style: { ...e.style, color: from.color, font: from.font } } : e
    })
  }
}

/** Inserts a slide after `index` (-1 puts it first). A new slide takes the background of the one before it. */
export const addSlide = (deck: Deck, index: number, layout: Layout): { readonly deck: Deck; readonly slideId: string } => {
  if (deck.slides.length >= LIMITS.slides) return { deck, slideId: deck.slides[index]?.id ?? "" }
  const before = deck.slides[index]
  const slide = before ? followDesign(newSlide(layout, before.background), before) : newSlide(layout)
  const withTransition = before ? { ...slide, transition: before.transition } : slide
  const slides = [...deck.slides.slice(0, index + 1), withTransition, ...deck.slides.slice(index + 1)]
  return { deck: { slides }, slideId: slide.id }
}

export const duplicateSlide = (deck: Deck, slideId: string): { readonly deck: Deck; readonly slideId: string } => {
  const index = deck.slides.findIndex((s) => s.id === slideId)
  const source = deck.slides[index]
  if (!source || deck.slides.length >= LIMITS.slides) return { deck, slideId }
  const ids = new Map(source.elements.map((e) => [e.id, newId(e.kind[0] ?? "e")]))
  const copy: Slide = {
    ...source,
    id: newId("s"),
    elements: source.elements.map((e) => {
      const trigger = e.animation?.trigger
      const animation = e.animation && trigger !== undefined ? { animation: { ...e.animation, trigger: ids.get(trigger) ?? trigger } } : {}
      return { ...e, ...animation, id: ids.get(e.id) ?? e.id }
    })
  }
  return { deck: { slides: [...deck.slides.slice(0, index + 1), copy, ...deck.slides.slice(index + 1)] }, slideId: copy.id }
}

/** Removes a slide; the last slide stays (a deck has at least one). Links to it are dropped. */
export const deleteSlide = (deck: Deck, slideId: string): Deck => {
  if (deck.slides.length <= 1) return deck
  return {
    slides: deck.slides
      .filter((s) => s.id !== slideId)
      .map((s) => ({
        ...s,
        elements: s.elements.map((e) => {
          if (e.link && "slide" in e.link && e.link.slide === slideId) {
            const { link: _dropped, ...rest } = e
            return rest as SlideElement
          }
          return e
        })
      }))
  }
}

export const moveSlide = (deck: Deck, from: number, to: number): Deck => {
  const moving = deck.slides[from]
  if (!moving || to < 0 || to >= deck.slides.length || from === to) return deck
  const rest = deck.slides.filter((_, i) => i !== from)
  return { slides: [...rest.slice(0, to), moving, ...rest.slice(to)] }
}

export const updateSlide = (deck: Deck, slideId: string, patch: Partial<Omit<Slide, "id" | "elements">>): Deck =>
  replaceSlide(deck, slideId, (s) => ({ ...s, ...patch }))

/** Changes the layout and adds the placeholders the slide lacks; what the student made stays. */
export const changeLayout = (deck: Deck, slideId: string, layout: Layout): Deck =>
  replaceSlide(deck, slideId, (s) => {
    const hasTitle = s.elements.some((e) => e.kind === "text" && e.role === "title")
    const hasBody = s.elements.some((e) => e.kind === "text" && e.role === "body")
    const added = placeholders(layout).filter((p) => (p.role === "title" ? !hasTitle : !hasBody))
    return { ...s, layout, elements: [...s.elements, ...added].slice(0, LIMITS.elementsPerSlide) }
  })

export const setBackgroundAll = (deck: Deck, background: string): Deck => ({ slides: deck.slides.map((s) => ({ ...s, background })) })

export const setTransitionAll = (deck: Deck, transition: Transition): Deck => ({ slides: deck.slides.map((s) => ({ ...s, transition })) })

export const addElement = (deck: Deck, slideId: string, element: SlideElement): Deck =>
  replaceSlide(deck, slideId, (s) => (s.elements.length >= LIMITS.elementsPerSlide ? s : { ...s, elements: [...s.elements, element] }))

export const updateElement = (deck: Deck, slideId: string, elementId: string, patch: Partial<SlideElement>): Deck =>
  replaceSlide(deck, slideId, (s) => ({
    ...s,
    elements: s.elements.map((e) => (e.id === elementId ? ({ ...e, ...patch, id: e.id, kind: e.kind } as SlideElement) : e))
  }))

/** Puts new text, style and runs in a text box or a shape; the runs go away when `f` has none. */
export const setFormatted = (deck: Deck, slideId: string, elementId: string, f: Formatted): Deck =>
  replaceSlide(deck, slideId, (s) => ({
    ...s,
    elements: s.elements.map((e) => {
      if (e.id !== elementId || e.kind === "image") return e
      const { runs: _old, ...rest } = e
      return { ...rest, text: f.text, style: f.style, ...(f.runs ? { runs: f.runs } : {}) }
    })
  }))

/** Drops a field the patch type cannot unset (animation, link, fill). */
export const clearElementField = (deck: Deck, slideId: string, elementId: string, field: "animation" | "link" | "fill"): Deck =>
  replaceSlide(deck, slideId, (s) => ({
    ...s,
    elements: s.elements.map((e) => {
      if (e.id !== elementId) return e
      const copy: Record<string, unknown> = { ...e }
      delete copy[field]
      return copy as unknown as SlideElement
    })
  }))

/** Drops the trigger of an animation: the effect goes back to the order of the slide. */
const withoutTrigger = (e: SlideElement): SlideElement => {
  if (e.animation?.trigger === undefined) return e
  const { trigger: _dropped, ...animation } = e.animation
  return { ...e, animation }
}

/** Removes an object; effects it triggered go back to the order of the slide. */
export const deleteElement = (deck: Deck, slideId: string, elementId: string): Deck =>
  replaceSlide(deck, slideId, (s) => ({
    ...s,
    elements: s.elements.filter((e) => e.id !== elementId).map((e) => (e.animation?.trigger === elementId ? withoutTrigger(e) : e))
  }))

/** «Тригер › За клацанням на»: the effect of the object waits for a click on `trigger`; `null` puts it back in order. */
export const setTrigger = (deck: Deck, slideId: string, elementId: string, trigger: string | null): Deck =>
  replaceSlide(deck, slideId, (s) => {
    if (trigger !== null && !s.elements.some((e) => e.id === trigger)) return s
    return {
      ...s,
      elements: s.elements.map((e) => {
        if (e.id !== elementId || !e.animation) return e
        return trigger === null ? withoutTrigger(e) : { ...e, animation: { ...e.animation, trigger } }
      })
    }
  })

/** A new name of an object (the «Область виділення» pane); an empty name is refused. */
export const renameElement = (deck: Deck, slideId: string, elementId: string, name: string): Deck => {
  const clean = name.replace(/\s+/g, " ").trim().slice(0, LIMITS.nameLength)
  return clean === "" ? deck : updateElement(deck, slideId, elementId, { name: clean })
}

/** Moves an element to the top (`front`) or the bottom of the slide. */
export const reorderElement = (deck: Deck, slideId: string, elementId: string, where: "front" | "back"): Deck =>
  replaceSlide(deck, slideId, (s) => {
    const el = s.elements.find((e) => e.id === elementId)
    if (!el) return s
    const rest = s.elements.filter((e) => e.id !== elementId)
    return { ...s, elements: where === "front" ? [...rest, el] : [el, ...rest] }
  })

/** A new text box in the middle of the slide. */
export const newTextBox = (text = ""): TextElement => ({
  ...textBox("caption", "Напис", SLIDE_WIDTH / 2 - 200, SLIDE_HEIGHT / 2 - 40, 400, 80, { size: 28, align: "center" }),
  text
})

export const newShape = (shape: ShapeKind): ShapeElement => {
  const wide = shape === "arrow" || shape === "callout" || shape === "rect" || shape === "roundRect" || shape === "line"
  const width = wide ? 260 : 180
  const height = shape === "arrow" ? 110 : shape === "line" ? 24 : 180
  return {
    id: newId("f"),
    name: SHAPE_NAMES[shape],
    kind: "shape",
    shape,
    x: SLIDE_WIDTH / 2 - width / 2,
    y: SLIDE_HEIGHT / 2 - height / 2,
    width,
    height,
    rotation: 0,
    fill: shape === "callout" ? "#ffffff" : "#9ed8f5",
    stroke: "#2563eb",
    text: "",
    style: { ...DEFAULT_TEXT_STYLE, size: 24, align: "center" }
  }
}

/** A library picture, about a third of the slide high, in the middle. */
export const newPicture = (asset: string, ratio = libraryPicture(asset)?.ratio ?? 1): ImageElement => {
  // A wide photo stays inside the slide: at most 80 % of its width, at most 60 % of its height.
  const height = Math.round(Math.min(ratio >= 1 ? 300 : 360, (SLIDE_WIDTH * 0.8) / ratio, SLIDE_HEIGHT * 0.6))
  const width = Math.round(height * ratio)
  return {
    id: newId("p"),
    name: libraryPicture(asset)?.name ?? (asset.startsWith("upload:") ? "Моє фото" : "Малюнок"),
    kind: "image",
    asset,
    x: SLIDE_WIDTH / 2 - width / 2,
    y: SLIDE_HEIGHT / 2 - height / 2,
    width,
    height,
    rotation: 0
  }
}

export const findSlide = (deck: Deck, slideId: string): Slide | undefined => deck.slides.find((s) => s.id === slideId)

/** The text of a slide's title placeholder, trimmed; "" when it has none. */
export const slideTitle = (slide: Slide): string =>
  (slide.elements.find((e): e is TextElement => e.kind === "text" && e.role === "title")?.text ?? "").trim()

/** A copy of an object with a new id, moved down and right so the copy does not hide the original. */
export const cloneElement = (element: SlideElement, offset: number): SlideElement => ({
  // The copy may go to another slide, where the trigger object does not exist.
  ...withoutTrigger(element),
  id: newId(element.kind[0] ?? "e"),
  x: element.x + offset,
  y: element.y + offset
})

export type SlideAlign = "left" | "center" | "right" | "top" | "middle" | "bottom"

/** Puts an object at an edge or in the middle of the slide («Вирівняти» in PowerPoint, relative to the slide). */
export const alignToSlide = (deck: Deck, slideId: string, elementId: string, where: SlideAlign): Deck =>
  replaceSlide(deck, slideId, (s) => ({
    ...s,
    elements: s.elements.map((e) => {
      if (e.id !== elementId) return e
      switch (where) {
        case "left":
          return { ...e, x: 0 }
        case "center":
          return { ...e, x: Math.round((SLIDE_WIDTH - e.width) / 2) }
        case "right":
          return { ...e, x: SLIDE_WIDTH - e.width }
        case "top":
          return { ...e, y: 0 }
        case "middle":
          return { ...e, y: Math.round((SLIDE_HEIGHT - e.height) / 2) }
        case "bottom":
          return { ...e, y: SLIDE_HEIGHT - e.height }
      }
    })
  }))

/** A picture as the background of a slide; `null` takes it away and leaves the colour. */
export const setBackgroundImage = (deck: Deck, slideId: string, asset: string | null): Deck =>
  replaceSlide(deck, slideId, (s) => {
    const { backgroundImage: _old, ...rest } = s
    return asset === null ? rest : { ...rest, backgroundImage: asset }
  })

/** Gives every slide the background of `source`: the colour and the picture, or no picture. */
export const backgroundToAll = (deck: Deck, source: Slide): Deck => ({
  slides: deck.slides.map((s) => {
    const { backgroundImage: _old, ...rest } = s
    return source.backgroundImage === undefined ? { ...rest, background: source.background } : { ...rest, background: source.background, backgroundImage: source.backgroundImage }
  })
})

/** A theme for the whole deck: the background of every slide, and the colour and font of titles and other text. */
export const applyTheme = (deck: Deck, theme: Theme): Deck => ({
  slides: deck.slides.map((s) => {
    const { backgroundImage: _old, ...rest } = s
    return {
      ...rest,
      background: theme.background,
      elements: s.elements.map((e) =>
        e.kind === "text" ? { ...e, style: { ...e.style, font: theme.font, color: e.role === "title" ? theme.title : theme.text } } : e
      )
    }
  })
})
