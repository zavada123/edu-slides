/**
 * Draws the objects of one slide with Konva. Text goes to canvas as plain strings, so nothing a student types can
 * become markup. Used by the editor, the thumbnails and the show.
 */
import type Konva from "konva"
import { useMemo } from "react"
import { Ellipse, Group, Image as KImage, Line, Rect, Shape } from "react-konva"
import { type ImageElement, type ShapeElement, type Slide, SLIDE_HEIGHT, SLIDE_WIDTH, type SlideElement, type TextElement } from "../core/model.ts"
import { libraryPicture } from "../core/library.ts"
import { type ResolveAsset, useAssetImage } from "./pictures.ts"
import { drawText, layoutBox, useFontsVersion } from "./textDraw.ts"

const PLACEHOLDER: Readonly<Record<TextElement["role"], string>> = {
  title: "Клацніть двічі, щоб додати заголовок",
  body: "Клацніть двічі, щоб додати текст",
  caption: "Клацніть двічі, щоб додати напис"
}

/** Points of a polygon that fills a w×h box. */
const polygon = (shape: ShapeElement["shape"], w: number, h: number): ReadonlyArray<number> => {
  switch (shape) {
    case "triangle":
      return [w / 2, 0, w, h, 0, h]
    case "arrow":
      return [0, h * 0.3, w * 0.62, h * 0.3, w * 0.62, 0, w, h / 2, w * 0.62, h, w * 0.62, h * 0.7, 0, h * 0.7]
    case "callout":
      return [0, 0, w, 0, w, h * 0.72, w * 0.45, h * 0.72, w * 0.2, h, w * 0.25, h * 0.72, 0, h * 0.72]
    case "hexagon":
      return [w * 0.25, 0, w * 0.75, 0, w, h / 2, w * 0.75, h, w * 0.25, h, 0, h / 2]
    case "heart": {
      const pts: number[] = []
      for (let i = 0; i < 48; i++) {
        const t = (i / 48) * Math.PI * 2
        const x = 16 * Math.sin(t) ** 3
        const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
        pts.push(w / 2 + (x / 34) * w, h * 0.42 - (y / 30) * h)
      }
      return pts
    }
    case "star": {
      const pts: number[] = []
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 0.5 : 0.2
        const a = -Math.PI / 2 + (i * Math.PI) / 5
        pts.push(w / 2 + Math.cos(a) * r * w, h * 0.53 + Math.sin(a) * r * h * 1.05)
      }
      return pts
    }
    default:
      return []
  }
}

const TextBody = ({ el, text, editing, empty }: { readonly el: TextElement | ShapeElement; readonly text: string; readonly editing: boolean; readonly empty?: boolean }) => {
  const middle = el.kind === "shape" || (el.kind === "text" && el.role === "title")
  const fontsReady = useFontsVersion()
  const layout = useMemo(
    () => layoutBox(empty ? { text, style: { ...el.style, list: "none" } } : { text: el.text, style: el.style, ...(el.runs ? { runs: el.runs } : {}) }, el.width, el.height, middle),
    [el.text, el.style, el.runs, el.width, el.height, middle, empty, text, fontsReady]
  )
  if (editing) return null
  return <Shape sceneFunc={drawText(layout, empty ? "#9ca3af" : undefined)} listening={false} perfectDrawEnabled={false} />
}

const TextNode = ({ el, editor, editing }: { readonly el: TextElement; readonly editor: boolean; readonly editing: boolean }) => {
  const empty = el.text.trim() === ""
  if (empty && !editor) return null
  return (
    <>
      <Rect
        width={el.width}
        height={el.height}
        {...(el.fill ? { fill: el.fill } : { fill: "rgba(0,0,0,0.001)" })}
        {...(empty && editor ? { stroke: "#9ca3af", dash: [6, 4], strokeWidth: 1.5, strokeScaleEnabled: false } : {})}
      />
      <TextBody el={empty && editor ? { ...el, style: { ...el.style, size: Math.min(el.style.size, 28), bold: false } } : el} text={empty ? PLACEHOLDER[el.role] : el.text} editing={editing} empty={empty} />
    </>
  )
}

const ShapeNode = ({ el, editing }: { readonly el: ShapeElement; readonly editing: boolean }) => {
  const common = { fill: el.fill, stroke: el.stroke, strokeWidth: 3 }
  return (
    <>
      {el.shape === "rect" && <Rect width={el.width} height={el.height} {...common} />}
      {el.shape === "roundRect" && <Rect width={el.width} height={el.height} cornerRadius={Math.min(el.width, el.height) * 0.18} {...common} />}
      {el.shape === "ellipse" && <Ellipse x={el.width / 2} y={el.height / 2} radiusX={el.width / 2} radiusY={el.height / 2} {...common} />}
      {(el.shape === "triangle" || el.shape === "arrow" || el.shape === "callout" || el.shape === "star" || el.shape === "hexagon" || el.shape === "heart") && (
        <Line points={[...polygon(el.shape, el.width, el.height)]} closed {...common} lineJoin="round" />
      )}
      {el.shape === "line" && (
        <>
          {/* A wide invisible band, so a thin line is easy to click and drag. */}
          <Rect width={el.width} height={el.height} fill="rgba(0,0,0,0.001)" />
          <Line points={[0, el.height / 2, el.width, el.height / 2]} stroke={el.stroke} strokeWidth={4} lineCap="round" />
        </>
      )}
      {el.text !== "" && el.shape !== "line" && <TextBody el={el.shape === "callout" ? { ...el, height: el.height * 0.72 } : el} text={el.text} editing={editing} />}
    </>
  )
}

