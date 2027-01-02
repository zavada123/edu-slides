<h1 align="center">edu-slides</h1>

<p align="center">
  <b>A presentation trainer for computer science lessons in grades 3–7, with self-checking tasks and server-side grading.</b><br>
  Slides, layouts, text, shapes, pictures, backgrounds, transitions, animations and a slide show, drawn with <a href="https://konvajs.org">Konva</a> (MIT). Made for <a href="https://eduprostir.com">EduProstir</a>.
</p>

<p align="center">
  <a href="https://github.com/zavada123/edu-slides/actions/workflows/pages.yml"><img alt="Build and deploy" src="https://github.com/zavada123/edu-slides/actions/workflows/pages.yml/badge.svg?branch=main"></a>
  <a href="https://zavada123.github.io/edu-slides/"><img alt="Live demo" src="https://img.shields.io/badge/demo-live-2ea44f?logo=githubpages&logoColor=white"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black">
  <img alt="Konva" src="https://img.shields.io/badge/canvas-Konva-0d83cd">
</p>

<p align="center">
  <a href="https://zavada123.github.io/edu-slides/"><b>Live demo</b></a> ·
  <a href="https://eduprostir.com/slides"><b>On EduProstir</b></a> ·
  <a href="#installation">Installation</a> ·
  <a href="#usage">Usage</a> ·
  <a href="#goals">Goals</a>
</p>

<p align="center">
  <a href="https://zavada123.github.io/edu-slides/"><img src="docs/screenshot.png" alt="edu-slides: the task card «Слайд «Осінь»» on the left and the editor with the ribbon, the slide list and the title slide «Пори року»" width="800"></a>
</p>

## Status

Prototype. Eleven exercises for grades 3–4 (textbooks «Я досліджую світ 3» and «Інформатика 4», Корнієнко та ін.) and four for grade 7 (textbook «Інформатика 7», Ривкінд та ін., §3.1–3.2). The grade 4 exercises for «Графічні об'єкти на слайдах» train a callout with the words of a hero, the size and place of a photo, an arrow turned towards a picture and a picture turned straight; the grade 7 ones train a slide menu with links to slides, links to web pages, and quizzes with triggers.

Triggers work as in PowerPoint: select an object with an effect, then «Анімація» › «Тригер» › «За клацанням на» and an object of the slide. In the show the effect waits for a click on that object. «Основне» › «Упорядкування» › «Область виділення» lists the objects of the slide and renames them. The `.pptx` file keeps triggers as interactive sequences.

## Why

Students learn presentations by adding slides, typing into placeholders, inserting pictures and running the show. A real office program is too big for a 3rd grader and cannot check the work. `edu-slides` keeps the familiar ribbon (Основне, Вставлення, Конструктор, Переходи, Анімація, Показ слайдів), describes each task declaratively and checks the result.

## Safety

The deck is plain data: text, numbers, colours and ids. There is no HTML anywhere: text is drawn on canvas, and the text box editor (`contenteditable`) is filled with `textContent` only and takes plain text from a paste, so nothing a student types can become markup. Words with their own formatting (bold, colour, size, font, strikethrough, x², H₂O) are `runs` of plain text with a style; a change that covers the whole text moves to the box style, so the checks read the box as before. `parseDeck` reads untrusted JSON field by field, drops unknown fields and refuses:

- links other than to a slide of the same deck or to an `https:` page (no `javascript:`, `data:`, user/password in the URL);
- pictures other than library ids (`library:cat`) or ids of uploaded files (`upload:<id>`): never a URL, never `data:`;
- colours that are not `#rrggbb`, fonts outside the list, decks over `LIMITS` (40 slides, 60 objects per slide, 2000 characters per text).

An external link in the show opens only after the student confirms, with `rel="noopener noreferrer"`.

