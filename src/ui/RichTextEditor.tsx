/**
 * Typing in a text box: a `contenteditable` element over the slide, so the student can select a word and make it bold,
 * as in PowerPoint. The page owns the text: typing, Enter, paste and the format commands change the model
 * (`richText.ts`), and the element is drawn again from it. Only what the browser must do itself (deleting a word,
 * the letters of a phone keyboard or an IME) goes the browser way; then the text is read back from the element.
 *
 * The element is filled with `textContent` only, never with HTML, and a paste takes the plain text only.
 */
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react"
import { LIMITS, type RunStyle, type SlideElement, type TextRun, type TextStyle } from "../core/model.ts"
import {
  type CharStyle,
  charStyle,
  type Format,
  formatAll,
  type Formatted,
  formatRange,
  pendingStyle,
  rangeStyle,
  replaceRange,
  runsOf,
  runStyleAt,
  SCRIPT_SCALE,
  settle,
  TEXT_MARGIN
} from "../core/richText.ts"
import { useSaveOnLeave } from "./saveOnLeave.ts"
import { layoutBox } from "./textDraw.ts"

export interface EditorHandle {
  /** Formats the selected letters, or the next letters typed when nothing is selected. */
  readonly format: (f: Format) => void
  /** Alignment, list and line spacing of the box. */
  readonly paragraph: (patch: Partial<Pick<TextStyle, "align" | "list" | "lineSpacing">>) => void
}

type TextBox = Extract<SlideElement, { kind: "text" | "shape" }>

interface Props {
  readonly el: TextBox
  readonly scale: number
  readonly onCommit: (f: Formatted) => void
  readonly onClose: () => void
  /** The formatting of the selection, for the ribbon. */
  readonly onFormatState: (s: CharStyle) => void
  /** Titles and shapes keep their text in the middle of the box, as on the slide. */
  readonly middle: boolean
}

interface Sel {
  readonly start: number
  readonly end: number
}

interface Snapshot {
  readonly f: Formatted
  readonly sel: Sel
}

/** Typing that follows within this time is one step of Ctrl+Z. */
const TYPING_STEP_MS = 800
const HISTORY_LIMIT = 100

const formattedOf = (el: TextBox): Formatted => ({ text: el.text, style: el.style, ...(el.runs ? { runs: el.runs } : {}) })

/** CSS of one run, at the zoom of the slide. */
const runCss = (span: HTMLElement, s: CharStyle, scale: number): void => {
  span.style.fontFamily = `"${s.font}"`
  span.style.fontSize = `${(s.script === "none" ? s.size : s.size * SCRIPT_SCALE) * scale}px`
  span.style.fontWeight = s.bold ? "700" : "400"
  span.style.fontStyle = s.italic ? "italic" : "normal"
  span.style.textDecoration = [s.underline ? "underline" : "", s.strike ? "line-through" : ""].join(" ").trim() || "none"
  span.style.color = s.color
  span.style.verticalAlign = s.script === "super" ? "super" : s.script === "sub" ? "sub" : "baseline"
}

/** Leaves of the element in order: text nodes and line breaks. */
const leaves = (root: Node): ReadonlyArray<Node> => {
  const out: Node[] = []
  const walk = (n: Node) => {
    for (const c of Array.from(n.childNodes)) {
      if (c.nodeType === Node.TEXT_NODE || c.nodeName === "BR") out.push(c)
      else walk(c)
    }
  }
  walk(root)
  return out
}

/** A line break counts as a letter, except the last one, which only holds an empty last line open. */
const leafLength = (n: Node, last: boolean): number => (n.nodeType === Node.TEXT_NODE ? (n.textContent ?? "").length : last ? 0 : 1)

const offsetOf = (root: HTMLElement, node: Node, offset: number): number => {
  const all = leaves(root)
  const point = document.createRange()
  point.setStart(node, offset)
  let total = 0
  for (const [i, leaf] of all.entries()) {
    if (leaf === node) return total + Math.min(offset, leafLength(leaf, i === all.length - 1))
    const r = document.createRange()
    r.selectNode(leaf)
    if (point.compareBoundaryPoints(Range.START_TO_END, r) < 0) break
    total += leafLength(leaf, i === all.length - 1)
  }
  return total
}

const readSelection = (root: HTMLElement): Sel | null => {
  const s = window.getSelection()
  if (!s || s.rangeCount === 0 || !s.anchorNode || !s.focusNode || !root.contains(s.anchorNode) || !root.contains(s.focusNode)) return null
  const a = offsetOf(root, s.anchorNode, s.anchorOffset)
  const b = offsetOf(root, s.focusNode, s.focusOffset)
  return { start: Math.min(a, b), end: Math.max(a, b) }
}

