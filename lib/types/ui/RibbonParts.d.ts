import { type ReactNode } from "react";
import { type Layout } from "../core/model.ts";
/** A button of the ribbon. `command` names the action for guides and tests, as `data-u-command` does in edu-sheets. */
export declare const Btn: ({ command, label, caption, icon, onClick, disabled, pressed, wide, large }: {
    readonly command: string;
    readonly label: string;
    /** The shorter text on a wide or large button; the full `label` stays the tooltip and the accessible name. */
    readonly caption?: string;
    readonly icon?: ReactNode;
    readonly onClick: () => void;
    readonly disabled?: boolean;
    readonly pressed?: boolean;
    readonly wide?: boolean;
    readonly large?: boolean;
}) => import("react").JSX.Element;
/** Small buttons one over the other, next to a large button, as in the «Буфер обміну» group of PowerPoint. */
export declare const Stack: ({ children }: {
    readonly children: ReactNode;
}) => import("react").JSX.Element;
/** A button that opens a small panel under it (layouts, shapes, pictures, colours). */
export declare const Menu: ({ command, label, caption, icon, children, disabled, large, iconOnly }: {
    readonly command: string;
    readonly label: string;
    readonly caption?: string;
    readonly icon: ReactNode;
    readonly children: (close: () => void) => ReactNode;
    readonly disabled?: boolean;
    readonly large?: boolean;
    /** A small button with the icon and the arrow only; the label is the tooltip. */
    readonly iconOnly?: boolean;
}) => import("react").JSX.Element;
export declare const Swatches: ({ command, current, onPick, onNone }: {
    readonly command: string;
    readonly current: string | undefined;
    readonly onPick: (c: string) => void;
    /** Shows «Без заливки» first. */
    readonly onNone?: () => void;
}) => import("react").JSX.Element;
export declare const Group: ({ title, children, rows }: {
    readonly title: string;
    readonly children: ReactNode;
    readonly rows?: boolean;
}) => import("react").JSX.Element;
/** One line of buttons in a group with `rows`, as the two lines of a PowerPoint ribbon group. */
export declare const Row: ({ children }: {
    readonly children: ReactNode;
}) => import("react").JSX.Element;
/** A tiny picture of a layout for the menus. */
export declare const LayoutIcon: ({ layout }: {
    readonly layout: Layout;
}) => import("react").JSX.Element;
