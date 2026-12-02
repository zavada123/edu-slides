import type Konva from "konva";
import { type Slide, type SlideElement } from "../core/model.ts";
import type { ResolveAsset } from "./pictures.ts";
import type { CharStyle, Formatted } from "../core/richText.ts";
import { type EditorHandle } from "./RichTextEditor.tsx";
interface Props {
    readonly slide: Slide;
    readonly selectedId: string | null;
    readonly editingId: string | null;
    readonly resolveAsset: ResolveAsset | undefined;
    readonly onSelect: (id: string | null) => void;
    readonly onEdit: (id: string | null) => void;
    readonly onChange: (id: string, patch: Partial<SlideElement>) => void;
    /** The text, style and runs of a box after typing. */
    readonly onFormatted: (id: string, f: Formatted) => void;
    /** The box being typed in, for the format buttons of the ribbon. */
    readonly editorRef: React.RefObject<EditorHandle | null>;
    readonly onFormatState: (s: CharStyle) => void;
    /** A picture file dropped on the slide from the device. */
    readonly onDropFile: (file: File) => void;
    /** The Konva stage, to save the slide as a picture. */
    readonly stageRef: React.RefObject<Konva.Stage | null>;
    /** The transformer, hidden while the slide is saved as a picture. */
    readonly transformerRef: React.RefObject<Konva.Transformer | null>;
}
/** The slide being edited: drag, resize and rotate objects, double-click to type. */
export declare const SlideCanvas: ({ slide, selectedId, editingId, resolveAsset, onSelect, onEdit, onChange, onFormatted, editorRef, onFormatState, onDropFile, stageRef, transformerRef: transformer }: Props) => import("react").JSX.Element;
export {};
