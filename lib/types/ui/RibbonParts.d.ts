import { type ReactNode } from "react";
import { type Layout } from "../core/model.ts";
/** A button of the ribbon. `command` names the action for guides and tests, as `data-u-command` does in edu-sheets. */
export declare const Btn: ({ command, label, icon, onClick, disabled, pressed, wide }: {
    readonly command: string;
    readonly label: string;
    readonly icon?: ReactNode;
    readonly onClick: () => void;
    readonly disabled?: boolean;
    readonly pressed?: boolean;
    readonly wide?: boolean;
}) => import("react").JSX.Element;
/** A button that opens a small panel under it (layouts, shapes, pictures, colours). */
export declare const Menu: ({ command, label, icon, children, disabled }: {
    readonly command: string;
    readonly label: string;
    readonly icon: ReactNode;
    readonly children: (close: () => void) => ReactNode;
    readonly disabled?: boolean;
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
