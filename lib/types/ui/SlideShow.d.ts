import type { Deck } from "../core/model.ts";
import { animationSteps } from "../core/steps.ts";
import type { ResolveAsset } from "./pictures.ts";
export { animationSteps };
interface Props {
    readonly deck: Deck;
    readonly startAt: number;
    readonly resolveAsset: ResolveAsset | undefined;
    readonly onClose: () => void;
}
/** The slide show over the whole screen: clicks, arrows, space and Enter go on, Esc ends it. */
export declare const SlideShow: ({ deck, startAt, resolveAsset, onClose }: Props) => import("react").JSX.Element;
