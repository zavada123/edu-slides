import type { Deck } from "../core/model.ts";
import { type ResolveAsset } from "./pictures.ts";
/** Builds the .pptx file. `missing` counts the pictures that could not be read (the file goes without them). */
export declare const buildPptx: (deck: Deck, resolve: ResolveAsset | undefined) => Promise<{
    readonly file: Blob;
    readonly missing: number;
}>;
