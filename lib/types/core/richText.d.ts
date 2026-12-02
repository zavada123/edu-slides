/**
 * Words with their own formatting inside one text box, as in PowerPoint: a box has a style, and its text may be cut
 * into runs that change some of it (bold, a colour, a size). Plain data only: the runs hold strings, never markup.
 *
 * The box style stays the formatting of the whole text: a change that covers every character moves to the box style
 * (`settle`), so the checks of a task («the title is bold») read the box as before.
 */
import { type RunKey, type RunStyle, type Script, type TextRun, type TextStyle } from "./model.ts";
/** The text of a box and its runs. */
export interface Formatted {
    readonly text: string;
    readonly style: TextStyle;
    readonly runs?: ReadonlyArray<TextRun>;
}
/** What a format command changes: a value sets it, `null` takes it back to the box style. */
export type RunPatch = {
    readonly [K in RunKey]?: RunStyle[K] | null;
};
/** The formatting of one character: the box style with the run on top. */
export type CharStyle = TextStyle & {
    readonly script: Script | "none";
};
/** The runs of a box; one run with no changes when it has none or they do not match the text. */
export declare const runsOf: (f: {
    readonly text: string;
    readonly runs?: ReadonlyArray<TextRun>;
}) => ReadonlyArray<TextRun>;
export declare const charStyle: (box: TextStyle, run: RunStyle) => CharStyle;
export declare const sameStyle: (a: RunStyle, b: RunStyle) => boolean;
/** Joins neighbours of the same style and drops empty runs. */
export declare const normalize: (runs: ReadonlyArray<TextRun>) => ReadonlyArray<TextRun>;
/**
 * The box after an edit: a value that every run with text shares moves to the box style, a run value equal to the
 * box style is dropped, and the runs go away when nothing is left in them.
 */
export declare const settle: (text: string, style: TextStyle, runs: ReadonlyArray<TextRun>) => Formatted;
/** A patch for every run, or one that depends on the formatting of the run (Ctrl+] makes each size larger). */
export type Format = RunPatch | ((s: CharStyle) => RunPatch);
/** Formats the characters from `start` to `end` and gives the box back settled. An empty box takes it as its style. */
export declare const formatRange: (f: Formatted, start: number, end: number, format: Format) => Formatted;
/** Formats the whole text: the box buttons when the box is selected, not typed in. */
export declare const formatAll: (f: Formatted, format: Format) => Formatted;
/** Puts `insert` in place of the characters from `start` to `end`, with the run style `style`. */
export declare const replaceRange: (f: Formatted, start: number, end: number, insert: string, style: RunStyle) => Formatted;
/** The run style of the character before `at` (the one typing continues), or after it at the start. */
export declare const runStyleAt: (f: Formatted, at: number) => RunStyle;
/**
 * The formatting shown on the ribbon for the characters from `start` to `end`: a key that the characters do not
 * share shows the first one (bold, italic and the rest are «on» only when every character has them).
 */
export declare const rangeStyle: (f: Formatted, start: number, end: number) => CharStyle;
/** Keeps the runs that fit the text and the limits; used by the parser. */
export declare const checkedRuns: (text: string, runs: ReadonlyArray<TextRun>, max: number) => ReadonlyArray<TextRun> | undefined;
/** Width of a text in a CSS font, in model units. */
export type Measure = (text: string, font: string) => number;
/** The inner margin of a text box, as in the trainer before (Konva `padding`). */
export declare const TEXT_MARGIN = 8;
/** A raised or lowered letter is this part of the size. */
export declare const SCRIPT_SCALE = 0.6;
export interface Piece {
    readonly text: string;
    /** Left end and baseline, in the box. */
    readonly x: number;
    readonly y: number;
    readonly width: number;
    /** The size the letters are drawn at (smaller for x² and H₂O). */
    readonly size: number;
    readonly style: CharStyle;
}
export interface TextLayout {
    readonly pieces: ReadonlyArray<Piece>;
    readonly height: number;
}
export declare const cssFont: (s: CharStyle, size: number) => string;
export declare const drawnSize: (s: CharStyle) => number;
/**
 * Places the text of a box of `width`×`height`: lines wrap at word ends, align left, centre or right, and the block
 * sits at the top or in the middle (`middle`). Text that does not fit goes on below, as in PowerPoint.
 */
export declare const layoutText: (f: Formatted, width: number, height: number, middle: boolean, measure: Measure) => TextLayout;
/** The run style of the next letters typed after a format command with nothing selected. */
export declare const pendingStyle: (box: TextStyle, run: RunStyle, format: Format) => RunStyle;
