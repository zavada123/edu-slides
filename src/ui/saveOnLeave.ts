import { useEffect, useRef } from "react"
import { flushSync } from "react-dom"

/**
 * Keeps what the student is typing when the page goes away (a reload, a closed tab, a phone that switches apps).
 * A text box saves its text when it loses the focus, and a reload gives it no blur: this saves it at once instead,
 * so `onChange` of the trainer gets the deck before the page is gone.
 */
export const useSaveOnLeave = (save: () => void): void => {
  const latest = useRef(save)
  latest.current = save
  useEffect(() => {
    const now = () => flushSync(() => latest.current())
    const onHidden = () => {
      if (document.visibilityState === "hidden") now()
    }
    window.addEventListener("pagehide", now)
    document.addEventListener("visibilitychange", onHidden)
    return () => {
      window.removeEventListener("pagehide", now)
      document.removeEventListener("visibilitychange", onHidden)
    }
  }, [])
}
