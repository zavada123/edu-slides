import {
  AArrowDown,
  AArrowUp,
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowLeftToLine,
  Ban,
  Baseline,
  Blend,
  BringToFront,
  Camera,
  CheckCheck,
  Circle,
  ClipboardPaste,
  Copy,
  CopyPlus,
  EyeOff,
  FilePlus,
  FolderOpen,
  Heart,
  Hexagon,
  Image,
  ImageDown,
  ImagePlus,
  Images,
  Layers,
  LayoutTemplate,
  Link,
  List,
  ListOrdered,
  type LucideIcon,
  Maximize2,
  MessageSquare,
  Minimize2,
  MonitorPlay,
  MousePointerClick,
  MoveRight,
  PaintBucket,
  PanelLeftClose,
  PenLine,
  Play,
  Presentation,
  RectangleHorizontal,
  Redo2,
  RemoveFormatting,
  Save,
  Scissors,
  SendToBack,
  Shapes,
  Slash,
  SquarePlus,
  SquareRoundCorner,
  Star,
  Subscript,
  Superscript,
  Trash2,
  Triangle,
  Type,
  Undo2,
  UnfoldVertical,
  X,
  ZoomIn
} from "lucide-react"
import { useState } from "react"
import { LIBRARY } from "../core/library.ts"
import {
  type Align,
  type AnimationStart,
  type Deck,
  EFFECT_NAMES,
  EFFECTS,
  type Effect,
  type EffectGroup,
  FONTS,
  GROUP_NAMES,
  type Layout,
  LAYOUT_NAMES,
  LAYOUTS,
  LINE_SPACINGS,
  type ListKind,
  SHAPE_NAMES,
  type ShapeKind,
  SHAPES,
  type Slide,
  type SlideElement,
  type TextStyle,
  type Theme,
  THEMES,
  TRANSITION_NAMES,
  type TransitionEffect,
  TRANSITIONS
} from "../core/model.ts"
import { type SlideAlign, slideTitle } from "../core/ops.ts"
import type { CharStyle, Format } from "../core/richText.ts"
import { safeUrl } from "../core/parse.ts"
import { pictureUrl } from "./pictures.ts"
import { SelectionPane, TriggerPanel } from "./ObjectPanels.tsx"
import { Btn, Group, LayoutIcon, Menu, Row, Stack, Swatches } from "./RibbonParts.tsx"

export type Tab = "file" | "home" | "insert" | "design" | "transitions" | "animations" | "show"

const TABS: ReadonlyArray<[Tab, string]> = [
  ["file", "Файл"],
  ["home", "Основне"],
  ["insert", "Вставлення"],
  ["design", "Конструктор"],
  ["transitions", "Переходи"],
  ["animations", "Анімація"],
  ["show", "Показ слайдів"]
]

const SIZES = [12, 14, 18, 20, 24, 28, 32, 36, 40, 44, 48, 54, 60, 66, 72, 80, 96]

/** Where a picture from the device goes: on the slide as an object, or under everything as the background. */
export type UploadTarget = "element" | "background"

export interface RibbonActions {
  readonly undo: () => void
  readonly redo: () => void
  readonly canUndo: boolean
  readonly canRedo: boolean
  readonly newSlide: (layout: Layout) => void
  readonly duplicateSlide: () => void
  readonly deleteSlide: () => void
  readonly setLayout: (layout: Layout) => void
  /** Paragraph formatting of the box: alignment, list, line spacing. */
  readonly setStyle: (patch: Partial<Pick<TextStyle, "align" | "list" | "lineSpacing">>) => void
  /** Character formatting: the selected letters while typing, the whole text of a selected box otherwise. */
  readonly format: (f: Format) => void
  readonly clearFormat: () => void
  readonly growFont: (step: 1 | -1) => void
  readonly setFill: (color: string | null) => void
  readonly setStroke: (color: string) => void
  readonly arrange: (where: "front" | "back") => void
  readonly alignToSlide: (where: SlideAlign) => void
  readonly copy: () => void
  readonly cut: () => void
  readonly paste: () => void
  readonly canPaste: boolean
  readonly duplicateElement: () => void
  readonly deleteElement: () => void
  readonly insertText: () => void
  readonly insertShape: (shape: ShapeKind) => void
  readonly insertPicture: (asset: string) => void
  readonly uploadPicture: (target: UploadTarget) => void
  readonly setLink: (link: { readonly slide: string } | { readonly url: string } | null) => void
  readonly setBackground: (color: string) => void
  readonly setBackgroundImage: (asset: string | null) => void
  readonly backgroundToAll: () => void
  readonly applyTheme: (theme: Theme) => void
  readonly setTransition: (effect: TransitionEffect) => void
  readonly transitionToAll: () => void
  readonly setAnimation: (group: EffectGroup, effect: Effect) => void
  readonly setAnimationStart: (start: AnimationStart) => void
  readonly removeAnimation: () => void
  /** «Тригер»: the object whose click starts the effect of the selected object; `null` for the order of clicks. */
  readonly setTrigger: (trigger: string | null) => void
  readonly selectElement: (id: string) => void
  readonly renameElement: (id: string, name: string) => void
  readonly toggleHidden: () => void
  readonly showFromStart: () => void
  readonly showFromCurrent: () => void
  readonly newDeck: () => void
  readonly openFile: () => void
  readonly saveFile: () => void
  readonly savePicture: () => void
  readonly savePptx: () => void
}

