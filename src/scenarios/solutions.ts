/** Reference solutions: what a student does, through the same operations as the editor. Used by the tests. */
import type { Deck, SlideElement, TextElement } from "../core/model.ts"
import {
  addElement,
  addSlide,
  moveSlide,
  newPicture,
  newShape,
  newTextBox,
  renameElement,
  setBackgroundAll,
  setTransitionAll,
  setTrigger,
  updateElement
} from "../core/ops.ts"

const titleOf = (deck: Deck, index: number): TextElement => {
  const t = deck.slides[index]?.elements.find((e): e is TextElement => e.kind === "text" && e.role === "title")
  if (!t) throw new Error(`slide ${index + 1} has no title`)
  return t
}

const bodyOf = (deck: Deck, index: number): TextElement => {
  const t = deck.slides[index]?.elements.find((e): e is TextElement => e.kind === "text" && e.role === "body")
  if (!t) throw new Error(`slide ${index + 1} has no body`)
  return t
}

const slideId = (deck: Deck, index: number): string => deck.slides[index]?.id ?? ""

/** The object of a slide whose text or name holds `word`. */
const objectOf = (deck: Deck, index: number, word: string): SlideElement => {
  const el = deck.slides[index]?.elements.find((e) => e.name === word || (e.kind !== "image" && e.text.includes(word)))
  if (!el) throw new Error(`slide ${index + 1} has no «${word}»`)
  return el
}

const pictureOf = (deck: Deck, index: number, asset: string): SlideElement => {
  const el = deck.slides[index]?.elements.find((e) => e.kind === "image" && e.asset === asset)
  if (!el) throw new Error(`slide ${index + 1} has no ${asset}`)
  return el
}

/** A button: a shape with a text and a link to a slide. */
const addButton = (deck: Deck, index: number, text: string, target: string): Deck =>
  addElement(deck, slideId(deck, index), { ...newShape("roundRect"), text, x: 700, y: 440, height: 70, link: { slide: target } })

/** Gives an object an entrance effect and makes `by` its trigger. */
const triggered = (deck: Deck, index: number, el: SlideElement, by: SlideElement): Deck => {
  const s = slideId(deck, index)
  const animated = updateElement(deck, s, el.id, { animation: { group: "entrance", effect: "fade", start: "click", duration: 1 } })
  return setTrigger(animated, s, el.id, by.id)
}

