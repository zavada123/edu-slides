import type { Slide, SlideElement } from "./model.ts";
export interface StepItem {
    readonly el: SlideElement;
    /** Seconds after the click. */
    readonly delay: number;
}
/** Groups a slide's animations into clicks: «За клацанням» starts a new click, «Разом» and «Після» join the last one. */
export declare const animationSteps: (slide: Slide) => ReadonlyArray<ReadonlyArray<StepItem>>;
