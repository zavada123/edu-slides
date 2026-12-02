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
import { Btn, Group, LayoutIcon, Menu, Row, Swatches } from "./RibbonParts.tsx"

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

const shapeIcon: Readonly<Record<ShapeKind, string>> = {
  rect: "▭",
  roundRect: "▢",
  ellipse: "◯",
  triangle: "△",
  star: "☆",
  arrow: "➜",
  callout: "💬",
  hexagon: "⬡",
  heart: "♡",
  line: "╱"
}

const ALIGN_NAMES: Readonly<Record<SlideAlign, string>> = {
  left: "До лівого краю слайда",
  center: "По центру слайда",
  right: "До правого краю слайда",
  top: "До верхнього краю слайда",
  middle: "Посередині слайда",
  bottom: "До нижнього краю слайда"
}

const ALIGN_ICONS: Readonly<Record<SlideAlign, string>> = { left: "⇤", center: "↔", right: "⇥", top: "⤒", middle: "↕", bottom: "⤓" }

const ExpandIcon = ({ full }: { readonly full: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {full ? <path d="M8 3v5H3M12 3v5h5M8 17v-5H3M12 17v-5h5" /> : <path d="M3 8V3h5M17 8V3h-5M3 12v5h5M17 12v5h-5" />}
  </svg>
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
          ✕ Прибрати посилання
        </button>
      )}
    </div>
  )
}