export const solutions: Readonly<Record<string, (start: Deck) => Deck>> = {
  "g3-autumn-slide": (start) => {
    const { deck } = addSlide(start, 0, "titleContent")
    const s = slideId(deck, 1)
    const withTitle = updateElement(deck, s, titleOf(deck, 1).id, { text: "осінь " })
    return updateElement(withTitle, s, bodyOf(withTitle, 1).id, { text: "Падає листя." })
  },
  "g3-seasons-order": (start) => {
    // Літо, Зима, Осінь, Весна → Зима, Весна, Літо, Осінь
    const a = moveSlide(start, 2, 1) // Зима, Літо, Осінь, Весна
    const b = moveSlide(a, 4, 2) // Зима, Весна, Літо, Осінь
    return b
  },
  "g3-big-snowman": (start) => {
    const s = slideId(start, 0)
    const pic = start.slides[0]?.elements.find((e) => e.kind === "image")
    if (!pic) throw new Error("no snowman")
    return updateElement(start, s, pic.id, { x: 300, y: 120, width: pic.width * 3, height: pic.height * 3 })
  },
  "g3-photo-album": (start) => {
    let deck = start
    for (const [i, asset] of ["library:museum", "library:castle", "library:park"].entries()) {
      deck = addSlide(deck, i, "blank").deck
      const s = slideId(deck, i + 1)
      deck = addElement(deck, s, { ...newPicture(asset), y: 60 })
      deck = addElement(deck, s, { ...newTextBox("Ми тут були"), y: 420 })
    }
    return deck
  },
  "g4-sky-background": (start) => setBackgroundAll(start, "#a5dcf7"),
  "g4-fair-title": (start) => {
    const t = titleOf(start, 0)
    return updateElement(start, slideId(start, 0), t.id, { style: { ...t.style, bold: true, color: "#dc2626", size: 60 } })
  },
  "g4-hamster-says": (start) => addElement(start, slideId(start, 0), { ...newShape("callout"), text: "Я люблю моркву! ", x: 480, y: 160 }),
  "g4-hamster-fit": (start) => {
    const pic = pictureOf(start, 0, "library:hamster")
    return updateElement(start, slideId(start, 0), pic.id, { x: 60, y: 170, width: 260, height: 260 })
  },
  "g4-arrow-bowl": (start) => {
    // Tail next to the hamster (right, top), point at the bowl (left, bottom): the arrow turns by about 166°.
    const tail = { x: 690, y: 300 }
    const point = { x: 340, y: 390 }
    const height = 80
    const angle = Math.atan2(point.y - tail.y, point.x - tail.x)
    const arrow = {
      ...newShape("arrow"),
      width: Math.hypot(point.x - tail.x, point.y - tail.y),
      height,
      rotation: (angle * 180) / Math.PI,
      x: tail.x + (height / 2) * Math.sin(angle),
      y: tail.y - (height / 2) * Math.cos(angle),
      fill: "#e11d48"
    }
    return addElement(start, slideId(start, 0), arrow)
  },
  "g4-rocket-up": (start) => {
    const s = slideId(start, 0)
    const upright = updateElement(start, s, pictureOf(start, 0, "library:rocket").id, { rotation: 358, x: 260, y: 150 })
    return addElement(upright, s, { ...newPicture("library:planet"), x: 500, y: 180, width: 280, height: 200 })
  },
  "g4-fish-animation": (start) => {
    const fish = start.slides[1]?.elements.find((e) => e.kind === "image")
    if (!fish) throw new Error("no fish")
    const animated = updateElement(start, slideId(start, 1), fish.id, { animation: { group: "entrance", effect: "flyIn", start: "click", duration: 1 } })
    return setTransitionAll(animated, { effect: "fade", duration: 1 })
  },
  "g7-lviv-menu": (start) => {
    let deck = start
    for (const [i, word] of ["Ринкова площа", "Оперний театр", "Високий замок"].entries()) {
      deck = updateElement(deck, slideId(deck, 1), objectOf(deck, 1, word).id, { link: { slide: slideId(deck, i + 2) } })
    }
    for (const i of [2, 3, 4]) deck = addButton(deck, i, "До меню", slideId(deck, 1))
    return deck
  },
  "g7-kyiv-web": (start) => {
    const s = slideId(start, 1)
    const kyiv = updateElement(start, s, objectOf(start, 1, "Київ у Вікіпедії").id, { link: { url: "https://uk.wikipedia.org/wiki/%D0%9A%D0%B8%D1%97%D0%B2" } })
    const anthem = updateElement(kyiv, s, objectOf(kyiv, 1, "Значок гімну").id, { link: { url: new URL("https://uk.wikipedia.org/wiki/Гімн_України").href } })
    return addButton(anthem, 1, "На початок", slideId(anthem, 0))
  },
  "g7-star-quiz": (start) => {
    const s = slideId(start, 0)
    let deck = start
    for (const [asset, name] of [["library:rocket", "Ракета"], ["library:sun", "Сонце"], ["library:planet", "Планета"]] as const) {
      deck = renameElement(deck, s, pictureOf(deck, 0, asset).id, ` ${name} `)
    }
    deck = triggered(deck, 0, objectOf(deck, 0, "Напис 1"), pictureOf(deck, 0, "library:rocket"))
    deck = triggered(deck, 0, objectOf(deck, 0, "Напис 2"), pictureOf(deck, 0, "library:sun"))
    return triggered(deck, 0, objectOf(deck, 0, "Напис 3"), pictureOf(deck, 0, "library:planet"))
  },
  "g7-riddles": (start) => {
    const deck = triggered(start, 0, objectOf(start, 0, "Клавіатура"), objectOf(start, 0, "Загадка 1"))
    return triggered(deck, 0, objectOf(deck, 0, "Мишка"), objectOf(deck, 0, "Загадка 2"))
  }
}
