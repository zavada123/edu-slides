import { type Color, type Deck, type Layout, type ShapeKind, type Slide } from "./model.ts";
export interface PictureSpec {
    readonly asset: string;
    readonly x: number;
    readonly y: number;
    /** Height; the width follows the drawing's proportions. Default 200. */
    readonly height?: number;
    /** The name in the selection pane; the library name by default. */
    readonly name?: string;
    /** Degrees about the top-left corner, as the editor turns objects. Default 0. */
    readonly rotation?: number;
}
/** A caption the student did not add: a menu item, a quiz answer. */
export interface TextSpec {
    readonly text: string;
    readonly x: number;
    readonly y: number;
    readonly width: number;
    /** Default 50. */
    readonly height?: number;
    /** Default «Напис N». */
    readonly name?: string;
    /** Points, default 28. */
    readonly size?: number;
    readonly color?: Color;
    readonly fill?: Color;
}
export interface ShapeSpec {
    readonly shape: ShapeKind;
    readonly text: string;
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly name?: string;
    readonly fill?: Color;
}
export interface SlideSpec {
    readonly layout: Layout;
    readonly title?: string;
    /** Text of the body (or subtitle) placeholder. */
    readonly body?: string;
    readonly background?: Color;
    readonly pictures?: ReadonlyArray<PictureSpec>;
    readonly texts?: ReadonlyArray<TextSpec>;
    readonly shapes?: ReadonlyArray<ShapeSpec>;
}
export declare const buildSlide: (spec: SlideSpec, index: number) => Slide;
/** An empty list gives one title slide. */
export declare const buildDeck: (specs: ReadonlyArray<SlideSpec>) => Deck;
