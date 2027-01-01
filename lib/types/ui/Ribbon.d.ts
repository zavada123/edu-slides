import { type AnimationStart, type Deck, type Effect, type EffectGroup, type Layout, type ShapeKind, type Slide, type SlideElement, type TextStyle, type Theme, type TransitionEffect } from "../core/model.ts";
import { type SlideAlign } from "../core/ops.ts";
import type { CharStyle, Format } from "../core/richText.ts";
export type Tab = "file" | "home" | "insert" | "design" | "transitions" | "animations" | "show";
/** Where a picture from the device goes: on the slide as an object, or under everything as the background. */
export type UploadTarget = "element" | "background";
export interface RibbonActions {
    readonly undo: () => void;
    readonly redo: () => void;
    readonly canUndo: boolean;
    readonly canRedo: boolean;
    readonly newSlide: (layout: Layout) => void;
    readonly duplicateSlide: () => void;
    readonly deleteSlide: () => void;
    readonly setLayout: (layout: Layout) => void;
    /** Paragraph formatting of the box: alignment, list, line spacing. */
    readonly setStyle: (patch: Partial<Pick<TextStyle, "align" | "list" | "lineSpacing">>) => void;
    /** Character formatting: the selected letters while typing, the whole text of a selected box otherwise. */
    readonly format: (f: Format) => void;
    readonly clearFormat: () => void;
    readonly growFont: (step: 1 | -1) => void;
    readonly setFill: (color: string | null) => void;
    readonly setStroke: (color: string) => void;
    readonly arrange: (where: "front" | "back") => void;
    readonly alignToSlide: (where: SlideAlign) => void;
    readonly copy: () => void;
    readonly cut: () => void;
    readonly paste: () => void;
    readonly canPaste: boolean;
    readonly duplicateElement: () => void;
    readonly deleteElement: () => void;
    readonly insertText: () => void;
    readonly insertShape: (shape: ShapeKind) => void;
    readonly insertPicture: (asset: string) => void;
    readonly uploadPicture: (target: UploadTarget) => void;
    readonly setLink: (link: {
        readonly slide: string;
    } | {
        readonly url: string;
    } | null) => void;
    readonly setBackground: (color: string) => void;
    readonly setBackgroundImage: (asset: string | null) => void;
    readonly backgroundToAll: () => void;
    readonly applyTheme: (theme: Theme) => void;
    readonly setTransition: (effect: TransitionEffect) => void;
    readonly transitionToAll: () => void;
    readonly setAnimation: (group: EffectGroup, effect: Effect) => void;
    readonly setAnimationStart: (start: AnimationStart) => void;
    readonly removeAnimation: () => void;
    /** «Тригер»: the object whose click starts the effect of the selected object; `null` for the order of clicks. */
    readonly setTrigger: (trigger: string | null) => void;
    readonly selectElement: (id: string) => void;
    readonly renameElement: (id: string, name: string) => void;
    readonly toggleHidden: () => void;
    readonly showFromStart: () => void;
    readonly showFromCurrent: () => void;
    readonly newDeck: () => void;
    readonly openFile: () => void;
    readonly saveFile: () => void;
    readonly savePicture: () => void;
    readonly savePptx: () => void;
}
interface Props {
    readonly tab: Tab;
    readonly onTab: (tab: Tab) => void;
    readonly deck: Deck;
    readonly slide: Slide;
    readonly selected: SlideElement | undefined;
    /** The character formatting to show: of the selected letters while typing, of the whole box otherwise. */
    readonly format: CharStyle | undefined;
    readonly actions: RibbonActions;
    /** Shows the «Файл» tab: a new deck, open and save a file. */
    readonly files: boolean;
    readonly full: boolean;
    readonly onToggleFull: () => void;
}
export declare const Ribbon: ({ tab, onTab, deck, slide, selected, format: style, actions: a, files, full, onToggleFull }: Props) => import("react").JSX.Element;
export {};
