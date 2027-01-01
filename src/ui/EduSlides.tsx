import { NotebookPen } from "lucide-react"
import type Konva from "konva"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { checkGoals, type GoalResult, allMet } from "../core/goals.ts"
import type { Deck, SlideElement } from "../core/model.ts"
import { type CharStyle, type Format, formatAll, rangeStyle, type RunPatch } from "../core/richText.ts"
import { EFFECT_NAMES, LIMITS } from "../core/model.ts"
import * as ops from "../core/ops.ts"
import { buildDeck } from "../core/start.ts"
import type { Scenario } from "../scenarios/types.ts"
import { deckFileName, download, openDeckFile, saveDeckFile } from "./deckFile.ts"
import { buildPptx } from "./exportPptx.ts"
import { useFullScreen } from "./fullscreen.ts"
import type { ResolveAsset } from "./pictures.ts"
import { Ribbon, type RibbonActions, type Tab, type UploadTarget } from "./Ribbon.tsx"
import type { EditorHandle } from "./RichTextEditor.tsx"
import { SlideCanvas } from "./SlideCanvas.tsx"
import { SlideShow } from "./SlideShow.tsx"
import { TaskPanel } from "./TaskPanel.tsx"
import { useSaveOnLeave } from "./saveOnLeave.ts"
import { Thumbs } from "./Thumbs.tsx"
import { PICTURE_TYPES, storePicture } from "./uploads.ts"

export interface EduSlidesProps {
  readonly scenario: Scenario
  /** A deck saved earlier: the trainer starts from it instead of the scenario start. Parse it with `parseDeck` first. */
  readonly initialDeck?: Deck
  /** The whole deck after every change, to save the answer. */
  readonly onChange?: (deck: Deck) => void
  readonly onCheck?: (solved: boolean) => void
  /** `false` hides «Перевірити» when the site grades the answer. Default `true`. */
  readonly selfCheck?: boolean
  /** Shows «Наступна вправа» after a solved check. */
  readonly onNext?: () => void
  /** Address of a picture the student uploaded (`upload:<id>`), served by the site. */
  readonly resolveAsset?: ResolveAsset
  /**
   * Free mode: no task card and no check, and the «Файл» tab (a new deck, open and save a file, save a slide as a
   * picture). Use it with `freeScenario`. Default `false`.
   */
  readonly free?: boolean
}

interface History {
  readonly past: ReadonlyArray<Deck>
  readonly present: Deck
  readonly future: ReadonlyArray<Deck>
}

const HISTORY_LIMIT = 100
/** How far a pasted copy moves from the original, and how far an arrow key moves an object (Shift: 1). */
const PASTE_OFFSET = 20
const NUDGE = 10
const FONT_SIZES = [8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 44, 48, 54, 60, 66, 72, 80, 88, 96]
/** Pixels of the saved picture of a slide: Full HD. */
const PNG_WIDTH = 1920
const NOTICE_MS = 5000

/** «Очистити форматування»: the letters take the box style again. */
const CLEAR_FORMAT: RunPatch = { font: null, size: null, color: null, bold: null, italic: null, underline: null, strike: null, script: null }

const isTyping = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)

const nextSize = (size: number, step: 1 | -1): number =>
  step > 0 ? FONT_SIZES.find((s) => s > size) ?? 96 : [...FONT_SIZES].reverse().find((s) => s < size) ?? 8

