import type { Deck } from "../core/model.ts";
export declare const FILE_FORMAT = "edu-slides";
export declare const FILE_VERSION = 1;
/** A larger file is refused before it is read: 40 slides of photos fit well under it. */
export declare const MAX_DECK_FILE_BYTES: number;
export type OpenResult = {
    readonly ok: true;
    readonly deck: Deck;
    readonly missing: number;
} | {
    readonly ok: false;
    readonly message: string;
};
/** Ids of the pictures the student added that the deck uses, as objects or as backgrounds. */
export declare const uploadedAssets: (deck: Deck) => ReadonlyArray<string>;
/** A file name from the title of the first slide, without characters that file systems refuse. */
export declare const deckFileName: (deck: Deck, extension: string) => string;
/** Gives the browser a file to save. */
export declare const download: (href: string, name: string) => void;
export declare const saveDeckFile: (deck: Deck) => Promise<void>;
export declare const openDeckFile: (file: File) => Promise<OpenResult>;
