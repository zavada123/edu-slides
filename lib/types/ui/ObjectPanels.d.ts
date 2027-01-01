import { type Slide, type SlideElement } from "../core/model.ts";
/**
 * «Тригер» on the «Анімація» tab: the effect of the selected object waits for a click on an object of the slide,
 * or goes back to the order of clicks.
 */
export declare const TriggerPanel: ({ slide, selected, onTrigger, close }: {
    readonly slide: Slide;
    readonly selected: SlideElement;
    readonly onTrigger: (trigger: string | null) => void;
    readonly close: () => void;
}) => import("react").JSX.Element;
/**
 * «Область виділення»: the objects of the slide, top first as in PowerPoint. A student gives them clear names, so
 * the «Тригер» list reads «Сонце» and not «Малюнок 2».
 */
export declare const SelectionPane: ({ slide, selectedId, onSelect, onRename }: {
    readonly slide: Slide;
    readonly selectedId: string | null;
    readonly onSelect: (id: string) => void;
    readonly onRename: (id: string, name: string) => void;
}) => import("react").JSX.Element;