/** The presentation trainer: ribbon, slide list, the slide, the task card and the show. */
export const EduSlides = ({ scenario, initialDeck, onChange, onCheck, selfCheck = true, onNext, resolveAsset, free = false }: EduSlidesProps) => {
  const start = useMemo(() => initialDeck ?? buildDeck(scenario.start), [scenario, initialDeck])
  const [history, setHistory] = useState<History>({ past: [], present: start, future: [] })
  const deck = history.present
  const [currentId, setCurrentId] = useState(start.slides[0]?.id ?? "")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>("home")
  const [showAt, setShowAt] = useState<number | null>(null)
  const [results, setResults] = useState<ReadonlyArray<GoalResult> | null>(null)
  const [taskOpen, setTaskOpen] = useState(true)
  const [notesOpen, setNotesOpen] = useState(false)
  const [notice, setNotice] = useState("")
  const [clipboard, setClipboard] = useState<SlideElement | null>(null)
  const editorRef = useRef<EditorHandle | null>(null)
  const [editFormat, setEditFormat] = useState<CharStyle | null>(null)
  const { full, toggle: toggleFull } = useFullScreen()
  const root = useRef<HTMLDivElement>(null)
  const pictureInput = useRef<HTMLInputElement>(null)
  const deckInput = useRef<HTMLInputElement>(null)
  const uploadTarget = useRef<UploadTarget>("element")
  const stage = useRef<Konva.Stage>(null)
  const transformer = useRef<Konva.Transformer>(null)

  const slide = deck.slides.find((s) => s.id === currentId) ?? deck.slides[0]
  const slideIndex = slide ? deck.slides.indexOf(slide) : 0
  const selected = slide?.elements.find((e) => e.id === selectedId)

  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  useEffect(() => {
    if (notice === "") return undefined
    const t = window.setTimeout(() => setNotice(""), NOTICE_MS)
    return () => window.clearTimeout(t)
  }, [notice])

  const commit = useCallback((f: (d: Deck) => Deck) => {
    setHistory((h) => {
      const next = f(h.present)
      if (next === h.present) return h
      onChangeRef.current?.(next)
      return { past: [...h.past, h.present].slice(-HISTORY_LIMIT), present: next, future: [] }
    })
    setResults(null)
  }, [])

  const undo = useCallback(() => {
    setHistory((h) => {
      const prev = h.past[h.past.length - 1]
      if (!prev) return h
      onChangeRef.current?.(prev)
      return { past: h.past.slice(0, -1), present: prev, future: [h.present, ...h.future] }
    })
    setEditingId(null)
  }, [])

  const redo = useCallback(() => {
    setHistory((h) => {
      const next = h.future[0]
      if (!next) return h
      onChangeRef.current?.(next)
      return { past: [...h.past, h.present], present: next, future: h.future.slice(1) }
    })
    setEditingId(null)
  }, [])

  const sid = slide?.id ?? ""
  /** Character formatting: the selected letters while typing, the whole text of a selected box otherwise. */
  const formatText = (f: Format) => {
    if (editingId && editorRef.current) editorRef.current.format(f)
    else if (selected && (selected.kind === "text" || selected.kind === "shape")) commit((d) => ops.setFormatted(d, sid, selected.id, formatAll(selected, f)))
  }
  const patchSelected = useCallback(
    (patch: Partial<SlideElement>) => {
      if (selectedId) commit((d) => ops.updateElement(d, sid, selectedId, patch))
    },
    [commit, selectedId, sid]
  )

  const select = (id: string | null) => {
    setSelectedId(id)
    if (id === null) setEditingId(null)
  }

  const pickSlide = (id: string) => {
    setCurrentId(id)
    setSelectedId(null)
    setEditingId(null)
  }

  /** Puts an object on a slide and selects it; a full slide says so instead. */
  const insertOn = (slideId: string, el: SlideElement) => {
    const target = deck.slides.find((s) => s.id === slideId)
    if (target && target.elements.length >= LIMITS.elementsPerSlide) {
      setNotice(`На слайді вже ${LIMITS.elementsPerSlide} об'єктів: більше не можна.`)
      return
    }
    commit((d) => ops.addElement(d, slideId, el))
    if (slideId === sid) setSelectedId(el.id)
  }
  const insert = (el: SlideElement) => insertOn(sid, el)

  /** Adds a picture file of the student: as an object or as the background of the slide it was added to. */
  const addPictureFile = async (file: Blob, target: UploadTarget) => {
    const slideId = sid
    setNotice("Додаю фото…")
    const r = await storePicture(file)
    if (!r.ok) {
      setNotice(r.message)
      return
    }
    setNotice("")
    if (target === "background") commit((d) => ops.setBackgroundImage(d, slideId, r.picture.asset))
    else insertOn(slideId, ops.newPicture(r.picture.asset, r.picture.ratio))
  }

  const copy = () => {
    if (selected) setClipboard(selected)
  }
  const paste = () => {
    if (clipboard) insert(ops.cloneElement(clipboard, clipboard.id === selectedId || slide?.elements.some((e) => e.id === clipboard.id) ? PASTE_OFFSET : 0))
  }

  const savePicture = () => {
    const s = stage.current
    if (!s || !slide) return
    const tr = transformer.current
    const nodes = tr?.nodes() ?? []
    tr?.nodes([])
    const url = s.toDataURL({ pixelRatio: PNG_WIDTH / s.width(), mimeType: "image/png" })
    tr?.nodes(nodes)
    download(url, deckFileName({ slides: [slide] }, `-${slideIndex + 1}.png`))
  }

  const actions: RibbonActions = {
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    newSlide: (layout) => {
      if (deck.slides.length >= LIMITS.slides) {
        setNotice(`У презентації вже ${LIMITS.slides} слайдів: більше не можна.`)
        return
      }
      let created = ""
      commit((d) => {
        const r = ops.addSlide(d, slideIndex, layout)
        created = r.slideId
        return r.deck
      })
      if (created) pickSlide(created)
    },
    duplicateSlide: () => {
      let created = ""
      commit((d) => {
        const r = ops.duplicateSlide(d, sid)
        created = r.slideId
        return r.deck
      })
      if (created) pickSlide(created)
    },
    deleteSlide: () => {
      const neighbour = deck.slides[slideIndex + 1] ?? deck.slides[slideIndex - 1]
      commit((d) => ops.deleteSlide(d, sid))
      if (neighbour) pickSlide(neighbour.id)
    },
    setLayout: (layout) => commit((d) => ops.changeLayout(d, sid, layout)),
    setStyle: (patch) => {
      if (editingId && editorRef.current) editorRef.current.paragraph(patch)
      else if (selected && (selected.kind === "text" || selected.kind === "shape")) patchSelected({ style: { ...selected.style, ...patch } })
    },
    format: formatText,
    clearFormat: () => formatText(CLEAR_FORMAT),
    growFont: (step) => formatText((s) => ({ size: nextSize(s.size, step) })),
    setFill: (fill) => {
      if (!selectedId || !selected) return
      if (fill === null) commit((d) => ops.clearElementField(d, sid, selectedId, "fill"))
      else if (selected.kind === "shape" || selected.kind === "text") patchSelected({ fill })
    },
    setStroke: (stroke) => selected?.kind === "shape" && patchSelected({ stroke }),
    arrange: (where) => selectedId && commit((d) => ops.reorderElement(d, sid, selectedId, where)),
    alignToSlide: (where) => selectedId && commit((d) => ops.alignToSlide(d, sid, selectedId, where)),
    copy,
    cut: () => {
      if (!selected) return
      setClipboard(selected)
      commit((d) => ops.deleteElement(d, sid, selected.id))
      select(null)
    },
    paste,
    canPaste: clipboard !== null,
    duplicateElement: () => selected && insert(ops.cloneElement(selected, PASTE_OFFSET)),
    deleteElement: () => {
      if (!selectedId) return
      commit((d) => ops.deleteElement(d, sid, selectedId))
      select(null)
    },
    insertText: () => {
      const box = ops.newTextBox()
      insert(box)
      setEditingId(box.id)
    },
    insertShape: (shape) => insert(ops.newShape(shape)),
    insertPicture: (asset) => insert(ops.newPicture(asset)),
    uploadPicture: (target) => {
      uploadTarget.current = target
      pictureInput.current?.click()
    },
    setLink: (link) => {
      if (!selectedId) return
      if (link === null) commit((d) => ops.clearElementField(d, sid, selectedId, "link"))
      else patchSelected({ link })
    },
    setBackground: (color) => commit((d) => ops.updateSlide(d, sid, { background: color })),
    setBackgroundImage: (asset) => commit((d) => ops.setBackgroundImage(d, sid, asset)),
    backgroundToAll: () => slide && commit((d) => ops.backgroundToAll(d, slide)),
    applyTheme: (theme) => commit((d) => ops.applyTheme(d, theme)),
    setTransition: (effect) => commit((d) => ops.updateSlide(d, sid, { transition: { effect, duration: slide?.transition.duration ?? 1 } })),
    transitionToAll: () => slide && commit((d) => ops.setTransitionAll(d, slide.transition)),
    setAnimation: (group, effect) =>
      selected && patchSelected({ animation: { group, effect, start: selected.animation?.start ?? "click", duration: selected.animation?.duration ?? (effect === "appear" || effect === "disappear" ? 0.25 : 1) } }),
    setAnimationStart: (s) => selected?.animation && patchSelected({ animation: { ...selected.animation, start: s } }),
    removeAnimation: () => selectedId && commit((d) => ops.clearElementField(d, sid, selectedId, "animation")),
    setTrigger: (trigger) => selectedId && commit((d) => ops.setTrigger(d, sid, selectedId, trigger)),
    selectElement: (id) => select(id),
    renameElement: (id, name) => commit((d) => ops.renameElement(d, sid, id, name)),
    toggleHidden: () => slide && commit((d) => ops.updateSlide(d, sid, { hidden: !slide.hidden })),
    showFromStart: () => setShowAt(0),
    showFromCurrent: () => setShowAt(slideIndex),
    newDeck: () => {
      const fresh = ops.newDeck("title")
      commit(() => fresh)
      pickSlide(fresh.slides[0]?.id ?? "")
      setNotice("Нова презентація. Попередню поверне «Скасувати» (Ctrl+Z).")
    },
    openFile: () => deckInput.current?.click(),
    saveFile: () => {
      void saveDeckFile(deck).catch(() => setNotice("Не вдалося зберегти файл."))
    },
    savePicture,
    savePptx: () => {
      setNotice("Готую файл PowerPoint…")
      void buildPptx(deck, resolveAsset)
        .then(({ file, missing }) => {
          const url = URL.createObjectURL(file)
          download(url, deckFileName(deck, ".pptx"))
          window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
          setNotice(missing > 0 ? `Файл готовий, але ${missing} фото не вдалося додати.` : "Файл PowerPoint готовий.")
        })
        .catch(() => setNotice("Не вдалося створити файл PowerPoint."))
    }
  }

  // Keyboard shortcuts of a presentation program, while the trainer has the focus or nothing else does.
  const actionsRef = useRef(actions)
  actionsRef.current = actions
  const selectedRef = useRef(selected)
  selectedRef.current = selected
  const inside = () => root.current?.contains(document.activeElement) || document.activeElement === document.body
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (showAt !== null || isTyping(e.target) || !inside()) return
      const a = actionsRef.current
      const el = selectedRef.current
      const ctrl = e.ctrlKey || e.metaKey
      const key = e.key.toLowerCase()
      const run = (f: () => void) => {
        e.preventDefault()
        f()
      }
      const style = (f: (s: CharStyle) => RunPatch) => () => {
        if (el && el.kind !== "image") a.format(f(rangeStyle(el, 0, el.text.length)))
      }
      if (e.key === "F5") run(e.shiftKey ? a.showFromCurrent : a.showFromStart)
      else if (ctrl && (key === "z" || key === "я")) run(e.shiftKey ? a.redo : a.undo)
      else if (ctrl && (key === "y" || key === "н")) run(a.redo)
      else if (ctrl && (key === "m" || key === "ь")) run(() => a.newSlide("titleContent"))
      else if (ctrl && (key === "b" || key === "и")) run(style((s) => ({ bold: !s.bold })))
      else if (ctrl && (key === "i" || key === "ш")) run(style((s) => ({ italic: !s.italic })))
      else if (ctrl && (key === "u" || key === "г")) run(style((s) => ({ underline: !s.underline })))
      else if (ctrl && (e.key === "]" || e.key === "ї")) run(() => a.growFont(1))
      else if (ctrl && (e.key === "[" || e.key === "х")) run(() => a.growFont(-1))
      else if (ctrl && (key === "c" || key === "с") && el) run(a.copy)
      else if (ctrl && (key === "x" || key === "ч") && el) run(a.cut)
      else if (ctrl && (key === "d" || key === "в") && el) run(a.duplicateElement)
      else if (ctrl && (key === "s" || key === "і") && free) run(a.saveFile)
      else if ((e.key === "Delete" || e.key === "Backspace") && el) run(a.deleteElement)
      else if (e.key === "Escape" && el) run(() => select(null))
      else if (e.key.startsWith("Arrow") && el && !ctrl) {
        const d = e.shiftKey ? 1 : NUDGE
        const dx = e.key === "ArrowLeft" ? -d : e.key === "ArrowRight" ? d : 0
        const dy = e.key === "ArrowUp" ? -d : e.key === "ArrowDown" ? d : 0
        run(() => commit((deck) => ops.updateElement(deck, sidRef.current, el.id, { x: el.x + dx, y: el.y + dy })))
      }
    }
    // Ctrl+V: a picture from the clipboard (a screenshot, a copied photo) or the object copied in the trainer.
    const onPaste = (e: ClipboardEvent) => {
      if (showAt !== null || isTyping(e.target) || !inside()) return
      const file = [...(e.clipboardData?.files ?? [])].find((f) => PICTURE_TYPES.some((t) => t === f.type))
      if (file) {
        e.preventDefault()
        void addPictureRef.current(file, "element")
      } else if (actionsRef.current.canPaste) {
        e.preventDefault()
        actionsRef.current.paste()
      }
    }
    window.addEventListener("keydown", onKey)
    window.addEventListener("paste", onPaste)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("paste", onPaste)
    }
  }, [showAt, free, commit])
  const sidRef = useRef(sid)
  sidRef.current = sid
  const addPictureRef = useRef(addPictureFile)
  addPictureRef.current = addPictureFile

  const check = () => {
    const r = checkGoals(deck, scenario.goals)
    setResults(r)
    onCheck?.(allMet(r))
  }

  const reset = () => {
    const fresh = buildDeck(scenario.start)
    setHistory({ past: [...history.past, deck].slice(-HISTORY_LIMIT), present: fresh, future: [] })
    onChange?.(fresh)
    pickSlide(fresh.slides[0]?.id ?? "")
    setResults(null)
  }

  const openFile = async (file: File) => {
    const r = await openDeckFile(file)
    if (!r.ok) {
      setNotice(r.message)
      return
    }
    commit(() => r.deck)
    pickSlide(r.deck.slides[0]?.id ?? "")
    setNotice(r.missing > 0 ? `Презентацію відкрито, але ${r.missing} фото не вдалося прочитати.` : "Презентацію відкрито.")
  }

  if (!slide) return null
  const textual = selected && (selected.kind === "text" || selected.kind === "shape") ? selected : undefined
  const shownFormat = editingId && editFormat ? editFormat : textual ? rangeStyle(textual, 0, textual.text.length) : undefined

  return (
    <div className={`esl-root ${full ? "is-full" : ""} ${free ? "is-free" : ""}`} ref={root} lang="uk">
      {!free && (
        <TaskPanel
          scenario={scenario}
          results={results}
          open={taskOpen}
          selfCheck={selfCheck}
          onNext={onNext}
          onToggle={() => setTaskOpen((o) => !o)}
          onCheck={check}
          onReset={reset}
        />
      )}
      <div className="esl-app">
        <Ribbon tab={tab} onTab={setTab} deck={deck} slide={slide} selected={selected} format={shownFormat} actions={actions} files={free} full={full} onToggleFull={toggleFull} />
        <div className="esl-main">
          <Thumbs slides={deck.slides} current={slide.id} resolveAsset={resolveAsset} onPick={pickSlide} onMove={(from, to) => commit((d) => ops.moveSlide(d, from, to))} />
          <div className="esl-center">
            <SlideCanvas
              slide={slide}
              selectedId={selectedId}
              editingId={editingId}
              resolveAsset={resolveAsset}
              onSelect={select}
              onEdit={setEditingId}
              onChange={(id, patch) => commit((d) => ops.updateElement(d, sid, id, patch))}
              onFormatted={(id, f) => commit((d) => ops.setFormatted(d, sid, id, f))}
              editorRef={editorRef}
              onFormatState={setEditFormat}
              onDropFile={(file) => void addPictureFile(file, "element")}
              stageRef={stage}
              transformerRef={transformer}
            />
            {notesOpen && <Notes key={slide.id} notes={slide.notes} onCommit={(notes) => notes !== slide.notes && commit((d) => ops.updateSlide(d, sid, { notes }))} />}
          </div>
        </div>
        <div className="esl-status">
          <span className="esl-status-text">
            Слайд {slideIndex + 1} з {deck.slides.length}
            {slide.hidden && " · прихований"}
            {selected && <span> · {selected.name}{selected.animation ? ` · анімація «${EFFECT_NAMES[selected.animation.effect]}»${selected.animation.trigger !== undefined ? " · тригер" : ""}` : ""}{selected.link ? " · посилання" : ""}</span>}
          </span>
          <span className="esl-notice" role="status">{notice}</span>
          <button type="button" className="esl-status-btn" aria-pressed={notesOpen} data-command="view.notes" onClick={() => setNotesOpen((o) => !o)}>
            <NotebookPen aria-hidden="true" /> Нотатки
          </button>
        </div>
      </div>
      <input
        ref={pictureInput}
        type="file"
        accept={PICTURE_TYPES.join(",")}
        hidden
        aria-hidden="true"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ""
          if (file) void addPictureFile(file, uploadTarget.current)
        }}
      />
      <input
        ref={deckInput}
        type="file"
        accept=".json,application/json"
        hidden
        aria-hidden="true"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ""
          if (file) void openFile(file)
        }}
      />
      {showAt !== null && <SlideShow deck={deck} startAt={showAt} resolveAsset={resolveAsset} onClose={() => setShowAt(null)} />}
    </div>
  )
}

/** Speaker notes of a slide, under the slide as in PowerPoint. Saved when the field loses the focus. */
const Notes = ({ notes, onCommit }: { readonly notes: string; readonly onCommit: (notes: string) => void }) => {
  const [value, setValue] = useState(notes)
  const latest = useRef(value)
  latest.current = value
  useSaveOnLeave(() => onCommit(latest.current))
  return (
    <textarea
      className="esl-notes"
      aria-label="Нотатки до слайда"
      placeholder="Нотатки до слайда: що розповісти під час показу"
      value={value}
      maxLength={LIMITS.notesLength}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => onCommit(value)}
    />
  )
}