interface Props {
  readonly tab: Tab
  readonly onTab: (tab: Tab) => void
  readonly deck: Deck
  readonly slide: Slide
  readonly selected: SlideElement | undefined
  /** The character formatting to show: of the selected letters while typing, of the whole box otherwise. */
  readonly format: CharStyle | undefined
  readonly actions: RibbonActions
  /** Shows the «Файл» tab: a new deck, open and save a file. */
  readonly files: boolean
  readonly full: boolean
  readonly onToggleFull: () => void
}

/** Lucide icons draw with `currentColor`; the CSS sets their size by the look of the button. */
const shapeIcon: Readonly<Record<ShapeKind, LucideIcon>> = {
  rect: RectangleHorizontal,
  roundRect: SquareRoundCorner,
  ellipse: Circle,
  triangle: Triangle,
  star: Star,
  arrow: MoveRight,
  callout: MessageSquare,
  hexagon: Hexagon,
  heart: Heart,
  line: Slash
}

const ALIGN_NAMES: Readonly<Record<SlideAlign, string>> = {
  left: "До лівого краю слайда",
  center: "По центру слайда",
  right: "До правого краю слайда",
  top: "До верхнього краю слайда",
  middle: "Посередині слайда",
  bottom: "До нижнього краю слайда"
}

const ALIGN_ICONS: Readonly<Record<SlideAlign, LucideIcon>> = {
  left: AlignStartVertical,
  center: AlignCenterVertical,
  right: AlignEndVertical,
  top: AlignStartHorizontal,
  middle: AlignCenterHorizontal,
  bottom: AlignEndHorizontal
}

const TRANSITION_ICONS: Readonly<Record<TransitionEffect, LucideIcon>> = { none: Ban, fade: Blend, push: ArrowLeftToLine, wipe: PanelLeftClose, zoom: ZoomIn }

const PARAGRAPH_ALIGN: ReadonlyArray<{ readonly align: Align; readonly label: string; readonly Icon: LucideIcon }> = [
  { align: "left", label: "Ліворуч", Icon: AlignLeft },
  { align: "center", label: "По центру", Icon: AlignCenter },
  { align: "right", label: "Праворуч", Icon: AlignRight }
]

/** A colour under an icon, as «Колір тексту» and «Заливка» show the current colour in PowerPoint. */
const ColorIcon = ({ Icon, color }: { readonly Icon: LucideIcon; readonly color: string | undefined }) => (
  <span className="esl-color-icon">
    <Icon />
    <span className="esl-color-bar" style={{ background: color ?? "transparent" }} />
  </span>
)

const ShapeGrid = ({ command, onPick }: { readonly command: string; readonly onPick: (shape: ShapeKind) => void }) => (
  <div className="esl-grid">
    {SHAPES.map((s) => {
      const Icon = shapeIcon[s]
      return (
        <button type="button" key={s} className="esl-tile" data-command={`${command}:${s}`} title={SHAPE_NAMES[s]} aria-label={SHAPE_NAMES[s]} onClick={() => onPick(s)}>
          <Icon aria-hidden="true" />
        </button>
      )
    })}
  </div>
)

