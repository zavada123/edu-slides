import type { Slide, SlideElement } from "./model.ts";
export interface StepItem {
    readonly el: SlideElement;
    /** Seconds after the click. */
    readonly delay: number;
}
/** The clicks of a slide in its order. Effects with a trigger wait for their object and are not here. */
export declare const animationSteps: (slide: Slide) => ReadonlyArray<ReadonlyArray<StepItem>>;
/**
 * The clicks on one trigger object, as PowerPoint's interactive sequence: each click on the object plays the next
 * group of its effects («Разом» and «Після» join the group before them).
 */
export declare const triggerSteps: (slide: Slide, triggerId: string) => ReadonlyArray<ReadonlyArray<StepItem>>;
/** Ids of the objects of a slide that trigger effects, in the order of the slide. */
export declare const triggerIds: (slide: Slide) => ReadonlyArray<string>;