const pointAt = (root: HTMLElement, pos: number): { readonly node: Node; readonly offset: number } => {
  const all = leaves(root)
  let acc = 0
  for (const [i, leaf] of all.entries()) {
    const len = leafLength(leaf, i === all.length - 1)
    if (leaf.nodeType === Node.TEXT_NODE && pos <= acc + len) return { node: leaf, offset: pos - acc }
    if (leaf.nodeName === "BR" && pos <= acc && leaf.parentNode) return { node: leaf.parentNode, offset: Array.from(leaf.parentNode.childNodes).indexOf(leaf as ChildNode) }
    acc += len
  }
  return { node: root, offset: root.childNodes.length > 0 && root.lastChild?.nodeName === "BR" ? root.childNodes.length - 1 : root.childNodes.length }
}

const writeSelection = (root: HTMLElement, sel: Sel): void => {
  const s = window.getSelection()
  if (!s) return
  const a = pointAt(root, sel.start)
  const b = pointAt(root, sel.end)
  s.setBaseAndExtent(a.node, a.offset, b.node, b.offset)
}

/** Fills the element from the model. Each run is a span; its style index stays on clones the browser makes. */
const draw = (root: HTMLElement, f: Formatted, scale: number, styles: RunStyle[]): void => {
  styles.length = 0
  root.style.textAlign = f.style.align
  root.style.lineHeight = String(f.style.lineSpacing)
  root.replaceChildren()
  for (const r of runsOf(f)) {
    if (r.text === "") continue
    const span = document.createElement("span")
    span.dataset.run = String(styles.length)
    styles.push(r.style)
    runCss(span, charStyle(f.style, r.style), scale)
    span.textContent = r.text
    root.append(span)
  }
  if (f.text === "" || f.text.endsWith("\n")) root.append(document.createElement("br"))
}

/** Reads the text back after the browser changed it itself. */
const read = (root: HTMLElement, box: Formatted, styles: ReadonlyArray<RunStyle>): Formatted => {
  const runs: TextRun[] = []
  const all = leaves(root)
  const last = all[all.length - 1]
  const walk = (n: Node, style: RunStyle) => {
    for (const c of Array.from(n.childNodes)) {
      if (c.nodeType === Node.TEXT_NODE) runs.push({ text: (c.textContent ?? "").replace(/ /g, " "), style })
      else if (c.nodeName === "BR") {
        if (c !== last) runs.push({ text: "\n", style })
      } else if (c instanceof HTMLElement) {
        const index = Number(c.dataset.run)
        const own = Number.isInteger(index) ? styles[index] : undefined
        if ((c.nodeName === "DIV" || c.nodeName === "P") && runs.some((r) => r.text !== "")) runs.push({ text: "\n", style })
        walk(c, own ?? style)
      }
    }
  }
  walk(root, {})
  const text = runs.map((r) => r.text).join("").slice(0, LIMITS.textLength)
  return settle(text, box.style, runs.map((r) => r.text).join("") === text ? runs : [{ text, style: {} }])
}

/** The previous letter starts here: a pair of UTF-16 units (an emoji) is one letter. */
const prevLetter = (text: string, at: number): number => (at >= 2 && /[\uDC00-\uDFFF]/.test(text.charAt(at - 1)) && /[\uD800-\uDBFF]/.test(text.charAt(at - 2)) ? at - 2 : Math.max(0, at - 1))
const nextLetter = (text: string, at: number): number => (/[\uD800-\uDBFF]/.test(text.charAt(at)) && /[\uDC00-\uDFFF]/.test(text.charAt(at + 1)) ? at + 2 : Math.min(text.length, at + 1))

const lower = (k: string): string => k.toLowerCase()

