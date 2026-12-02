import { ChevronDown, Palette } from "lucide-react"
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react"
import { type Layout, PALETTE } from "../core/model.ts"

/**
 * How a ribbon button looks, as in PowerPoint: `icon` is a small square button with an icon only, `wide` is a small
 * button with the icon and the text in one line, `large` is a tall button with a big icon over the text.
 */
type Look = "icon" | "wide" | "large"

const lookOf = (wide: boolean | undefined, large: boolean | undefined): Look => (large ? "large" : wide ? "wide" : "icon")

/** A button of the ribbon. `command` names the action for guides and tests, as `data-u-command` does in edu-sheets. */
export const Btn = ({ command, label, caption, icon, onClick, disabled, pressed, wide, large }: {
  readonly command: string
  readonly label: string
  /** The shorter text on a wide or large button; the full `label` stays the tooltip and the accessible name. */
  readonly caption?: string
  readonly icon?: ReactNode
  readonly onClick: () => void
  readonly disabled?: boolean
  readonly pressed?: boolean
  readonly wide?: boolean
  readonly large?: boolean
}) => {
  const look = lookOf(wide, large)
  return (
  <button
    type="button"
    className={`esl-btn is-${look}`}
    data-command={command}
    title={label}
    aria-label={label}
    {...(pressed === undefined ? {} : { "aria-pressed": pressed })}
    disabled={disabled}
    onClick={onClick}
  >
    {icon !== undefined && <span className="esl-btn-icon" aria-hidden="true">{icon}</span>}
    {look !== "icon" && <span className="esl-btn-label">{caption ?? label}</span>}
  </button>
  )
}

/** Small buttons one over the other, next to a large button, as in the «Буфер обміну» group of PowerPoint. */
export const Stack = ({ children }: { readonly children: ReactNode }) => <div className="esl-stack">{children}</div>

/** A button that opens a small panel under it (layouts, shapes, pictures, colours). */
export const Menu = ({ command, label, caption, icon, children, disabled, large, iconOnly }: {
  readonly command: string
  readonly label: string
  readonly caption?: string
  readonly icon: ReactNode
  readonly children: (close: () => void) => ReactNode
  readonly disabled?: boolean
  readonly large?: boolean
  /** A small button with the icon and the arrow only; the label is the tooltip. */
  readonly iconOnly?: boolean
}) => {
  const look: Look = large ? "large" : iconOnly ? "icon" : "wide"
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState({ top: 0, left: 0 })
  const box = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  // The ribbon scrolls sideways, which would cut a panel inside it: the panel is placed over the page instead.
  const toggle = () => {
    const r = box.current?.getBoundingClientRect()
    if (r) setAt({ top: r.bottom + 4, left: Math.max(8, Math.min(r.left, window.innerWidth - 280)) })
    setOpen((o) => !o)
  }
  // Place the panel inside the window: under the button, or above it when the button is near the bottom of the
  // screen. A page may also put the trainer inside a transformed or filtered block, where `position: fixed` counts
  // from that block rather than the window. Both are fixed the same way: measure where the panel landed and move it.
  useLayoutEffect(() => {
    const p = panel.current
    const b = box.current
    if (!open || !p || !b) return
    p.style.transform = "none"
    const btn = b.getBoundingClientRect()
    const r = p.getBoundingClientRect()
    const gap = 4
    const margin = 8
    const below = btn.bottom + gap
    const above = btn.top - gap - r.height
    const fitsBelow = below + r.height <= window.innerHeight - margin
    const top = fitsBelow || above < margin ? Math.max(margin, Math.min(below, window.innerHeight - margin - r.height)) : above
    const left = Math.max(margin, Math.min(btn.left, window.innerWidth - margin - r.width))
    const dx = left - r.left
    const dy = top - r.top
    if (Number.isFinite(dx) && Number.isFinite(dy) && (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5)) p.style.transform = `translate(${dx}px, ${dy}px)`
  }, [open, at])
  useEffect(() => {
    if (!open) return undefined
    const away = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false)
    }
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    // The panel stays where the button was: when a scroll moves the button, the panel closes instead of staying
    // behind. A scroll event that comes late, after the button already stopped, leaves it open.
    const start = box.current?.getBoundingClientRect()
    const close = (e: Event) => {
      if (e.target instanceof Node && panel.current?.contains(e.target)) return
      const now = box.current?.getBoundingClientRect()
      const moved = !start || !now || Math.abs(now.top - start.top) > 1 || Math.abs(now.left - start.left) > 1
      if (moved) setOpen(false)
    }
    document.addEventListener("pointerdown", away)
    document.addEventListener("keydown", esc)
    window.addEventListener("scroll", close, true)
    window.addEventListener("resize", close)
    return () => {
      document.removeEventListener("pointerdown", away)
      document.removeEventListener("keydown", esc)
      window.removeEventListener("scroll", close, true)
      window.removeEventListener("resize", close)
    }
  }, [open])
  return (
    <div className="esl-menu" ref={box}>
      <button
        type="button"
        className={`esl-btn is-${look} is-menu`}
        data-command={command}
        title={label}
        aria-label={look === "icon" ? label : undefined}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={toggle}
      >
        <span className="esl-btn-icon" aria-hidden="true">{icon}</span>
        {look !== "icon" && <span className="esl-btn-label">{caption ?? label}</span>}
        <ChevronDown className="esl-chevron" aria-hidden="true" />
      </button>
      {open && <div ref={panel} className="esl-menu-panel" role="menu" style={at}>{children(() => setOpen(false))}</div>}
    </div>
  )
}

