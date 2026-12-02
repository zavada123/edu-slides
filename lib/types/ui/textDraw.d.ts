/**
 * Draws the text of a box on the canvas: each piece of `layoutText` with its own font, colour and lines. Text goes to
 * the canvas as strings, so nothing a student types can become markup.
 */
import type Konva from "konva";
import { type Formatted, type Measure, type TextLayout } from "../core/richText.ts";
/** Width of a text in a font, by the browser; cached, because a slide is drawn many times while it is edited. */
export declare const measureText: Measure;
/** Fonts load after the first drawing: the widths measured with a fallback font must go. */
export declare const forgetWidths: () => void;
export declare const layoutBox: (f: Formatted, width: number, height: number, middle: boolean) => TextLayout;
/** The scene function of a Konva shape that draws a laid-out text. */
export declare const drawText: (layout: TextLayout, colour?: string) => (ctx: Konva.Context) => void;
/** Grows when the page has loaded a font, so the text is laid out again with its real widths. */
export declare const useFontsVersion: () => number;