A photo the student adds (the «Моє фото» button, Ctrl+V or a file dropped on the slide) must be PNG, JPEG, GIF, WebP or BMP, at most 20 MB. SVG is refused. The trainer draws the photo again on a canvas, at most 1920 px on the longer side, so only pixels stay (no scripts, no location data). The photo is kept in this browser (IndexedDB) under a random `upload:<uuid>` id. A site that stores files on its server serves them through `resolveAsset`.

## Installation

```bash
npm install github:zavada123/edu-slides#<commit>
```

Pin a commit, so that an update never changes the tasks you have already given out. The built package is committed in `lib/`. Peer dependencies: `react` and `react-dom` 19 or newer.

## Usage

```tsx
import { EduSlides } from "edu-slides/react"
import "edu-slides/style.css"

<EduSlides
  key={scenario.id}
  scenario={scenario}
  onChange={(deck) => saveAnswer(deck)}
  onCheck={(solved) => console.log(solved)}
  selfCheck={true}
/>
```

Free mode: no task and no check, plus the «Файл» tab: new deck, open and save a `.json` file with the photos inside, download a PowerPoint file (`.pptx`, made by [pptxgenjs](https://github.com/gitbrent/PptxGenJS), MIT, loaded only on that click), save a slide as a PNG picture. The `.pptx` keeps text, lists, shapes, pictures, backgrounds, links, notes, hidden slides, transitions (with their duration) and animations (as PowerPoint effects with the same start: on click, with or after the previous one). pptxgenjs writes no motion, so `src/core/pptxMotion.ts` adds `<p:transition>` and `<p:timing>` to the slide XML with JSZip. Text that the student is typing is saved when the page is hidden or reloaded. The site keeps the deck, for example in `localStorage`:

```tsx
import { EduSlides, freeScenario } from "edu-slides/react"

<EduSlides scenario={freeScenario} free selfCheck={false} initialDeck={saved} onChange={(deck) => save(deck)} />
```

The ribbon has a «На весь екран» button in every mode.

Server grading, in Node:

```ts
import { grade, scenarioById } from "edu-slides/core"

grade(scenarioById("g3-photo-album")!, answer) // { status: "checked", solved, results } or { status: "invalid" }
```

### Goals

| `type` | Checks that |
|---|---|
| `slideCount` | the deck has `min`…`max` slides |
| `slideOrder` | slides with these titles go in this order |
| `layout` | a slide has a layout |
| `text` | a text box (of a role) is filled, `equals` or `contains` a text (case, spaces and apostrophes ignored) |
| `textStyle` | a text is bold, italic, underlined, of a colour, at least a size, a font, an alignment |
| `picture` | a library picture or album is on the slide, wider/narrower than, not squashed, turned by an angle (`rotation`, ±10°) |
| `shape` | a shape is on the slide, with words in it (`contains`) and a fill colour (`fill`, near shades count) |
| `apart` | pictures and shapes do not cover one another |
| `arrow` | an «Стрілка» shape goes from one library picture (`from`, its tail) to another (`to`, its point) |
| `background` | slides have a background colour (near shades count) |
| `inside` | no object sticks out of the slide |
| `transition` | slides have a transition |
| `animation` | an object has an animation of a group or effect |
| `link` | an object (found by its text or name) links to the slide with a title (`to`) or to a web page (`urlContains`) |
| `trigger` | the effect of an object starts by a click on another object, found by its name or text (`by`) or its picture (`byAsset`) |
| `name` | an object (or a library picture) has a name in «Область виділення» |

`slides` picks slides: a number (from 1), `"any"`, `"all"` or `{ from, to }`.

## Development

```bash
npm install
npm run dev        # demo with all tasks
npm test           # model, parser, goals and every task's reference solution
npm run build      # type check and build the demo into dist/
npm run build:lib  # build the package into lib/
```

## License

[MIT](LICENSE), together with the pictures in `src/ui/pictures`: original drawings made for this package. The slides are drawn with [Konva](https://konvajs.org) and [react-konva](https://github.com/konvajs/react-konva) (MIT), installed as dependencies. This project is not affiliated with Microsoft or any other maker of presentation software.
