/** `edu-slides/react`: the trainer component. Import `edu-slides/style.css` once on the page. */
import "./ui/slides.css";
import "./ui/ribbon.css";
export { EduSlides, type EduSlidesProps } from "./ui/EduSlides.tsx";
export { SlideShow, animationSteps } from "./ui/SlideShow.tsx";
export { pictureUrl, type ResolveAsset } from "./ui/pictures.ts";
export { scenarios, scenarioById, nextScenario } from "./scenarios/index.ts";
export { freeScenario } from "./scenarios/free.ts";
export { saveDeckFile, openDeckFile, uploadedAssets } from "./ui/deckFile.ts";
export { buildPptx } from "./ui/exportPptx.ts";
