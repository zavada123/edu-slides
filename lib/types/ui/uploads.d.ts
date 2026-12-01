/** Types a student may add. SVG is refused: it can carry scripts and links. */
export declare const PICTURE_TYPES: readonly ["image/png", "image/jpeg", "image/webp", "image/gif", "image/bmp"];
/** A larger file is refused before it is read. */
export declare const MAX_FILE_BYTES: number;
/** The longer side of a stored picture: enough for a full-screen show, small enough for the browser storage. */
export declare const MAX_SIDE = 1920;
export interface StoredPicture {
    readonly asset: string;
    /** Width / height. */
    readonly ratio: number;
}
export type UploadResult = {
    readonly ok: true;
    readonly picture: StoredPicture;
} | {
    readonly ok: false;
    readonly message: string;
};
/** Checks, draws again and keeps a picture of the student. The message is for the student, in Ukrainian. */
export declare const storePicture: (file: Blob, asset?: string) => Promise<UploadResult>;
/** The address of a stored picture, once this page has read it. */
export declare const storedPictureUrl: (asset: string) => string | undefined;
/** The stored picture as a file, to save it with the deck. */
export declare const storedPictureBlob: (asset: string) => Promise<Blob | undefined>;
/** The address of a stored picture; reads it from the browser storage the first time. `undefined` while it loads. */
export declare const useStoredPicture: (asset: string | undefined) => string | undefined;
