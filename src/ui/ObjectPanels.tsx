import { Eye, MousePointerClick } from "lucide-react"
import { useState } from "react"
import { LIMITS, type Slide, type SlideElement } from "../core/model.ts"

const KIND_WORDS: Readonly<Record<SlideElement["kind"], string>> = { text: "напис", shape: "фігура", image: "малюнок" }

/** The object as the lists show it: its name, and the start of its text when it has one. */
const label = (el: SlideElement): string => {
  const text = el.kind === "image" ? "" : el.text.trim().replace(/\s+/g, " ")
  return text === "" || text === el.name ? el.name : `${el.name}: «${text.length > 24 ? `${text.slice(0, 24)}…` : text}»`
}

/**
 * «Тригер» on the «Анімація» tab: the effect of the selected object waits for a click on an object of the slide,
 * or goes back to the order of clicks.
 */
export const TriggerPanel = ({ slide, selected, onTrigger, close }: {
  readonly slide: Slide
  readonly selected: SlideElement
  readonly onTrigger: (trigger: string | null) => void
  readonly close: () => void
}) => {
  const current = selected.animation?.trigger
  return (
    <div className="esl-link-panel" role="menu" aria-label="Тригер">
      <button type="button" role="menuitemradio" aria-checked={current === undefined} className="esl-menu-item" data-command="animation.trigger.none" onClick={() => { onTrigger(null); close() }}>
        За послідовністю клацань
      </button>
      <div className="esl-album">За клацанням на</div>
      {slide.elements.map((el) => (
        <button type="button" key={el.id} role="menuitemradio" aria-checked={current === el.id} className="esl-menu-item" data-command={`animation.trigger:${el.name}`} onClick={() => { onTrigger(el.id); close() }}>
          <MousePointerClick className="esl-menu-svg" aria-hidden="true" /> {label(el)}
        </button>
      ))}
    </div>
  )
}

/** One row of the selection pane: a click selects the object, the field renames it. */
const PaneRow = ({ el, selected, onSelect, onRename }: {
  readonly el: SlideElement
  readonly selected: boolean
  readonly onSelect: () => void
  readonly onRename: (name: string) => void
}) => {
  const [name, setName] = useState(el.name)
  const save = () => {
    if (name.trim() === "") setName(el.name)
    else if (name !== el.name) onRename(name)
  }
  return (
    <div className={`esl-pane-row ${selected ? "is-selected" : ""}`}>
      <button type="button" className="esl-pane-pick" aria-label={`Виділити: ${el.name} (${KIND_WORDS[el.kind]})`} aria-pressed={selected} data-command={`arrange.pane.select:${el.name}`} onClick={onSelect}>
        <Eye className="esl-menu-svg" aria-hidden="true" />
      </button>
      <input
        className="esl-input"
        aria-label={`Назва об'єкта (${KIND_WORDS[el.kind]})`}
        data-command={`arrange.pane.name:${el.name}`}
        value={name}
        maxLength={LIMITS.nameLength}
        onChange={(e) => setName(e.target.value)}
        onFocus={onSelect}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur()
          if (e.key === "Escape") setName(el.name)
        }}
      />
    </div>
  )
}

/**
 * «Область виділення»: the objects of the slide, top first as in PowerPoint. A student gives them clear names, so
 * the «Тригер» list reads «Сонце» and not «Малюнок 2».
 */
export const SelectionPane = ({ slide, selectedId, onSelect, onRename }: {
  readonly slide: Slide
  readonly selectedId: string | null
  readonly onSelect: (id: string) => void
  readonly onRename: (id: string, name: string) => void
}) => (
  <div className="esl-link-panel esl-pane" aria-label="Область виділення">
    <div className="esl-album">Об'єкти слайда (клацни назву, щоб змінити)</div>
    {slide.elements.length === 0 && <p className="esl-tip">На слайді немає об'єктів.</p>}
    {[...slide.elements].reverse().map((el) => (
      <PaneRow key={`${el.id}:${el.name}`} el={el} selected={selectedId === el.id} onSelect={() => onSelect(el.id)} onRename={(name) => onRename(el.id, name)} />
    ))}
  </div>
)
