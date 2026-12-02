/**
 * «Файл»: save the deck to a file on the device and open it again, on this or another computer. The file is JSON:
 * the deck and the pictures the student added (they live only in this browser otherwise). Opening a file trusts
 * nothing in it: the deck goes through `parseDeck`, and every picture is checked and drawn again by `storePicture`.
 */
import { isAssetId } from "../core/library.ts"
import type { Deck } from "../core/model.ts"
import { slideTitle } from "../core/ops.ts"
import { parseDeck } from "../core/parse.ts"
import { MAX_FILE_BYTES, storedPictureBlob, storePicture } from "./uploads.ts"

export const FILE_FORMAT = "edu-slides"
export const FILE_VERSION = 1
/** A larger file is refused before it is read: 40 slides of photos fit well under it. */
export const MAX_DECK_FILE_BYTES = 80 * 1024 * 1024

export type OpenResult = { readonly ok: true; readonly deck: Deck; readonly missing: number } | { readonly ok: false; readonly message: string }

/** Ids of the pictures the student added that the deck uses, as objects or as backgrounds. */
export const uploadedAssets = (deck: Deck): ReadonlyArray<string> => [
  ...new Set(
    deck.slides.flatMap((s) => [
      ...(s.backgroundImage === undefined ? [] : [s.backgroundImage]),
      ...s.elements.flatMap((e) => (e.kind === "image" ? [e.asset] : []))
    ]).filter((a) => a.startsWith("upload:"))
  )
]

const toDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => (typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("read")))
    reader.onerror = () => reject(reader.error ?? new Error("read"))
    reader.readAsDataURL(blob)
  })

/** A data URL of a picture back to a file, without `fetch` (a site's Content Security Policy may forbid `data:` there). */
const fromDataUrl = (value: unknown): Blob | null => {
  if (typeof value !== "string") return null
  const match = /^data:(image\/(?:png|jpeg|webp|gif|bmp));base64,([A-Za-z0-9+/=]+)$/.exec(value)
  if (!match || match[2] === undefined || match[1] === undefined) return null
  if ((match[2].length * 3) / 4 > MAX_FILE_BYTES) return null
  try {
    const bytes = atob(match[2])
    const out = new Uint8Array(bytes.length)
    for (let i = 0; i < bytes.length; i++) out[i] = bytes.charCodeAt(i)
    return new Blob([out], { type: match[1] })
  } catch {
    return null
  }
}

/** A file name from the title of the first slide, without characters that file systems refuse. */
export const deckFileName = (deck: Deck, extension: string): string => {
  const first = deck.slides[0]
  const title = (first ? slideTitle(first) : "").replace(/[\\/:*?"<>|\u0000-\u001F]/g, "").replace(/\s+/g, " ").trim().slice(0, 60)
  return `${title || "Презентація"}${extension}`
}

/** Gives the browser a file to save. */
export const download = (href: string, name: string): void => {
  const a = document.createElement("a")
  a.href = href
  a.download = name
  a.rel = "noopener"
  document.body.appendChild(a)
  a.click()
  a.remove()
}

export const saveDeckFile = async (deck: Deck): Promise<void> => {
  const pictures: Record<string, string> = {}
  for (const asset of uploadedAssets(deck)) {
    const blob = await storedPictureBlob(asset)
    if (blob) pictures[asset] = await toDataUrl(blob)
  }
  const file = new Blob([JSON.stringify({ format: FILE_FORMAT, version: FILE_VERSION, deck, pictures })], { type: "application/json" })
  const url = URL.createObjectURL(file)
  download(url, deckFileName(deck, ".json"))
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

export const openDeckFile = async (file: File): Promise<OpenResult> => {
  if (file.size > MAX_DECK_FILE_BYTES) return { ok: false, message: "Файл завеликий." }
  let data: unknown
  try {
    data = JSON.parse(await file.text())
  } catch {
    return { ok: false, message: "Це не файл презентації. Обери файл, який ти зберіг тут кнопкою «Зберегти у файл»." }
  }
  // A file of an older page may hold the deck alone.
  const body = isRecord(data) && data.format === FILE_FORMAT ? data.deck : data
  const deck = parseDeck(body)
  if (deck === null) return { ok: false, message: "Не вдалося прочитати презентацію з цього файла." }
  const pictures = isRecord(data) && isRecord(data.pictures) ? data.pictures : {}
  let missing = 0
  for (const asset of uploadedAssets(deck)) {
    const blob = isAssetId(asset) ? fromDataUrl(pictures[asset]) : null
    const stored = blob ? await storePicture(blob, asset) : null
    if (!stored?.ok) missing += 1
  }
  return { ok: true, deck, missing }
}
