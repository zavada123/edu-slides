/**
 * Keeps what the student is typing when the page goes away (a reload, a closed tab, a phone that switches apps).
 * A text box saves its text when it loses the focus, and a reload gives it no blur: this saves it at once instead,
 * so `onChange` of the trainer gets the deck before the page is gone.
 */
export declare const useSaveOnLeave: (save: () => void) => void;