export const Ribbon = ({ tab, onTab, deck, slide, selected, format: style, actions: a, files, full, onToggleFull }: Props) => {
  const textual = selected && (selected.kind === "text" || selected.kind === "shape") ? selected : undefined
  const list = (kind: ListKind) => a.setStyle({ list: style?.list === kind ? "none" : kind })
  return (
    <div className="esl-ribbon" data-keep-editor>
      <div className="esl-tabs">
        <div className="esl-quick">
          <Btn command="edit.undo" label="Скасувати (Ctrl+Z)" icon="↶" onClick={a.undo} disabled={!a.canUndo} />
          <Btn command="edit.redo" label="Повторити (Ctrl+Y)" icon="↷" onClick={a.redo} disabled={!a.canRedo} />
        </div>
        <div className="esl-tablist" role="tablist" aria-label="Вкладки стрічки">
          {TABS.filter(([id]) => files || id !== "file").map(([id, name]) => (
            <button type="button" key={id} role="tab" aria-selected={tab === id} data-tab={id} className="esl-tab" onClick={() => onTab(id)}>
              {name}
            </button>
          ))}
        </div>
        <div className="esl-tabs-end">
          <button type="button" className="esl-top-btn" data-command="show.start" title="Показ слайдів з початку (F5)" onClick={a.showFromStart}>
            <span aria-hidden="true">▶</span> <span className="esl-top-label">Показ</span>
          </button>
          <button type="button" className="esl-top-btn" data-command="view.full" aria-pressed={full} title={full ? "Вийти з повного екрана (Esc)" : "Розгорнути тренажер на весь екран"} onClick={onToggleFull}>
            <ExpandIcon full={full} /> <span className="esl-top-label">{full ? "Згорнути" : "На весь екран"}</span>
          </button>
        </div>
      </div>
      <div className="esl-panel" role="tabpanel">
        {tab === "file" && (
          <>
            <Group title="Презентація">
              <Btn command="file.new" label="Створити нову" icon="🗋" wide onClick={a.newDeck} />
              <Btn command="file.open" label="Відкрити файл" icon="📂" wide onClick={a.openFile} />
              <Btn command="file.save" label="Зберегти у файл" icon="💾" wide onClick={a.saveFile} />
            </Group>
            <Group title="Експорт">
              <Btn command="file.pptx" label="Завантажити PowerPoint (.pptx)" icon="📊" wide onClick={a.savePptx} />
              <Btn command="file.png" label="Зберегти слайд як малюнок" icon="🖼" wide onClick={a.savePicture} />
            </Group>
            <p className="esl-tip">Презентація з фото сама зберігається в цьому браузері. Щоб надіслати її або перенести на інший комп'ютер, завантаж файл PowerPoint.</p>
          </>
        )}
        {tab === "home" && (
          <>
            <Group title="Буфер обміну" rows>
              <Row>
              <Btn command="edit.paste" label="Вставити (Ctrl+V)" icon="📋" wide disabled={!a.canPaste} onClick={a.paste} />
              </Row>
              <Row>
              <Btn command="edit.cut" label="Вирізати (Ctrl+X)" icon="✂" disabled={!selected} onClick={a.cut} />
              <Btn command="edit.copy" label="Копіювати (Ctrl+C)" icon="⧉" disabled={!selected} onClick={a.copy} />
              <Btn command="edit.duplicate" label="Дублювати об'єкт (Ctrl+D)" icon="⿻" disabled={!selected} onClick={a.duplicateElement} />
              </Row>
            </Group>
            <Group title="Слайди" rows>
              <Row>
              <Menu command="slide.new" label="Створити слайд" icon="＋">
                {(close) =>
                  LAYOUTS.map((l) => (
                    <button type="button" key={l} role="menuitem" className="esl-menu-item" data-command={`slide.new:${l}`} onClick={() => { a.newSlide(l); close() }}>
                      <LayoutIcon layout={l} /> {LAYOUT_NAMES[l]}
                    </button>
                  ))
                }
              </Menu>
              </Row>
              <Row>
              <Menu command="slide.layout" label="Макет" icon="▤">
                {(close) =>
                  LAYOUTS.map((l) => (
                    <button type="button" key={l} role="menuitemradio" aria-checked={slide.layout === l} className="esl-menu-item" data-command={`slide.layout:${l}`} onClick={() => { a.setLayout(l); close() }}>
                      <LayoutIcon layout={l} /> {LAYOUT_NAMES[l]}
                    </button>
                  ))
                }
              </Menu>
              <Btn command="slide.duplicate" label="Дублювати слайд" icon="⧉" onClick={a.duplicateSlide} />
              <Btn command="slide.delete" label="Видалити слайд" icon="🗑" onClick={a.deleteSlide} />
              </Row>
            </Group>
            <Group title="Шрифт" rows>
              <Row>
              <select className="esl-select" aria-label="Шрифт" data-command="format.font" disabled={!style} value={style?.font ?? "Arial"} onChange={(e) => a.format({ font: FONTS.find((f) => f === e.target.value) ?? "Arial" })}>
                {FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
              <select className="esl-select is-narrow" aria-label="Розмір шрифту" data-command="format.size" disabled={!style} value={style?.size ?? 28} onChange={(e) => a.format({ size: Number(e.target.value) })}>
                {[...new Set([...SIZES, style?.size ?? 28])].sort((x, y) => x - y).map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <Btn command="format.grow" label="Збільшити шрифт (Ctrl+])" icon={<span>A<sup>+</sup></span>} disabled={!style} onClick={() => a.growFont(1)} />
              <Btn command="format.shrink" label="Зменшити шрифт (Ctrl+[)" icon={<span>A<sup>−</sup></span>} disabled={!style} onClick={() => a.growFont(-1)} />
              <Btn command="format.clear" label="Очистити форматування" icon={<span>A<sub>✕</sub></span>} disabled={!style} onClick={a.clearFormat} />
              </Row>
              <Row>
              <Btn command="format.bold" label="Жирний (Ctrl+B)" icon={<b>Ж</b>} disabled={!style} pressed={style?.bold ?? false} onClick={() => a.format({ bold: !style?.bold })} />
              <Btn command="format.italic" label="Курсив (Ctrl+I)" icon={<i>К</i>} disabled={!style} pressed={style?.italic ?? false} onClick={() => a.format({ italic: !style?.italic })} />
              <Btn command="format.underline" label="Підкреслений (Ctrl+U)" icon={<u>П</u>} disabled={!style} pressed={style?.underline ?? false} onClick={() => a.format({ underline: !style?.underline })} />
              <Btn command="format.strike" label="Закреслений" icon={<s>abc</s>} disabled={!style} pressed={style?.strike ?? false} onClick={() => a.format({ strike: !style?.strike })} />
              <Btn command="format.superscript" label="Надрядковий знак (Ctrl+Shift+=)" icon={<span>x<sup>2</sup></span>} disabled={!style} pressed={style?.script === "super"} onClick={() => a.format({ script: style?.script === "super" ? null : "super" })} />
              <Btn command="format.subscript" label="Підрядковий знак (Ctrl+=)" icon={<span>x<sub>2</sub></span>} disabled={!style} pressed={style?.script === "sub"} onClick={() => a.format({ script: style?.script === "sub" ? null : "sub" })} />
              <Menu command="format.color" label="Колір тексту" icon={<span className="esl-color-a" style={{ borderColor: style?.color ?? "#1f2937" }}>А</span>} disabled={!style}>
                {(close) => <Swatches command="format.color" current={style?.color} onPick={(c) => { a.format({ color: c }); close() }} />}
              </Menu>
              </Row>
            </Group>
            <Group title="Абзац" rows>
              <Row>
              <Btn command="format.list:bullet" label="Маркери" icon="•≡" disabled={!style} pressed={style?.list === "bullet"} onClick={() => list("bullet")} />
              <Btn command="format.list:number" label="Нумерація" icon="1≡" disabled={!style} pressed={style?.list === "number"} onClick={() => list("number")} />
              <Menu command="format.lineSpacing" label="Міжрядковий інтервал" icon="↕≡" disabled={!style}>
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
              {(["left", "center", "right"] as const satisfies ReadonlyArray<Align>).map((al) => (
                <Btn key={al} command={`format.align:${al}`} label={{ left: "Ліворуч", center: "По центру", right: "Праворуч" }[al]} icon={{ left: "⯇≡", center: "≡", right: "≡⯈" }[al]} disabled={!style} pressed={style?.align === al} onClick={() => a.setStyle({ align: al })} />
              ))}
              </Row>
            </Group>
            <Group title="Креслення" rows>
              <Menu command="format.fill" label="Заливка" icon="🪣" disabled={!textual}>
                {(close) => (
                  <Swatches
                    command="format.fill"
                    current={textual?.fill}
                    onPick={(c) => { a.setFill(c); close() }}
                    {...(textual?.kind === "text" ? { onNone: () => { a.setFill(null); close() } } : {})}
                  />
                )}
              </Menu>
              <Menu command="format.stroke" label="Контур" icon="▢" disabled={selected?.kind !== "shape"}>
                {(close) => <Swatches command="format.stroke" current={selected?.kind === "shape" ? selected.stroke : undefined} onPick={(c) => { a.setStroke(c); close() }} />}
              </Menu>
            </Group>
            <Group title="Упорядкування" rows>
              <Row>
              <Btn command="arrange.front" label="На передній план" icon="⬒" disabled={!selected} onClick={() => a.arrange("front")} />
              <Btn command="arrange.back" label="На задній план" icon="⬓" disabled={!selected} onClick={() => a.arrange("back")} />
              <Btn command="element.delete" label="Видалити об'єкт (Delete)" icon="✕" disabled={!selected} onClick={a.deleteElement} />
              </Row>
              <Menu command="arrange.align" label="Вирівняти" icon="⊞" disabled={!selected}>
                {(close) =>
                  (Object.keys(ALIGN_NAMES) as SlideAlign[]).map((w) => (
                    <button type="button" key={w} role="menuitem" className="esl-menu-item" data-command={`arrange.align:${w}`} onClick={() => { a.alignToSlide(w); close() }}>
                      <span aria-hidden="true" className="esl-menu-icon">{ALIGN_ICONS[w]}</span> {ALIGN_NAMES[w]}
                    </button>
                  ))
                }
              </Menu>
            </Group>
          </>
        )}
        {tab === "insert" && (
          <>
            <Group title="Слайди">
              <Menu command="insert.slide" label="Створити слайд" icon="＋">
                {(close) =>
                  LAYOUTS.map((l) => (
                    <button type="button" key={l} role="menuitem" className="esl-menu-item" data-command={`insert.slide:${l}`} onClick={() => { a.newSlide(l); close() }}>
                      <LayoutIcon layout={l} /> {LAYOUT_NAMES[l]}
                    </button>
                  ))
                }
              </Menu>
            </Group>
            <Group title="Зображення">
              <Btn command="insert.upload" label="Моє фото" icon="📷" wide onClick={() => a.uploadPicture("element")} />
              <Menu command="insert.picture" label="Малюнок" icon="🖼">
                {(close) => (
                  <>
                    <button type="button" className="esl-menu-item" data-command="insert.picture:upload" onClick={() => { close(); a.uploadPicture("element") }}>
                      <span aria-hidden="true" className="esl-menu-icon">📷</span> З цього пристрою…
                    </button>
                    <PictureLibrary command="insert.picture" onPick={(id) => { a.insertPicture(id); close() }} />
                  </>
                )}
              </Menu>
            </Group>
            <Group title="Ілюстрації">
              <Menu command="insert.shape" label="Фігури" icon="△">
                {(close) => (
                  <div className="esl-grid">
                    {SHAPES.map((s) => (
                      <button type="button" key={s} className="esl-tile" data-command={`insert.shape:${s}`} title={SHAPE_NAMES[s]} aria-label={SHAPE_NAMES[s]} onClick={() => { a.insertShape(s); close() }}>
                        <span aria-hidden="true">{shapeIcon[s]}</span>
                      </button>
                    ))}
                  </div>
                )}
              </Menu>
            </Group>
            <Group title="Текст">
              <Btn command="insert.text" label="Напис" icon="🅰" wide onClick={a.insertText} />
            </Group>
            <Group title="Посилання">
              <Menu command="insert.link" label="Посилання" icon="🔗" disabled={!selected}>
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
              <Menu command="design.background" label="Колір тла" icon={<span className="esl-color-chip" style={{ background: slide.background }} />}>
                {(close) => <Swatches command="design.background" current={slide.background} onPick={(c) => { a.setBackground(c); close() }} />}
              </Menu>
              <Menu command="design.backgroundImage" label="Малюнок тла" icon="🏞">
                {(close) => (
                  <>
                    <button type="button" className="esl-menu-item" data-command="design.backgroundImage:upload" onClick={() => { close(); a.uploadPicture("background") }}>
                      <span aria-hidden="true" className="esl-menu-icon">📷</span> Моє фото з цього пристрою…
                    </button>
                    {slide.backgroundImage !== undefined && (
                      <button type="button" className="esl-menu-item" data-command="design.backgroundImage:none" onClick={() => { a.setBackgroundImage(null); close() }}>
                        <span aria-hidden="true" className="esl-menu-icon">✕</span> Прибрати малюнок тла
                      </button>
                    )}
                    <PictureLibrary command="design.backgroundImage" onPick={(id) => { a.setBackgroundImage(id); close() }} />
                  </>
                )}
              </Menu>
              <Btn command="design.background.all" label="Застосувати до всіх" icon="⤓" wide onClick={a.backgroundToAll} />
            </Group>
          </>
        )}
        {tab === "transitions" && (
          <Group title="Перехід до цього слайда">
            {TRANSITIONS.map((t) => (
              <Btn key={t} command={`transition:${t}`} label={TRANSITION_NAMES[t]} icon={{ none: "∅", fade: "◐", push: "⇠", wipe: "▥", zoom: "⤢" }[t]} wide pressed={slide.transition.effect === t} onClick={() => a.setTransition(t)} />
            ))}
            <Btn command="transition.all" label="Застосувати до всіх" icon="⤓" wide onClick={a.transitionToAll} />
          </Group>
        )}
        {tab === "animations" && (
          <>
            {(Object.keys(EFFECTS) as EffectGroup[]).map((g) => (
              <Group key={g} title={GROUP_NAMES[g]}>
                {EFFECTS[g].map((ef: Effect) => (
                  <Btn key={ef} command={`animation:${g}:${ef}`} label={EFFECT_NAMES[ef]} icon={{ entrance: "★", emphasis: "✶", exit: "☆" }[g]} wide disabled={!selected} pressed={selected?.animation?.effect === ef} onClick={() => a.setAnimation(g, ef)} />
                ))}
              </Group>
            ))}
            <Group title="Час">
              <select className="esl-select" aria-label="Початок анімації" data-command="animation.start" disabled={!selected?.animation} value={selected?.animation?.start ?? "click"} onChange={(e) => a.setAnimationStart(e.target.value === "with" ? "with" : e.target.value === "after" ? "after" : "click")}>
                <option value="click">За клацанням</option>
                <option value="with">Разом з попереднім</option>
                <option value="after">Після попереднього</option>
              </select>
              <Btn command="animation.remove" label="Прибрати анімацію" icon="✕" wide disabled={!selected?.animation} onClick={a.removeAnimation} />
            </Group>
            {!selected && <p className="esl-tip">Спершу клацни об'єкт на слайді.</p>}
          </>
        )}
        {tab === "show" && (
          <>
            <Group title="Почати показ">
              <Btn command="show.start" label="З початку (F5)" icon="▶" wide onClick={a.showFromStart} />
              <Btn command="show.current" label="З поточного слайда (Shift+F5)" icon="⏵" wide onClick={a.showFromCurrent} />
            </Group>
            <Group title="Налаштування">
              <Btn command="slide.hide" label="Приховати слайд" icon="🙈" wide pressed={slide.hidden} onClick={a.toggleHidden} />
            </Group>
          </>
        )}
      </div>
    </div>
  )
}