const LayoutItems = ({ command, current, onPick }: { readonly command: string; readonly current: Layout | undefined; readonly onPick: (l: Layout) => void }) => (
  <>
    {LAYOUTS.map((l) => (
      <button
        type="button"
        key={l}
        role={current === undefined ? "menuitem" : "menuitemradio"}
        {...(current === undefined ? {} : { "aria-checked": current === l })}
        className="esl-menu-item"
        data-command={`${command}:${l}`}
        onClick={() => onPick(l)}
      >
        <LayoutIcon layout={l} /> {LAYOUT_NAMES[l]}
      </button>
    ))}
  </>
)

const PictureLibrary = ({ command, onPick }: { readonly command: string; readonly onPick: (asset: string) => void }) => (
  <div className="esl-pictures">
    {[...new Set(LIBRARY.map((p) => p.album))].map((album) => (
      <div key={album}>
        <div className="esl-album">{album}</div>
        <div className="esl-grid">
          {LIBRARY.filter((p) => p.album === album).map((p) => (
            <button type="button" key={p.id} className="esl-tile is-picture" data-command={`${command}:${p.id}`} title={p.name} aria-label={p.name} onClick={() => onPick(p.id)}>
              <img src={pictureUrl(p.id)} alt="" />
            </button>
          ))}
        </div>
      </div>
    ))}
  </div>
)

