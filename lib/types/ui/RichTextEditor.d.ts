import { type SlideElement, type TextStyle } from "../core/model.ts";
import { type CharStyle, type Format, type Formatted } from "../core/richText.ts";
export interface EditorHandle {
    /** Formats the selected letters, or the next letters typed when nothing is selected. */
    readonly format: (f: Format) => void;
    /** Alignment, list and line spacing of the box. */
    readonly paragraph: (patch: Partial<Pick<TextStyle, "align" | "list" | "lineSpacing">>) => void;
}
type TextBox = Extract<SlideElement, {
    kind: "text" | "shape";
}>;
interface Props {
    readonly el: TextBox;
    readonly scale: number;
    readonly onCommit: (f: Formatted) => void;
    readonly onClose: () => void;
    /** The formatting of the selection, for the ribbon. */
    readonly onFormatState: (s: CharStyle) => void;
    /** Titles and shapes keep their text in the middle of the box, as on the slide. */
    readonly middle: boolean;
}
export declare const RichTextEditor: import("react").ForwardRefExoticComponent<Props & import("react").RefAttributes<EditorHandle>>;
export {};
