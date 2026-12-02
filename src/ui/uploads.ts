/**
 * Pictures a student adds from the device: a photo file, a picture pasted from the clipboard or dropped on the slide.
 *
 * The deck keeps only the id (`upload:<uuid>`), never the picture or its address. The picture itself is drawn again
 * on a canvas (so only pixels stay: no SVG, no scripts, no photo location data), made smaller when it is large and kept
 * in this browser (IndexedDB). A site that stores files on its server can serve them through `resolveAsset` instead.
 */
import { useEffect, useState } from "react"

/** Types a student may add. SVG is refused: it can carry scripts and links. */
export const PICTURE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/bmp"] as const

/** A larger file is refused before it is read. */
export const MAX_FILE_BYTES = 20 * 1024 * 1024
/** The longer side of a stored picture: enough for a full-screen show, small enough for the browser storage. */
export const MAX_SIDE = 1920

const DB_NAME = "edu-slides"
const STORE = "pictures"

export interface StoredPicture {
  readonly asset: string
  /** Width / height. */
  readonly ratio: number
}

export type UploadResult = { readonly ok: true; readonly picture: StoredPicture } | { readonly ok: false; readonly message: string }

/** Object URLs of the pictures this page already read, by asset id. */
const urls = new Map<string, string>()
const listeners = new Set<() => void>()

let dbPromise: Promise<IDBDatabase> | null = null

const openDb = (): Promise<IDBDatabase> => {
  dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("no IndexedDB"))
      return
    }
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error("IndexedDB"))
  }).catch((e: unknown) => {
    dbPromise = null
    throw e
  })
  return dbPromise
}

const putBlob = async (asset: string, blob: Blob): Promise<void> => {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite")
    tx.objectStore(STORE).put(blob, asset)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error("IndexedDB"))
  })
}

const getBlob = async (asset: string): Promise<Blob | undefined> => {
  const db = await openDb()
  return new Promise<Blob | undefined>((resolve, reject) => {
    const request = db.transaction(STORE, "readonly").objectStore(STORE).get(asset)
    request.onsuccess = () => resolve(request.result instanceof Blob ? request.result : undefined)
    request.onerror = () => reject(request.error ?? new Error("IndexedDB"))
  })
}

const remember = (asset: string, blob: Blob): string => {
  const known = urls.get(asset)
  if (known) return known
  const url = URL.createObjectURL(blob)
  urls.set(asset, url)
  listeners.forEach((f) => f())
  return url
}

const newAssetId = (): string =>
  `upload:${typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`}`

const toBlob = (canvas: HTMLCanvasElement, type: string): Promise<Blob | null> =>
  new Promise((resolve) => canvas.toBlob(resolve, type, 0.88))

/** Draws the picture again, at most `MAX_SIDE` on the longer side. PNG and GIF keep transparency, the rest is JPEG. */
const redraw = async (file: Blob): Promise<{ readonly blob: Blob; readonly ratio: number } | null> => {
  const bitmap = await createImageBitmap(file).catch(() => null)
  if (!bitmap || bitmap.width < 1 || bitmap.height < 1) return null
  const k = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(bitmap.width * k))
  canvas.height = Math.max(1, Math.round(bitmap.height * k))
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const ratio = bitmap.width / bitmap.height
  bitmap.close()
  const transparent = file.type === "image/png" || file.type === "image/gif" || file.type === "image/webp"
  const blob = await toBlob(canvas, transparent ? "image/png" : "image/jpeg")
  return blob ? { blob, ratio } : null
}

const isPictureType = (type: string): boolean => PICTURE_TYPES.some((t) => t === type)

/** Checks, draws again and keeps a picture of the student. The message is for the student, in Ukrainian. */
export const storePicture = async (file: Blob, asset: string = newAssetId()): Promise<UploadResult> => {
  if (!isPictureType(file.type)) return { ok: false, message: "Це не малюнок. Обери файл JPG, PNG, GIF або WebP." }
  if (file.size > MAX_FILE_BYTES) return { ok: false, message: "Файл завеликий: можна до 20 МБ." }
  const drawn = await redraw(file)
  if (!drawn) return { ok: false, message: "Не вдалося відкрити цей малюнок. Спробуй інший файл." }
  remember(asset, drawn.blob)
  // Without the browser storage the picture still works on this page; it is lost after a reload.
  await putBlob(asset, drawn.blob).catch(() => undefined)
  return { ok: true, picture: { asset, ratio: drawn.ratio } }
}

/** The address of a stored picture, once this page has read it. */
export const storedPictureUrl = (asset: string): string | undefined => urls.get(asset)

/** The stored picture as a file, to save it with the deck. */
export const storedPictureBlob = async (asset: string): Promise<Blob | undefined> => getBlob(asset).catch(() => undefined)

/** The address of a stored picture; reads it from the browser storage the first time. `undefined` while it loads. */
export const useStoredPicture = (asset: string | undefined): string | undefined => {
  const [url, setUrl] = useState(() => (asset ? urls.get(asset) : undefined))
  useEffect(() => {
    if (!asset || !asset.startsWith("upload:")) {
      setUrl(undefined)
      return undefined
    }
    let alive = true
    const update = () => {
      if (alive) setUrl(urls.get(asset))
    }
    listeners.add(update)
    update()
    if (!urls.has(asset))
      void getBlob(asset)
        .then((blob) => {
          if (blob) remember(asset, blob)
        })
        .catch(() => undefined)
    return () => {
      alive = false
      listeners.delete(update)
    }
  }, [asset])
  return url
}