/** «Посилання»: to a slide of this deck or to a web page by `https:`. */
const LinkPanel = ({ deck, selected, onLink, close }: {
  readonly deck: Deck
  readonly selected: SlideElement
  readonly onLink: RibbonActions["setLink"]
  readonly close: () => void
}) => {
  const [url, setUrl] = useState(selected.link && "url" in selected.link ? selected.link.url : "https://")
  const [error, setError] = useState(false)
  const current = selected.link && "slide" in selected.link ? selected.link.slide : undefined
  return (
    <div className="esl-link-panel">
      <div className="esl-album">На слайд цієї презентації</div>
      {deck.slides.map((s, i) => (
        <button type="button" key={s.id} role="menuitemradio" aria-checked={current === s.id} className="esl-menu-item" data-command={`insert.link:slide:${i + 1}`} onClick={() => { onLink({ slide: s.id }); close() }}>
          {i + 1}. {slideTitle(s) || "Слайд без заголовка"}
        </button>
      ))}
      <div className="esl-album">На сторінку в інтернеті</div>
      <form
        className="esl-link-form"
        onSubmit={(e) => {
          e.preventDefault()
          const safe = safeUrl(url)
          if (safe === null) setError(true)
          else {
            onLink({ url: safe })
            close()
          }
        }}
      >
        <input className="esl-input" type="url" inputMode="url" aria-label="Адреса сторінки" value={url} maxLength={500} onChange={(e) => { setUrl(e.target.value); setError(false) }} />
        <button type="submit" className="esl-btn is-wide is-solid">Додати</button>
      </form>
      {error && <p className="esl-error" role="alert">Адреса має починатися з https://</p>}
      {selected.link !== undefined && (
        <button type="button" className="esl-menu-item" data-command="insert.link.remove" onClick={() => { onLink(null); close() }}>
          <X className="esl-menu-svg" aria-hidden="true" /> Прибрати посилання
        </button>
      )}
    </div>
  )
}

export const Ribbon = ({ tab, onTab, deck, slide, selected, format: style, actions: a, files, full, onToggleFull }: Props) => {
  const textual = selected && (selected.kind === "text" || selected.kind === "shape") ? selected : undefined
  const list = (kind: ListKind) => a.setStyle({ list: style?.list === kind ? "none" : kind })
  const first = deck.slides[0]
  const title = (first ? slideTitle(first) : "") || "Презентація"
  return (
    <div className="esl-ribbon" data-keep-editor>
      <div className="esl-titlebar">
        <div className="esl-quick">
          <Btn command="edit.undo" label="Скасувати (Ctrl+Z)" icon={<Undo2 />} onClick={a.undo} disabled={!a.canUndo} />
          <Btn command="edit.redo" label="Повторити (Ctrl+Y)" icon={<Redo2 />} onClick={a.redo} disabled={!a.canRedo} />
        </div>
        <div className="esl-title" title={title}>
          <Presentation className="esl-title-icon" aria-hidden="true" />
          <span className="esl-title-text">{title}</span>
        </div>
      </div>
      <div className="esl-tabs">
        <div className="esl-tablist" role="tablist" aria-label="Вкладки стрічки">
          {TABS.filter(([id]) => files || id !== "file").map(([id, name]) => (
            <button type="button" key={id} role="tab" aria-selected={tab === id} data-tab={id} className="esl-tab" onClick={() => onTab(id)}>
              {name}
            </button>
          ))}
        </div>
        <div className="esl-tabs-end">
          <button type="button" className="esl-top-btn is-primary" data-command="show.start" title="Показ слайдів з початку (F5)" onClick={a.showFromStart}>
            <Play aria-hidden="true" /> <span className="esl-top-label">Показ</span>
          </button>
          <button type="button" className="esl-top-btn" data-command="view.full" aria-pressed={full} title={full ? "Вийти з повного екрана (Esc)" : "Розгорнути тренажер на весь екран"} onClick={onToggleFull}>
            {full ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />} <span className="esl-top-label">{full ? "Згорнути" : "На весь екран"}</span>
          </button>
        </div>
      </div>
      <div className="esl-panel" role="tabpanel">
        {tab === "file" && (
          <>
            <Group title="Презентація">
              <Btn command="file.new" label="Створити нову" icon={<FilePlus />} large onClick={a.newDeck} />
              <Btn command="file.open" label="Відкрити файл" icon={<FolderOpen />} large onClick={a.openFile} />
              <Btn command="file.save" label="Зберегти у файл" icon={<Save />} large onClick={a.saveFile} />
            </Group>
            <Group title="Експорт">
              <Btn command="file.pptx" label="Завантажити PowerPoint (.pptx)" caption="PowerPoint (.pptx)" icon={<Presentation />} large onClick={a.savePptx} />
              <Btn command="file.png" label="Зберегти слайд як малюнок" caption="Слайд як малюнок" icon={<ImageDown />} large onClick={a.savePicture} />
            </Group>
            <p className="esl-tip">Презентація з фото сама зберігається в цьому браузері. Щоб надіслати її або перенести на інший комп'ютер, завантаж файл PowerPoint.</p>
          </>
        )}
        {tab === "home" && (
          <>
            <Group title="Буфер обміну">
              <Btn command="edit.paste" label="Вставити (Ctrl+V)" caption="Вставити" icon={<ClipboardPaste />} large disabled={!a.canPaste} onClick={a.paste} />
              <Stack>
                <Btn command="edit.cut" label="Вирізати (Ctrl+X)" icon={<Scissors />} disabled={!selected} onClick={a.cut} />
                <Btn command="edit.copy" label="Копіювати (Ctrl+C)" icon={<Copy />} disabled={!selected} onClick={a.copy} />
                <Btn command="edit.duplicate" label="Дублювати об'єкт (Ctrl+D)" icon={<CopyPlus />} disabled={!selected} onClick={a.duplicateElement} />
              </Stack>
            </Group>
            <Group title="Слайди">
              <Menu command="slide.new" label="Створити слайд" icon={<SquarePlus />} large>
                {(close) => <LayoutItems command="slide.new" current={undefined} onPick={(l) => { a.newSlide(l); close() }} />}
              </Menu>
              <Stack>
                <Menu command="slide.layout" label="Макет" icon={<LayoutTemplate />}>
                  {(close) => <LayoutItems command="slide.layout" current={slide.layout} onPick={(l) => { a.setLayout(l); close() }} />}
                </Menu>
                <Btn command="slide.duplicate" label="Дублювати слайд" caption="Дублювати" icon={<Copy />} wide onClick={a.duplicateSlide} />
                <Btn command="slide.delete" label="Видалити слайд" caption="Видалити" icon={<Trash2 />} wide onClick={a.deleteSlide} />
              </Stack>
            </Group>
            <Group title="Шрифт" rows>
              <Row>
                <select className="esl-select" aria-label="Шрифт" data-command="format.font" disabled={!style} value={style?.font ?? "Arial"} onChange={(e) => a.format({ font: FONTS.find((f) => f === e.target.value) ?? "Arial" })}>
                  {FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
                <select className="esl-select is-narrow" aria-label="Розмір шрифту" data-command="format.size" disabled={!style} value={style?.size ?? 28} onChange={(e) => a.format({ size: Number(e.target.value) })}>
                  {[...new Set([...SIZES, style?.size ?? 28])].sort((x, y) => x - y).map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <Btn command="format.grow" label="Збільшити шрифт (Ctrl+])" icon={<AArrowUp />} disabled={!style} onClick={() => a.growFont(1)} />
                <Btn command="format.shrink" label="Зменшити шрифт (Ctrl+[)" icon={<AArrowDown />} disabled={!style} onClick={() => a.growFont(-1)} />
                <Btn command="format.clear" label="Очистити форматування" icon={<RemoveFormatting />} disabled={!style} onClick={a.clearFormat} />
              </Row>
              <Row>
                <Btn command="format.bold" label="Жирний (Ctrl+B)" icon={<b className="esl-letter">Ж</b>} disabled={!style} pressed={style?.bold ?? false} onClick={() => a.format({ bold: !style?.bold })} />
                <Btn command="format.italic" label="Курсив (Ctrl+I)" icon={<i className="esl-letter is-serif">К</i>} disabled={!style} pressed={style?.italic ?? false} onClick={() => a.format({ italic: !style?.italic })} />
                <Btn command="format.underline" label="Підкреслений (Ctrl+U)" icon={<u className="esl-letter">П</u>} disabled={!style} pressed={style?.underline ?? false} onClick={() => a.format({ underline: !style?.underline })} />
                <Btn command="format.strike" label="Закреслений" icon={<s className="esl-letter is-small">abc</s>} disabled={!style} pressed={style?.strike ?? false} onClick={() => a.format({ strike: !style?.strike })} />
                <Btn command="format.superscript" label="Надрядковий знак (Ctrl+Shift+=)" icon={<Superscript />} disabled={!style} pressed={style?.script === "super"} onClick={() => a.format({ script: style?.script === "super" ? null : "super" })} />
                <Btn command="format.subscript" label="Підрядковий знак (Ctrl+=)" icon={<Subscript />} disabled={!style} pressed={style?.script === "sub"} onClick={() => a.format({ script: style?.script === "sub" ? null : "sub" })} />
                <span className="esl-divider" aria-hidden="true" />
                <Menu command="format.color" label="Колір тексту" icon={<ColorIcon Icon={Baseline} color={style?.color ?? "#1f2937"} />} iconOnly disabled={!style}>
                  {(close) => <Swatches command="format.color" current={style?.color} onPick={(c) => { a.format({ color: c }); close() }} />}
                </Menu>
              </Row>
            </Group>
            <Group title="Абзац" rows>
              <Row>
                <Btn command="format.list:bullet" label="Маркери" icon={<List />} disabled={!style} pressed={style?.list === "bullet"} onClick={() => list("bullet")} />
                <Btn command="format.list:number" label="Нумерація" icon={<ListOrdered />} disabled={!style} pressed={style?.list === "number"} onClick={() => list("number")} />
                <Menu command="format.lineSpacing" label="Міжрядковий інтервал" icon={<UnfoldVertical />} iconOnly disabled={!style}>
                  {(close) =>
                    LINE_SPACINGS.map((l) => (
                      <button type="button" key={l} role="menuitemradio" aria-checked={style?.lineSpacing === l} className="esl-menu-item" data-command={`format.lineSpacing:${l}`} onClick={() => { a.setStyle({ lineSpacing: l }); close() }}>
                        {l.toFixed(l === 1.15 ? 2 : 1).replace(".", ",")}
                      </button>
                    ))
                  }
                </Menu>
              </Row>
              <Row>
                {PARAGRAPH_ALIGN.map(({ align: al, label, Icon }) => (
                  <Btn key={al} command={`format.align:${al}`} label={label} icon={<Icon />} disabled={!style} pressed={style?.align === al} onClick={() => a.setStyle({ align: al })} />
                ))}
              </Row>
            </Group>
            <Group title="Креслення">
              <Menu command="draw.shape" label="Фігури" icon={<Shapes />} large>
                {(close) => <ShapeGrid command="draw.shape" onPick={(s) => { a.insertShape(s); close() }} />}
              </Menu>
              <Stack>
                <Menu command="format.fill" label="Заливка" icon={<ColorIcon Icon={PaintBucket} color={textual?.fill} />} disabled={!textual}>
                  {(close) => (
                    <Swatches
                      command="format.fill"
                      current={textual?.fill}
                      onPick={(c) => { a.setFill(c); close() }}
                      {...(textual?.kind === "text" ? { onNone: () => { a.setFill(null); close() } } : {})}
                    />
                  )}
                </Menu>
                <Menu command="format.stroke" label="Контур" icon={<ColorIcon Icon={PenLine} color={selected?.kind === "shape" ? selected.stroke : undefined} />} disabled={selected?.kind !== "shape"}>
                  {(close) => <Swatches command="format.stroke" current={selected?.kind === "shape" ? selected.stroke : undefined} onPick={(c) => { a.setStroke(c); close() }} />}
                </Menu>
              </Stack>
            </Group>
            <Group title="Упорядкування">
              <Stack>
                <Btn command="arrange.front" label="На передній план" icon={<BringToFront />} wide disabled={!selected} onClick={() => a.arrange("front")} />
                <Btn command="arrange.back" label="На задній план" icon={<SendToBack />} wide disabled={!selected} onClick={() => a.arrange("back")} />
                <Menu command="arrange.pane" label="Область виділення" icon={<Layers />}>
                  {() => <SelectionPane slide={slide} selectedId={selected?.id ?? null} onSelect={a.selectElement} onRename={a.renameElement} />}
                </Menu>
                <Menu command="arrange.align" label="Вирівняти" icon={<AlignCenterHorizontal />} disabled={!selected}>
                  {(close) =>
                    (Object.keys(ALIGN_NAMES) as SlideAlign[]).map((w) => {
                      const Icon = ALIGN_ICONS[w]
                      return (
                        <button type="button" key={w} role="menuitem" className="esl-menu-item" data-command={`arrange.align:${w}`} onClick={() => { a.alignToSlide(w); close() }}>
                          <Icon className="esl-menu-svg" aria-hidden="true" /> {ALIGN_NAMES[w]}
                        </button>
                      )
                    })
                  }
                </Menu>
              </Stack>
              <Btn command="element.delete" label="Видалити об'єкт (Delete)" caption="Видалити" icon={<Trash2 />} large disabled={!selected} onClick={a.deleteElement} />
            </Group>
          </>
        )}
        {tab === "insert" && (
          <>
            <Group title="Слайди">
              <Menu command="insert.slide" label="Створити слайд" icon={<SquarePlus />} large>
                {(close) => <LayoutItems command="insert.slide" current={undefined} onPick={(l) => { a.newSlide(l); close() }} />}
              </Menu>
            </Group>
            <Group title="Зображення">
              <Btn command="insert.upload" label="Моє фото" icon={<ImagePlus />} large onClick={() => a.uploadPicture("element")} />
              <Menu command="insert.picture" label="Малюнок" icon={<Images />} large>
                {(close) => (
                  <>
                    <button type="button" className="esl-menu-item" data-command="insert.picture:upload" onClick={() => { close(); a.uploadPicture("element") }}>
                      <Camera className="esl-menu-svg" aria-hidden="true" /> З цього пристрою…
                    </button>
                    <PictureLibrary command="insert.picture" onPick={(id) => { a.insertPicture(id); close() }} />
                  </>
                )}
              </Menu>
            </Group>
            <Group title="Ілюстрації">
              <Menu command="insert.shape" label="Фігури" icon={<Shapes />} large>
                {(close) => <ShapeGrid command="insert.shape" onPick={(s) => { a.insertShape(s); close() }} />}
              </Menu>
            </Group>
            <Group title="Текст">
              <Btn command="insert.text" label="Напис" icon={<Type />} large onClick={a.insertText} />
            </Group>
            <Group title="Посилання">
              <Menu command="insert.link" label="Посилання" icon={<Link />} large disabled={!selected}>
                {(close) => (selected ? <LinkPanel deck={deck} selected={selected} onLink={a.setLink} close={close} /> : null)}
              </Menu>
            </Group>
            <p className="esl-tip">Фото можна також вставити з буфера (Ctrl+V) або перетягнути на слайд.</p>
          </>
        )}
        {tab === "design" && (
          <>
            <Group title="Теми">
              <div className="esl-themes">
                {THEMES.map((t) => (
                  <button
                    type="button"
                    key={t.id}
                    className="esl-theme"
                    data-command={`design.theme:${t.id}`}
                    title={`Тема «${t.name}» для всіх слайдів`}
                    aria-label={`Тема «${t.name}»`}
                    style={{ background: t.background, color: t.title, fontFamily: t.font }}
                    onClick={() => a.applyTheme(t)}
                  >
                    <span className="esl-theme-aa">Аа</span>
                    <span className="esl-theme-bar" style={{ background: t.text }} />
                  </button>
                ))}
              </div>
            </Group>
            <Group title="Формат тла">
              <Stack>
                <Menu command="design.background" label="Колір тла" icon={<ColorIcon Icon={PaintBucket} color={slide.background} />}>
                  {(close) => <Swatches command="design.background" current={slide.background} onPick={(c) => { a.setBackground(c); close() }} />}
                </Menu>
                <Menu command="design.backgroundImage" label="Малюнок тла" icon={<Image />}>
                  {(close) => (
                    <>
                      <button type="button" className="esl-menu-item" data-command="design.backgroundImage:upload" onClick={() => { close(); a.uploadPicture("background") }}>
                        <Camera className="esl-menu-svg" aria-hidden="true" /> Моє фото з цього пристрою…
                      </button>
                      {slide.backgroundImage !== undefined && (
                        <button type="button" className="esl-menu-item" data-command="design.backgroundImage:none" onClick={() => { a.setBackgroundImage(null); close() }}>
                          <X className="esl-menu-svg" aria-hidden="true" /> Прибрати малюнок тла
                        </button>
                      )}
                      <PictureLibrary command="design.backgroundImage" onPick={(id) => { a.setBackgroundImage(id); close() }} />
                    </>
                  )}
                </Menu>
                <Btn command="design.background.all" label="Застосувати до всіх" icon={<CheckCheck />} wide onClick={a.backgroundToAll} />
              </Stack>
            </Group>
          </>
        )}
        {tab === "transitions" && (
          <>
            <Group title="Перехід до цього слайда">
              {TRANSITIONS.map((t) => {
                const Icon = TRANSITION_ICONS[t]
                return <Btn key={t} command={`transition:${t}`} label={TRANSITION_NAMES[t]} icon={<Icon />} large pressed={slide.transition.effect === t} onClick={() => a.setTransition(t)} />
              })}
            </Group>
            <Group title="Час">
              <Btn command="transition.all" label="Застосувати до всіх" icon={<CheckCheck />} large onClick={a.transitionToAll} />
            </Group>
          </>
        )}
        {tab === "animations" && (
          <>
            {(Object.keys(EFFECTS) as EffectGroup[]).map((g) => (
              <Group key={g} title={GROUP_NAMES[g]}>
                {EFFECTS[g].map((ef: Effect) => (
                  <Btn key={ef} command={`animation:${g}:${ef}`} label={EFFECT_NAMES[ef]} icon={<Star className={`esl-star is-${g}`} />} large disabled={!selected} pressed={selected?.animation?.effect === ef} onClick={() => a.setAnimation(g, ef)} />
                ))}
              </Group>
            ))}
            <Group title="Час">
              <Stack>
                <select className="esl-select" aria-label="Початок анімації" data-command="animation.start" disabled={!selected?.animation} value={selected?.animation?.start ?? "click"} onChange={(e) => a.setAnimationStart(e.target.value === "with" ? "with" : e.target.value === "after" ? "after" : "click")}>
                  <option value="click">За клацанням</option>
                  <option value="with">Разом з попереднім</option>
                  <option value="after">Після попереднього</option>
                </select>
                <Btn command="animation.remove" label="Прибрати анімацію" icon={<X />} wide disabled={!selected?.animation} onClick={a.removeAnimation} />
              </Stack>
            </Group>
            <Group title="Розширена анімація">
              <Menu command="animation.trigger" label="Тригер" icon={<MousePointerClick />} large disabled={!selected?.animation}>
                {(close) => (selected ? <TriggerPanel slide={slide} selected={selected} onTrigger={a.setTrigger} close={close} /> : null)}
              </Menu>
            </Group>
            {!selected && <p className="esl-tip">Спершу клацни об'єкт на слайді.</p>}
            {selected?.animation?.trigger !== undefined && (
              <p className="esl-tip">Тригер: за клацанням на «{slide.elements.find((e) => e.id === selected.animation?.trigger)?.name ?? "?"}»</p>
            )}
          </>
        )}
        {tab === "show" && (
          <>
            <Group title="Почати показ">
              <Btn command="show.start" label="З початку (F5)" caption="З початку" icon={<Play />} large onClick={a.showFromStart} />
              <Btn command="show.current" label="З поточного слайда (Shift+F5)" caption="З поточного слайда" icon={<MonitorPlay />} large onClick={a.showFromCurrent} />
            </Group>
            <Group title="Налаштування">
              <Btn command="slide.hide" label="Приховати слайд" icon={<EyeOff />} large pressed={slide.hidden} onClick={a.toggleHidden} />
            </Group>
          </>
        )}
      </div>
    </div>
  )
}