export const Swatches = ({ command, current, onPick, onNone }: {
  readonly command: string
  readonly current: string | undefined
  readonly onPick: (c: string) => void
  /** Shows «Без заливки» first. */
  readonly onNone?: () => void
}) => (
  <div className="esl-swatches">
    {onNone !== undefined && (
      <button type="button" className="esl-swatch is-none" data-command={`${command}:none`} title="Немає" aria-label="Немає" aria-pressed={current === undefined} onClick={onNone} />
    )}
    {PALETTE.map((p) => (
      <button
        type="button"
        key={p.color}
        className="esl-swatch"
        data-command={`${command}:${p.color}`}
        style={{ background: p.color }}
        title={p.name}
        aria-label={p.name}
        aria-pressed={current === p.color}
        onClick={() => onPick(p.color)}
      />
    ))}
    <label className="esl-swatch-more" title="Інші кольори">
      <Palette className="esl-menu-svg" aria-hidden="true" /> Інші кольори
      <ColorInput command={`${command}:custom`} start={current ?? "#2563eb"} onPick={onPick} />
    </label>
  </div>
)

/**
 * The browser's colour picker. It reports the colour once, when the student closes the picker (the `change` event),
 * not on every move of the mouse inside it: one choice is one step to undo.
 */
const ColorInput = ({ command, start, onPick }: { readonly command: string; readonly start: string; readonly onPick: (c: string) => void }) => {
  const ref = useRef<HTMLInputElement>(null)
  const pick = useRef(onPick)
  pick.current = onPick
  useEffect(() => {
    const input = ref.current
    if (!input) return undefined
    const on = () => /^#[0-9a-f]{6}$/i.test(input.value) && pick.current(input.value.toLowerCase())
    input.addEventListener("change", on)
    return () => input.removeEventListener("change", on)
  }, [])
  return <input ref={ref} type="color" data-command={command} defaultValue={start} />
}

export const Group = ({ title, children, rows }: { readonly title: string; readonly children: ReactNode; readonly rows?: boolean }) => (
  <div className="esl-group" role="group" aria-label={title}>
    <div className={`esl-group-body ${rows ? "is-rows" : ""}`}>{children}</div>
    <div className="esl-group-title">{title}</div>
  </div>
)

/** One line of buttons in a group with `rows`, as the two lines of a PowerPoint ribbon group. */
export const Row = ({ children }: { readonly children: ReactNode }) => <div className="esl-row">{children}</div>

/** A tiny picture of a layout for the menus. */
export const LayoutIcon = ({ layout }: { readonly layout: Layout }) => (
  <svg width="40" height="24" viewBox="0 0 40 24" aria-hidden="true" className="esl-layout-icon">
    <rect x="0.5" y="0.5" width="39" height="23" fill="#fff" stroke="#9ca3af" />
    {layout === "title" && (<><rect x="6" y="7" width="28" height="5" fill="#6b7280" /><rect x="11" y="14" width="18" height="3" fill="#cbd5e1" /></>)}
    {(layout === "titleContent" || layout === "twoContent" || layout === "titleOnly") && <rect x="4" y="3" width="32" height="4" fill="#6b7280" />}
    {layout === "titleContent" && <rect x="4" y="9" width="32" height="12" fill="#cbd5e1" />}
    {layout === "twoContent" && (<><rect x="4" y="9" width="15" height="12" fill="#cbd5e1" /><rect x="21" y="9" width="15" height="12" fill="#cbd5e1" /></>)}
  </svg>
)