const ImageNode = ({ el, resolve }: { readonly el: ImageElement; readonly resolve: ResolveAsset | undefined }) => {
  const image = useAssetImage(el.asset, resolve)
  return image ? <KImage image={image} width={el.width} height={el.height} /> : <Rect width={el.width} height={el.height} fill="#e5e7eb" />
}

/** A background picture fills the slide and keeps its proportions: the parts outside the slide are cut off. */
const BackgroundImage = ({ asset, resolve }: { readonly asset: string; readonly resolve: ResolveAsset | undefined }) => {
  const image = useAssetImage(asset, resolve)
  // A drawing of the library knows its proportions; an SVG without a size reports 300×150 in some browsers.
  const ratio = libraryPicture(asset)?.ratio ?? (image && image.height > 0 ? image.width / image.height : 0)
  if (!image || !(ratio > 0)) return null
  const width = Math.max(SLIDE_WIDTH, SLIDE_HEIGHT * ratio)
  const height = width / ratio
  return (
    <Group clipX={0} clipY={0} clipWidth={SLIDE_WIDTH} clipHeight={SLIDE_HEIGHT} listening={false}>
      <KImage image={image} x={(SLIDE_WIDTH - width) / 2} y={(SLIDE_HEIGHT - height) / 2} width={width} height={height} listening={false} />
    </Group>
  )
}

export interface ElementHandlers {
  readonly onSelect?: (id: string) => void
  readonly onEdit?: (id: string) => void
  readonly onMoved?: (id: string, x: number, y: number) => void
  readonly onLinkClick?: (el: SlideElement) => void
}

interface Props extends ElementHandlers {
  readonly slide: Slide
  /** Editor mode: draggable objects and dashed empty placeholders. */
  readonly editor?: boolean
  readonly editingId?: string | null
  readonly resolveAsset?: ResolveAsset | undefined
  /** Konva nodes by element id, for the transformer and the show's animations. */
  readonly nodeRef?: (id: string, node: Konva.Group | null) => void
  /** Show mode: ids of trigger objects, which take a click as links do. */
  readonly triggers?: ReadonlySet<string>
}

export const SlideElements = ({ slide, editor = false, editingId = null, resolveAsset, nodeRef, onSelect, onEdit, onMoved, onLinkClick, triggers }: Props) => (
  <>
    <Rect width={SLIDE_WIDTH} height={SLIDE_HEIGHT} fill={slide.background} listening={editor} onMouseDown={() => onSelect?.("")} onTap={() => onSelect?.("")} />
    {slide.backgroundImage !== undefined && <BackgroundImage asset={slide.backgroundImage} resolve={resolveAsset} />}
    {slide.elements.map((el) => {
      const clickable = !editor && (el.link !== undefined || triggers?.has(el.id) === true)
      return (
      <Group
        key={el.id}
        id={el.id}
        ref={(node) => nodeRef?.(el.id, node)}
        x={el.x}
        y={el.y}
        rotation={el.rotation}
        draggable={editor && editingId !== el.id}
        listening={editor || clickable}
        onMouseDown={() => onSelect?.(el.id)}
        onTap={() => onSelect?.(el.id)}
        onDblClick={() => (el.kind === "text" || el.kind === "shape") && onEdit?.(el.id)}
        onDblTap={() => (el.kind === "text" || el.kind === "shape") && onEdit?.(el.id)}
        onDragEnd={(e) => onMoved?.(el.id, Math.round(e.target.x()), Math.round(e.target.y()))}
        onClick={() => onLinkClick?.(el)}
        {...(clickable ? { onMouseEnter: (e: Konva.KonvaEventObject<MouseEvent>) => setCursor(e, "pointer"), onMouseLeave: (e: Konva.KonvaEventObject<MouseEvent>) => setCursor(e, "") } : {})}
      >
        {el.kind === "text" && <TextNode el={el} editor={editor} editing={editingId === el.id} />}
        {el.kind === "shape" && <ShapeNode el={el} editing={editingId === el.id} />}
        {el.kind === "image" && <ImageNode el={el} resolve={resolveAsset} />}
      </Group>
      )
    })}
  </>
)

const setCursor = (e: Konva.KonvaEventObject<MouseEvent>, cursor: string) => {
  const stage = e.target.getStage()
  if (stage) stage.container().style.cursor = cursor
}
