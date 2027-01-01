/**
 * Transitions and animations for the PowerPoint file. pptxgenjs writes neither, so the export adds two parts to the XML
 * of each slide: `<p:transition>` and `<p:timing>` (ECMA-376, part 1, §19.3 and §19.5). The effects use the preset
 * numbers of PowerPoint, so its «Анімація» pane shows them by name and the student can change them there.
 */
import type { Animation, Transition } from "./model.ts";
/** An animated object of a slide: its shape id in the slide XML and its place in the clicks of the show. */
export interface MotionItem {
    readonly spid: number;
    readonly animation: Animation;
    /** Seconds after the click. */
    readonly delay: number;
    /** A text box or a shape (not a picture): PowerPoint lists it in the build list. */
    readonly hasText: boolean;
}
/** `<p:transition>`, with the exact duration for PowerPoint 2010 and later; empty for a slide without a transition. */
export declare const transitionXml: (t: Transition) => string;
/** The effects of one trigger object: PowerPoint plays them on a click on that shape (an interactive sequence). */
export interface TriggerMotion {
    readonly spid: number;
    readonly steps: ReadonlyArray<ReadonlyArray<MotionItem>>;
}
/** `<p:timing>` for the clicks of one slide and its triggers; empty for a slide without animations. */
export declare const timingXml: (steps: ReadonlyArray<ReadonlyArray<MotionItem>>, triggers?: ReadonlyArray<TriggerMotion>) => string;
/** Puts the transition and the timing at the end of a slide's XML, where the schema wants them (after `p:clrMapOvr`). */
export declare const withMotion: (slideXml: string, transition: string, timing: string) => string;