export const RichTextEditor = forwardRef<EditorHandle, Props>(({ el, scale, onCommit, onClose, onFormatState, middle }, handle) => {
  const ref = useRef<HTMLDivElement>(null)
  const model = useRef<Formatted>(formattedOf(el))
  const styles = useRef<RunStyle[]>([])
  const sel = useRef<Sel>({ start: el.text.length, end: el.text.length })
  /** The style of the next letters, after a format command with nothing selected, at this caret position. */
  const pending = useRef<{ readonly at: number; readonly style: RunStyle } | null>(null)
  const past = useRef<Snapshot[]>([])
  const future = useRef<Snapshot[]>([])
  const lastTyping = useRef(0)
  const latest = useRef({ onCommit, onFormatState, scale })
  latest.current = { onCommit, onFormatState, scale }

  /** Draws the model and puts the lines where the slide has them: at the top or in the middle of the box. */
  const show = (root: HTMLElement, f: Formatted) => {
    const k = latest.current.scale
    draw(root, f, k, styles.current)
    const free = middle ? Math.max(0, (el.height - 2 * TEXT_MARGIN - layoutBox(f, el.width, el.height, false).height) / 2) : 0
    root.style.paddingTop = `${(TEXT_MARGIN + free) * k}px`
  }

  /** Takes the selection from the page: a key may come before the `selectionchange` of Ctrl+A or Shift+arrow. */
  const syncSelection = () => {
    const root = ref.current
    const s = root ? readSelection(root) : null
    if (s) sel.current = s
  }

  /** The formatting of the selection, or of the next letters typed. */
  const current = (): CharStyle => {
    syncSelection()
    const f = model.current
    const p = pending.current
    const s = sel.current
    return p && p.at === s.start && s.start === s.end ? charStyle(f.style, p.style) : rangeStyle(f, s.start, s.end)
  }
  const report = () => latest.current.onFormatState(current())

  const remember = (typing: boolean) => {
    const now = Date.now()
    if (!typing || now - lastTyping.current > TYPING_STEP_MS) {
      past.current = [...past.current.slice(-HISTORY_LIMIT + 1), { f: model.current, sel: sel.current }]
      future.current = []
    }
    lastTyping.current = typing ? now : 0
  }

  /** Puts a new model in place and draws it, with the caret or selection at `next`. */
  const apply = (f: Formatted, next: Sel) => {
    model.current = f
    sel.current = next
    const root = ref.current
    if (!root) return
    show(root, f)
    if (document.activeElement !== root) root.focus({ preventScroll: true })
    writeSelection(root, next)
    report()
  }

  const insert = (data: string) => {
    const f = model.current
    const { start, end } = sel.current
    const room = LIMITS.textLength - (f.text.length - (end - start))
    const text = data.replace(/\r\n?/g, "\n").slice(0, Math.max(0, room))
    if (text === "" && start === end) return
    const p = pending.current
    const style = p && p.at === start && start === end ? p.style : runStyleAt(f, start)
    remember(text.length === 1 && text !== "\n")
    pending.current = null
    apply(replaceRange(f, start, end, text, style), { start: start + text.length, end: start + text.length })
  }

  const remove = (forward: boolean) => {
    const f = model.current
    const { start, end } = sel.current
    const [a, b] = start !== end ? [start, end] : forward ? [start, nextLetter(f.text, start)] : [prevLetter(f.text, start), start]
    if (a === b) return
    remember(true)
    apply(replaceRange(f, a, b, "", {}), { start: a, end: a })
  }

  const format = (fmt: Format) => {
    syncSelection()
    const f = model.current
    const { start, end } = sel.current
    if (f.text === "") {
      remember(false)
      apply(formatAll(f, fmt), sel.current)
    } else if (start === end) {
      const base = pending.current?.at === start ? pending.current.style : runStyleAt(f, start)
      pending.current = { at: start, style: pendingStyle(f.style, base, fmt) }
      ref.current?.focus({ preventScroll: true })
      if (ref.current) writeSelection(ref.current, sel.current)
      report()
    } else {
      remember(false)
      apply(formatRange(f, start, end, fmt), sel.current)
    }
  }

  const step = (from: Snapshot[], to: Snapshot[]): [Snapshot[], Snapshot[]] | null => {
    const snap = from[from.length - 1]
    if (!snap) return null
    const back = [...to, { f: model.current, sel: sel.current }]
    pending.current = null
    apply(snap.f, snap.sel)
    return [from.slice(0, -1), back]
  }
  const undo = () => {
    const r = step(past.current, future.current)
    if (r) [past.current, future.current] = r
  }
  const redo = () => {
    const r = step(future.current, past.current)
    if (r) [future.current, past.current] = r
  }

  const paragraph = (patch: Partial<Pick<TextStyle, "align" | "list" | "lineSpacing">>) => {
    remember(false)
    apply({ ...model.current, style: { ...model.current.style, ...patch } }, sel.current)
  }

  useImperativeHandle(handle, () => ({ format, paragraph }))

  // Draws the text once and puts the caret at its end; gives the text to the page when the editor goes away.
  useEffect(() => {
    const root = ref.current
    if (!root) return undefined
    show(root, model.current)
    root.focus({ preventScroll: true })
    writeSelection(root, sel.current)
    report()
    return () => latest.current.onCommit(model.current)
  }, [])

  // The zoom changed: the letters are drawn again at the new size.
  useEffect(() => {
    const root = ref.current
    if (!root || !root.firstChild) return
    show(root, model.current)
    if (document.activeElement === root) writeSelection(root, sel.current)
  }, [scale])

  useSaveOnLeave(() => latest.current.onCommit(model.current))

  // Everything the page does itself goes through `beforeinput`; the rest is read back on `input`.
  useEffect(() => {
    const root = ref.current
    if (!root) return undefined
    const onBeforeInput = (e: InputEvent) => {
      if (e.isComposing) return
      const s = readSelection(root)
      if (s) sel.current = s
      const t = e.inputType
      const own = (f: () => void) => {
        e.preventDefault()
        f()
      }
      if (t === "insertText" || t === "insertReplacementText") {
        const data = e.data ?? e.dataTransfer?.getData("text/plain") ?? ""
        own(() => insert(data))
      } else if (t === "insertParagraph" || t === "insertLineBreak") own(() => insert("\n"))
      else if (t === "insertFromPaste" || t === "insertFromDrop" || t === "insertFromYank") own(() => insert(e.dataTransfer?.getData("text/plain") ?? e.data ?? ""))
      else if (t === "deleteContentBackward") own(() => remove(false))
      else if (t === "deleteContentForward") own(() => remove(true))
      else if (t === "historyUndo") own(undo)
      else if (t === "historyRedo") own(redo)
      else if (t.startsWith("format")) e.preventDefault()
      else remember(false)
    }
    const onInput = (e: Event) => {
      if (e instanceof InputEvent && e.isComposing) return
      syncFromDom()
    }
    const syncFromDom = () => {
      const s = readSelection(root) ?? sel.current
      model.current = read(root, model.current, styles.current)
      const len = model.current.text.length
      apply(model.current, { start: Math.min(s.start, len), end: Math.min(s.end, len) })
    }
    const onCompositionStart = () => remember(false)
    const onSelection = () => {
      const s = readSelection(root)
      if (!s) return
      sel.current = s
      if (pending.current && pending.current.at !== s.start) pending.current = null
      report()
    }
    root.addEventListener("beforeinput", onBeforeInput)
    root.addEventListener("input", onInput)
    root.addEventListener("compositionstart", onCompositionStart)
    root.addEventListener("compositionend", syncFromDom)
    document.addEventListener("selectionchange", onSelection)
    return () => {
      root.removeEventListener("beforeinput", onBeforeInput)
      root.removeEventListener("input", onInput)
      root.removeEventListener("compositionstart", onCompositionStart)
      root.removeEventListener("compositionend", syncFromDom)
      document.removeEventListener("selectionchange", onSelection)
    }
  }, [])

  const onKeyDown = (e: React.KeyboardEvent) => {
    const ctrl = e.ctrlKey || e.metaKey
    const key = lower(e.key)
    const run = (f: () => void) => {
      e.preventDefault()
      e.stopPropagation()
      f()
    }
    const toggle = (k: "bold" | "italic" | "underline") => () => format({ [k]: !current()[k] })
    if (e.key === "Escape") run(onClose)
    else if (ctrl && (key === "b" || key === "и")) run(toggle("bold"))
    else if (ctrl && (key === "i" || key === "ш")) run(toggle("italic"))
    else if (ctrl && (key === "u" || key === "г")) run(toggle("underline"))
    else if (ctrl && (key === "z" || key === "я")) run(e.shiftKey ? redo : undo)
    else if (ctrl && (key === "y" || key === "н")) run(redo)
    else if (ctrl && (e.key === "=" || e.key === "+")) {
      const script = e.shiftKey ? "super" : "sub"
      run(() => format({ script: current().script === script ? null : script }))
    }
  }

  return (
    <div
      ref={ref}
      className="esl-text-editor"
      role="textbox"
      aria-multiline="true"
      aria-label="Текст напису"
      contentEditable
      suppressContentEditableWarning
      spellCheck
      onKeyDown={onKeyDown}
      onBlur={(e) => {
        // The ribbon keeps the editor open: its buttons format the selected letters.
        if (e.relatedTarget instanceof Element && e.relatedTarget.closest("[data-keep-editor]")) return
        onClose()
      }}
      style={{
        left: el.x * scale,
        top: el.y * scale,
        width: el.width * scale,
        minHeight: el.height * scale,
        transform: `rotate(${el.rotation}deg)`,
        fontFamily: `"${el.style.font}"`,
        fontSize: el.style.size * scale,
        color: el.style.color,
        padding: TEXT_MARGIN * scale
      }}
    />
  )
})
RichTextEditor.displayName = "RichTextEditor"
