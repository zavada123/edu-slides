// src/core/model.ts
/**
* The presentation model. It holds plain text, numbers and ids only: no HTML, no URLs of pictures, no scripts.
* Everything the student makes is shown through Konva (canvas) or React text nodes, so text can never become markup.
*/
/** Slide size in model units, 16:9. */
var SLIDE_WIDTH = 960;
var SLIDE_HEIGHT = 540;
/** Fonts with Cyrillic that every device has or that the page loads. A student cannot type another name. */
var FONTS = [
	"Arial",
	"Georgia",
	"Verdana",
	"Trebuchet MS",
	"Courier New",
	"Comic Sans MS"
];
/** A list in a text box: each line gets a bullet or a number, as the «Маркери» and «Нумерація» buttons do. */
var LISTS = [
	"none",
	"bullet",
	"number"
];
var LINE_SPACINGS = [
	1,
	1.15,
	1.5,
	2
];
/** Raised or lowered letters: x², H₂O. */
var SCRIPTS = ["super", "sub"];
/** The character formatting of a box: what a part of its text may change. */
var RUN_KEYS = [
	"font",
	"size",
	"color",
	"bold",
	"italic",
	"underline",
	"strike",
	"script"
];
var DEFAULT_TEXT_STYLE = {
	font: "Arial",
	size: 28,
	color: "#1f2937",
	bold: false,
	italic: false,
	underline: false,
	strike: false,
	align: "left",
	list: "none",
	lineSpacing: 1
};
var SHAPES = [
	"rect",
	"roundRect",
	"ellipse",
	"triangle",
	"star",
	"arrow",
	"callout",
	"hexagon",
	"heart",
	"line"
];
/** Animation effects, grouped as in the textbooks: entrance, emphasis and exit. */
var EFFECTS = {
	entrance: [
		"appear",
		"fade",
		"flyIn",
		"zoomIn"
	],
	emphasis: ["pulse", "spin"],
	exit: [
		"disappear",
		"fadeOut",
		"flyOut"
	]
};
var TRANSITIONS = [
	"none",
	"fade",
	"push",
	"wipe",
	"zoom"
];
var LAYOUTS = [
	"title",
	"titleContent",
	"twoContent",
	"titleOnly",
	"blank"
];
/** Limits for one deck: the page and the server refuse anything larger. */
var LIMITS = {
	slides: 40,
	elementsPerSlide: 60,
	textLength: 2e3,
	runsPerText: 400,
	notesLength: 4e3,
	nameLength: 60,
	idLength: 40
};
var LAYOUT_NAMES = {
	title: "Титульний слайд",
	titleContent: "Заголовок і об'єкт",
	twoContent: "Два об'єкти",
	titleOnly: "Лише заголовок",
	blank: "Пустий слайд"
};
var SHAPE_NAMES = {
	rect: "Прямокутник",
	roundRect: "Заокруглений прямокутник",
	ellipse: "Овал",
	triangle: "Трикутник",
	star: "Зірка",
	arrow: "Стрілка",
	callout: "Виноска",
	hexagon: "Шестикутник",
	heart: "Серце",
	line: "Лінія"
};
var EFFECT_NAMES = {
	appear: "Поява",
	fade: "Вицвітання",
	flyIn: "Виліт",
	zoomIn: "Масштабування",
	pulse: "Пульсація",
	spin: "Обертання",
	disappear: "Зникнення",
	fadeOut: "Вицвітання (вихід)",
	flyOut: "Виліт за край"
};
var GROUP_NAMES = {
	entrance: "Вхід",
	emphasis: "Виділення",
	exit: "Вихід"
};
var TRANSITION_NAMES = {
	none: "Немає",
	fade: "Вицвітання",
	push: "Виштовхування",
	wipe: "Витирання",
	zoom: "Масштаб"
};
/** Colours on the palette, with names a teacher can use in a task («зроби тло блакитним»). */
var PALETTE = [
	{
		color: "#ffffff",
		name: "білий"
	},
	{
		color: "#1f2937",
		name: "чорний"
	},
	{
		color: "#9ca3af",
		name: "сірий"
	},
	{
		color: "#dc2626",
		name: "червоний"
	},
	{
		color: "#f97316",
		name: "помаранчевий"
	},
	{
		color: "#facc15",
		name: "жовтий"
	},
	{
		color: "#16a34a",
		name: "зелений"
	},
	{
		color: "#9ed8f5",
		name: "блакитний"
	},
	{
		color: "#2563eb",
		name: "синій"
	},
	{
		color: "#7c3aed",
		name: "фіолетовий"
	},
	{
		color: "#ec4899",
		name: "рожевий"
	},
	{
		color: "#8b5a2b",
		name: "коричневий"
	},
	{
		color: "#fef3c7",
		name: "кремовий"
	},
	{
		color: "#dcfce7",
		name: "м'ятний"
	}
];
var isElementOf = (kind) => (element) => element.kind === kind;
var THEMES = [
	{
		id: "office",
		name: "Звичайна",
		background: "#ffffff",
		title: "#1f2937",
		text: "#374151",
		font: "Arial"
	},
	{
		id: "sky",
		name: "Небо",
		background: "#dbeafe",
		title: "#1e3a8a",
		text: "#1e40af",
		font: "Verdana"
	},
	{
		id: "forest",
		name: "Ліс",
		background: "#dcfce7",
		title: "#14532d",
		text: "#166534",
		font: "Trebuchet MS"
	},
	{
		id: "sun",
		name: "Сонечко",
		background: "#fef3c7",
		title: "#9a3412",
		text: "#78350f",
		font: "Comic Sans MS"
	},
	{
		id: "night",
		name: "Ніч",
		background: "#1e1b4b",
		title: "#fde68a",
		text: "#e0e7ff",
		font: "Georgia"
	},
	{
		id: "berry",
		name: "Ягідка",
		background: "#fce7f3",
		title: "#9d174d",
		text: "#831843",
		font: "Verdana"
	},
	{
		id: "school",
		name: "Шкільна дошка",
		background: "#14532d",
		title: "#ffffff",
		text: "#dcfce7",
		font: "Comic Sans MS"
	},
	{
		id: "ukraine",
		name: "Синьо-жовта",
		background: "#2563eb",
		title: "#facc15",
		text: "#ffffff",
		font: "Arial"
	}
];
/** The text as a list shows it: «• » or «1. » before each line that is not empty. */
var listText = (text, list) => {
	if (list === "none") return text;
	let n = 0;
	return text.split("\n").map((line) => {
		if (line.trim() === "") return line;
		n += 1;
		return `${list === "bullet" ? "•" : `${n}.`} ${line}`;
	}).join("\n");
};
// src/core/library.ts
var LIBRARY = [
	{
		id: "library:cat",
		name: "Кіт",
		album: "Тварини",
		ratio: 1
	},
	{
		id: "library:dog",
		name: "Пес Бублик",
		album: "Тварини",
		ratio: 1
	},
	{
		id: "library:fish",
		name: "Риба",
		album: "Тварини",
		ratio: 1.5
	},
	{
		id: "library:hamster",
		name: "Хом'як Бублик",
		album: "Тварини",
		ratio: 1
	},
	{
		id: "library:bowl",
		name: "Миска з обідом",
		album: "Тварини",
		ratio: 1.6
	},
	{
		id: "library:snowman",
		name: "Сніговик",
		album: "Пори року",
		ratio: .75
	},
	{
		id: "library:flower",
		name: "Квітка",
		album: "Пори року",
		ratio: .75
	},
	{
		id: "library:sun",
		name: "Сонце",
		album: "Пори року",
		ratio: 1
	},
	{
		id: "library:leaf",
		name: "Осінній листок",
		album: "Пори року",
		ratio: 1
	},
	{
		id: "library:rocket",
		name: "Ракета",
		album: "Космос",
		ratio: .6
	},
	{
		id: "library:planet",
		name: "Планета",
		album: "Космос",
		ratio: 1.4
	},
	{
		id: "library:museum",
		name: "Музей",
		album: "Екскурсія",
		ratio: 1.33
	},
	{
		id: "library:castle",
		name: "Замок",
		album: "Екскурсія",
		ratio: 1.33
	},
	{
		id: "library:park",
		name: "Парк",
		album: "Екскурсія",
		ratio: 1.33
	}
];
var BY_ID = new Map(LIBRARY.map((p) => [p.id, p]));
var libraryPicture = (id) => BY_ID.get(id);
/** Ids the model accepts: library pictures, and files the site stored for the student (`upload:` + letters, digits, `-`). */
var isAssetId = (id) => BY_ID.has(id) || /^upload:[A-Za-z0-9-]{1,36}$/.test(id);
// src/core/richText.ts
/**
* Words with their own formatting inside one text box, as in PowerPoint: a box has a style, and its text may be cut
* into runs that change some of it (bold, a colour, a size). Plain data only: the runs hold strings, never markup.
*
* The box style stays the formatting of the whole text: a change that covers every character moves to the box style
* (`settle`), so the checks of a task («the title is bold») read the box as before.
*/
/** The runs of a box; one run with no changes when it has none or they do not match the text. */
var runsOf = (f) => f.runs && f.runs.map((r) => r.text).join("") === f.text ? f.runs : [{
	text: f.text,
	style: {}
}];
var charStyle = (box, run) => ({
	...box,
	...run,
	script: run.script ?? "none"
});
var sameValue = (a, b, k) => a[k] === b[k];
var sameStyle = (a, b) => RUN_KEYS.every((k) => sameValue(a, b, k));
/** A style without the keys of `keys`. */
var without = (s, keys) => {
	const out = { ...s };
	for (const k of keys) delete out[k];
	return out;
};
/** Joins neighbours of the same style and drops empty runs. */
var normalize = (runs) => {
	const out = [];
	for (const r of runs) {
		if (r.text === "") continue;
		const last = out[out.length - 1];
		if (last && sameStyle(last.style, r.style)) out[out.length - 1] = {
			text: last.text + r.text,
			style: last.style
		};
		else out.push(r);
	}
	return out;
};
/**
* The box after an edit: a value that every run with text shares moves to the box style, a run value equal to the
* box style is dropped, and the runs go away when nothing is left in them.
*/
var settle = (text, style, runs) => {
	const parts = normalize(runs).filter((r) => r.text !== "");
	if (text === "" || parts.length === 0) return {
		text,
		style
	};
	let box = style;
	for (const k of RUN_KEYS) {
		if (k === "script") continue;
		const first = parts[0]?.style[k];
		if (first !== void 0 && parts.every((r) => r.style[k] === first)) box = {
			...box,
			[k]: first
		};
	}
	const cleaned = normalize(parts.map((r) => ({
		text: r.text,
		style: without(r.style, RUN_KEYS.filter((k) => k !== "script" && r.style[k] === box[k]))
	})));
	return cleaned.every((r) => Object.keys(r.style).length === 0) ? {
		text,
		style: box
	} : {
		text,
		style: box,
		runs: cleaned
	};
};
/** Cuts the runs at `at` (a character position), so that a run starts there. */
var splitAt = (runs, at) => {
	const out = [];
	let pos = 0;
	for (const r of runs) {
		const end = pos + r.text.length;
		if (at > pos && at < end) out.push({
			text: r.text.slice(0, at - pos),
			style: r.style
		}, {
			text: r.text.slice(at - pos),
			style: r.style
		});
		else out.push(r);
		pos = end;
	}
	return out;
};
var patched = (s, patch) => {
	const out = { ...s };
	for (const k of RUN_KEYS) {
		const v = patch[k];
		if (v === null) delete out[k];
		else if (v !== void 0) out[k] = v;
	}
	return out;
};
/** Formats the characters from `start` to `end` and gives the box back settled. An empty box takes it as its style. */
var formatRange = (f, start, end, format) => {
	const patchFor = (s) => typeof format === "function" ? format(charStyle(f.style, s)) : format;
	if (f.text === "") {
		const p = patchFor({});
		let box = f.style;
		for (const k of RUN_KEYS) {
			const v = p[k];
			if (k !== "script" && v !== void 0 && v !== null) box = {
				...box,
				[k]: v
			};
		}
		return {
			text: f.text,
			style: box
		};
	}
	const a = Math.max(0, Math.min(start, end));
	const b = Math.min(f.text.length, Math.max(start, end));
	if (a === b) return f;
	let pos = 0;
	const runs = splitAt(splitAt(runsOf(f), a), b).map((r) => {
		const inside = pos >= a && pos + r.text.length <= b;
		pos += r.text.length;
		return inside ? {
			text: r.text,
			style: patched(r.style, patchFor(r.style))
		} : r;
	});
	return settle(f.text, f.style, runs);
};
/** Formats the whole text: the box buttons when the box is selected, not typed in. */
var formatAll = (f, format) => formatRange(f, 0, f.text.length, format);
/** Puts `insert` in place of the characters from `start` to `end`, with the run style `style`. */
var replaceRange = (f, start, end, insert, style) => {
	const a = Math.max(0, Math.min(start, end, f.text.length));
	const b = Math.min(f.text.length, Math.max(start, end));
	const parts = splitAt(splitAt(runsOf(f), a), b);
	const before = [];
	const after = [];
	let pos = 0;
	for (const r of parts) {
		if (pos + r.text.length <= a) before.push(r);
		else if (pos >= b) after.push(r);
		pos += r.text.length;
	}
	return settle(f.text.slice(0, a) + insert + f.text.slice(b), f.style, [
		...before,
		{
			text: insert,
			style
		},
		...after
	]);
};
/** The run style of the character before `at` (the one typing continues), or after it at the start. */
var runStyleAt = (f, at) => {
	let pos = 0;
	let found;
	for (const r of runsOf(f)) {
		const end = pos + r.text.length;
		if (at > pos && at <= end) return r.style;
		if (found === void 0 && at === pos && r.text !== "") found = r.style;
		pos = end;
	}
	return found ?? {};
};
/**
* The formatting shown on the ribbon for the characters from `start` to `end`: a key that the characters do not
* share shows the first one (bold, italic and the rest are «on» only when every character has them).
*/
var rangeStyle = (f, start, end) => {
	const a = Math.min(start, end);
	const b = Math.max(start, end);
	if (a === b || f.text === "") return charStyle(f.style, runStyleAt(f, a));
	const styles = [];
	let pos = 0;
	for (const r of runsOf(f)) {
		const end2 = pos + r.text.length;
		if (end2 > a && pos < b && r.text.trim() !== "") styles.push(charStyle(f.style, r.style));
		pos = end2;
	}
	const first = styles[0] ?? charStyle(f.style, runStyleAt(f, a));
	return {
		...first,
		bold: styles.every((s) => s.bold),
		italic: styles.every((s) => s.italic),
		underline: styles.every((s) => s.underline),
		strike: styles.every((s) => s.strike),
		script: styles.every((s) => s.script === first.script) ? first.script : "none"
	};
};
/** Keeps the runs that fit the text and the limits; used by the parser. */
var checkedRuns = (text, runs, max) => {
	if (runs.length === 0 || runs.length > max || runs.map((r) => r.text).join("") !== text) return void 0;
	return runs;
};
/** A raised or lowered letter is this part of the size. */
var SCRIPT_SCALE = .6;
var cssFont = (s, size) => `${s.italic ? "italic " : ""}${s.bold ? "bold " : ""}${size}px "${s.font}"`;
var drawnSize = (s) => s.script === "none" ? s.size : s.size * SCRIPT_SCALE;
/** Paragraphs of the text, each a list of styled parts. */
var paragraphs = (f) => {
	const out = [[]];
	for (const r of runsOf(f)) {
		const style = charStyle(f.style, r.style);
		r.text.split("\n").forEach((part, i) => {
			if (i > 0) out.push([]);
			if (part !== "") out[out.length - 1]?.push({
				text: part.replace(/\t/g, "    "),
				style
			});
		});
	}
	return out;
};
/** Words and spaces of a paragraph; a word keeps its parts when its letters change style inside. */
var tokens = (para, measure) => {
	const out = [];
	for (const part of para) for (const m of part.text.match(/\s+|\S+/g) ?? []) {
		const space = /^\s/.test(m);
		const bit = {
			text: m,
			style: part.style,
			width: measure(m, cssFont(part.style, drawnSize(part.style)))
		};
		const last = out[out.length - 1];
		if (last && last.space === space) last.bits.push(bit);
		else out.push({
			space,
			bits: [bit]
		});
	}
	return out;
};
var widthOf = (bits) => bits.reduce((w, b) => w + b.width, 0);
/** Breaks a word that is wider than the box into parts that fit, letter by letter. */
var breakWord = (bits, max, measure) => {
	const lines = [[]];
	let w = 0;
	for (const b of bits) {
		const font = cssFont(b.style, drawnSize(b.style));
		let cur = "";
		for (const ch of b.text) {
			const cw = measure(ch, font);
			if (w + cw > max && (cur !== "" || w > 0)) {
				if (cur !== "") lines[lines.length - 1]?.push({
					text: cur,
					style: b.style,
					width: measure(cur, font)
				});
				lines.push([]);
				cur = "";
				w = 0;
			}
			cur += ch;
			w += cw;
		}
		if (cur !== "") lines[lines.length - 1]?.push({
			text: cur,
			style: b.style,
			width: measure(cur, font)
		});
	}
	return lines;
};
var marker = (list, n) => list === "bullet" ? "• " : `${n}. `;
/** Lines of one paragraph that fit `max`; the lines after the first start after the list marker. */
var wrap = (para, box, n, max, measure) => {
	const first = para[0];
	const lead = [];
	if (box.list !== "none" && first && para.some((p) => p.text.trim() !== "")) {
		const text = marker(box.list, n);
		const style = {
			...first.style,
			script: "none",
			underline: false,
			strike: false
		};
		lead.push({
			text,
			style,
			width: measure(text, cssFont(style, style.size))
		});
	}
	const indent = widthOf(lead);
	const lines = [{
		bits: [...lead],
		indent: 0,
		first: true
	}];
	const room = (l) => max - l.indent;
	for (const t of tokens(para, measure)) {
		const line = lines[lines.length - 1];
		if (!line) break;
		const w = widthOf(t.bits);
		const hasWord = line.bits.length > (line.first ? lead.length : 0);
		if (t.space) {
			if (hasWord || line.first) line.bits.push(...t.bits);
			continue;
		}
		if (widthOf(line.bits) + w <= room(line) || !hasWord && w <= room(line)) {
			line.bits.push(...t.bits);
			continue;
		}
		if (hasWord) {
			trimEnd(line);
			lines.push({
				bits: [],
				indent,
				first: false
			});
		}
		const target = lines[lines.length - 1];
		if (!target) break;
		if (w <= room(target)) target.bits.push(...t.bits);
		else breakWord(t.bits, Math.max(1, room(target) - widthOf(target.bits)), measure).forEach((p, i) => {
			if (i > 0) lines.push({
				bits: [],
				indent,
				first: false
			});
			lines[lines.length - 1]?.bits.push(...p);
		});
	}
	return lines;
};
/** Spaces at the end of a wrapped line take no room. */
var trimEnd = (line) => {
	while (line.bits.length > 0 && /^\s+$/.test(line.bits[line.bits.length - 1]?.text ?? "")) line.bits.pop();
};
/** Baseline under the top of a line: about four fifths of the size, as most fonts. */
var ASCENT = .8;
/**
* Places the text of a box of `width`×`height`: lines wrap at word ends, align left, centre or right, and the block
* sits at the top or in the middle (`middle`). Text that does not fit goes on below, as in PowerPoint.
*/
var layoutText = (f, width, height, middle, measure) => {
	const max = Math.max(1, width - 16);
	const lines = [];
	let n = 0;
	for (const para of paragraphs(f)) {
		if (para.some((p) => p.text.trim() !== "")) n += 1;
		const fallback = para[0]?.style.size ?? f.style.size;
		for (const l of wrap(para, f.style, n, max, measure)) {
			const size = l.bits.reduce((m, b) => Math.max(m, b.style.size), 0) || fallback;
			lines.push({
				...l,
				size
			});
		}
	}
	const spacing = f.style.lineSpacing;
	const total = lines.reduce((h, l) => h + l.size * spacing, 0);
	let top = 8 + (middle ? (height - 16 - total) / 2 : 0);
	const pieces = [];
	for (const l of lines) {
		trimEnd(l);
		const lineHeight = l.size * spacing;
		const baseline = top + (lineHeight - l.size) / 2 + l.size * ASCENT;
		const room = max - l.indent;
		const used = widthOf(l.bits);
		const shift = f.style.align === "center" ? (room - used) / 2 : f.style.align === "right" ? room - used : 0;
		let x = 8 + l.indent + shift;
		for (const b of l.bits) {
			const size = drawnSize(b.style);
			const y = b.style.script === "super" ? baseline - b.style.size * .35 : b.style.script === "sub" ? baseline + b.style.size * .12 : baseline;
			pieces.push({
				text: b.text,
				x,
				y,
				width: b.width,
				size,
				style: b.style
			});
			x += b.width;
		}
		top += lineHeight;
	}
	return {
		pieces,
		height: total
	};
};
/** The run style of the next letters typed after a format command with nothing selected. */
var pendingStyle = (box, run, format) => patched(run, typeof format === "function" ? format(charStyle(box, run)) : format);
// src/core/parse.ts
/**
* Reads a deck from untrusted JSON (a saved answer, a request body). Every field is checked and copied, unknown fields
* are dropped, strings are cut to the limits. Returns `null` for anything that is not a deck or is too large.
*/
var Invalid = class extends Error {};
var fail = () => {
	throw new Invalid();
};
var obj = (v) => typeof v === "object" && v !== null && !Array.isArray(v) ? v : fail();
var num = (v, min, max) => typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fail();
var bool = (v) => typeof v === "boolean" ? v : fail();
/** Text without control characters except line breaks and tabs, cut to `max`. */
var text = (v, max) => typeof v === "string" ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").slice(0, max) : fail();
var oneOf = (v, list) => list.includes(v) ? v : fail();
var id = (v) => typeof v === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(v) ? v : fail();
var color = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : fail();
var COORD = 3840;
var style = (v) => {
	const o = obj(v);
	return {
		font: oneOf(o.font ?? DEFAULT_TEXT_STYLE.font, FONTS),
		size: num(o.size ?? DEFAULT_TEXT_STYLE.size, 8, 96),
		color: color(o.color ?? DEFAULT_TEXT_STYLE.color),
		bold: bool(o.bold ?? false),
		italic: bool(o.italic ?? false),
		underline: bool(o.underline ?? false),
		strike: bool(o.strike ?? false),
		align: oneOf(o.align ?? "left", [
			"left",
			"center",
			"right"
		]),
		list: oneOf(o.list ?? "none", LISTS),
		lineSpacing: LINE_SPACINGS.find((l) => l === (o.lineSpacing ?? 1)) ?? fail()
	};
};
var runStyle = (v) => {
	const o = obj(v);
	return {
		...o.font === void 0 ? {} : { font: oneOf(o.font, FONTS) },
		...o.size === void 0 ? {} : { size: num(o.size, 8, 96) },
		...o.color === void 0 ? {} : { color: color(o.color) },
		...o.bold === void 0 ? {} : { bold: bool(o.bold) },
		...o.italic === void 0 ? {} : { italic: bool(o.italic) },
		...o.underline === void 0 ? {} : { underline: bool(o.underline) },
		...o.strike === void 0 ? {} : { strike: bool(o.strike) },
		...o.script === void 0 ? {} : { script: oneOf(o.script, SCRIPTS) }
	};
};
/** The text, the style and the runs of a box. Runs that do not add up to the text are dropped: the text stays. */
var formatted = (o) => {
	const t = text(o.text ?? "", LIMITS.textLength);
	const s = style(o.style ?? {});
	if (o.runs === void 0) return {
		text: t,
		style: s
	};
	if (!Array.isArray(o.runs) || o.runs.length > LIMITS.runsPerText) return fail();
	const runs = checkedRuns(t, o.runs.map((r) => ({
		text: text(obj(r).text, LIMITS.textLength),
		style: runStyle(obj(r).style ?? {})
	})), LIMITS.runsPerText);
	return runs ? settle(t, s, runs) : {
		text: t,
		style: s
	};
};
var animation = (v) => {
	const o = obj(v);
	const group = oneOf(o.group, [
		"entrance",
		"emphasis",
		"exit"
	]);
	return {
		group,
		effect: oneOf(o.effect, EFFECTS[group]),
		start: oneOf(o.start, [
			"click",
			"with",
			"after"
		]),
		duration: num(o.duration, .25, 10),
		...o.trigger === void 0 ? {} : { trigger: id(o.trigger) }
	};
};
/** A trigger must name an object of the same slide (the object itself too); a trigger to nothing is dropped, so the effect runs in order. */
var checkTrigger = (e, ids) => {
	const trigger = e.animation?.trigger;
	if (e.animation === void 0 || trigger === void 0 || ids.has(trigger)) return e;
	const { trigger: _dropped, ...animation } = e.animation;
	return {
		...e,
		animation
	};
};
/** Only links to a slide of this deck or to a `https:` page: `javascript:`, `data:` and the rest are refused. */
var link = (v, slideIds) => {
	const o = obj(v);
	if (o.slide !== void 0) {
		const target = id(o.slide);
		return slideIds.has(target) ? { slide: target } : void 0;
	}
	return { url: safeUrl(o.url) ?? fail() };
};
/** A web address a student may link to: `https:` only, no user name or password inside. */
var safeUrl = (v) => {
	if (typeof v !== "string" || v.length > 500) return null;
	let url;
	try {
		url = new URL(v.trim());
	} catch {
		return null;
	}
	if (url.protocol !== "https:" || url.username !== "" || url.password !== "") return null;
	return url.href;
};
var element = (v, slideIds) => {
	const o = obj(v);
	const base = {
		id: id(o.id),
		name: text(o.name ?? "", LIMITS.nameLength),
		x: num(o.x, -3840, COORD),
		y: num(o.y, -3840, COORD),
		width: num(o.width, 1, COORD),
		height: num(o.height, 1, COORD),
		rotation: num(o.rotation ?? 0, -360, 360)
	};
	const extra = {
		...o.animation === void 0 ? {} : { animation: animation(o.animation) },
		...o.link === void 0 ? {} : (() => {
			const l = link(o.link, slideIds);
			return l === void 0 ? {} : { link: l };
		})()
	};
	switch (o.kind) {
		case "text": return {
			...base,
			...extra,
			kind: "text",
			role: oneOf(o.role ?? "caption", [
				"title",
				"body",
				"caption"
			]),
			...typeof o.text === "string" ? formatted(o) : fail(),
			...o.fill === void 0 ? {} : { fill: color(o.fill) }
		};
		case "shape": return {
			...base,
			...extra,
			kind: "shape",
			shape: oneOf(o.shape, SHAPES),
			fill: color(o.fill),
			stroke: color(o.stroke),
			...formatted(o)
		};
		case "image": {
			const asset = typeof o.asset === "string" && isAssetId(o.asset) ? o.asset : fail();
			return {
				...base,
				...extra,
				kind: "image",
				asset
			};
		}
		default: return fail();
	}
};
var transition = (v) => {
	const o = obj(v);
	return {
		effect: oneOf(o.effect, TRANSITIONS),
		duration: num(o.duration, .25, 5)
	};
};
var slide = (v, slideIds) => {
	const o = obj(v);
	const parsed = (Array.isArray(o.elements) && o.elements.length <= LIMITS.elementsPerSlide ? o.elements : fail()).map((e) => element(e, slideIds));
	const elementIds = new Set(parsed.map((e) => e.id));
	if (elementIds.size !== parsed.length) fail();
	return {
		id: id(o.id),
		layout: oneOf(o.layout, LAYOUTS),
		background: color(o.background),
		...o.backgroundImage === void 0 ? {} : { backgroundImage: typeof o.backgroundImage === "string" && isAssetId(o.backgroundImage) ? o.backgroundImage : fail() },
		elements: parsed.map((e) => checkTrigger(e, elementIds)),
		hidden: bool(o.hidden ?? false),
		transition: transition(o.transition ?? {
			effect: "none",
			duration: 1
		}),
		notes: text(o.notes ?? "", LIMITS.notesLength)
	};
};
var parseDeck = (input) => {
	try {
		const o = obj(input);
		const slides = Array.isArray(o.slides) && o.slides.length >= 1 && o.slides.length <= LIMITS.slides ? o.slides : fail();
		const ids = new Set(slides.map((s) => id(obj(s).id)));
		if (ids.size !== slides.length) fail();
		return { slides: slides.map((s) => slide(s, ids)) };
	} catch (e) {
		if (e instanceof Invalid) return null;
		throw e;
	}
};
// src/core/ops.ts
/** Editing operations. Each one returns a new deck and never changes the one it got. */
var counter = 0;
/** A short id, unique within a page. */
var newId = (prefix) => {
	counter += 1;
	return `${prefix}${Date.now().toString(36)}${counter.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
};
var textBox = (role, name, x, y, width, height, style) => ({
	id: newId("t"),
	name,
	kind: "text",
	role,
	text: "",
	x,
	y,
	width,
	height,
	rotation: 0,
	style: {
		...DEFAULT_TEXT_STYLE,
		...style
	}
});
/** The placeholders a layout puts on a new slide, all empty. */
var placeholders = (layout) => {
	const title = (y, h, size) => textBox("title", "Заголовок", 60, y, 840, h, {
		size,
		align: "center"
	});
	switch (layout) {
		case "title": return [title(150, 130, 48), textBox("body", "Підзаголовок", 160, 300, 640, 80, {
			size: 28,
			align: "center",
			color: "#4b5563"
		})];
		case "titleContent": return [title(30, 90, 40), textBox("body", "Текст", 60, 140, 840, 360, { size: 28 })];
		case "twoContent": return [
			title(30, 90, 40),
			textBox("body", "Текст ліворуч", 60, 140, 400, 360, { size: 24 }),
			textBox("body", "Текст праворуч", 500, 140, 400, 360, { size: 24 })
		];
		case "titleOnly": return [title(30, 90, 40)];
		case "blank": return [];
	}
};
var NO_TRANSITION = {
	effect: "none",
	duration: 1
};
var newSlide = (layout, background = "#ffffff") => ({
	id: newId("s"),
	layout,
	background,
	elements: placeholders(layout),
	hidden: false,
	transition: NO_TRANSITION,
	notes: ""
});
var newDeck = (layout = "title") => ({ slides: [newSlide(layout)] });
var replaceSlide = (deck, slideId, f) => ({ slides: deck.slides.map((s) => s.id === slideId ? f(s) : s) });
/**
* A new slide looks like the slide before it, as after a theme in PowerPoint: the same background picture, and the
* colour and font of its title and of its other text.
*/
var followDesign = (slide, before) => {
	const styleOf = (title) => before.elements.find((e) => e.kind === "text" && e.role === "title" === title)?.style;
	const title = styleOf(true);
	const text = before.layout === "title" ? title : styleOf(false) ?? title;
	return {
		...slide,
		...before.backgroundImage === void 0 ? {} : { backgroundImage: before.backgroundImage },
		elements: slide.elements.map((e) => {
			if (e.kind !== "text") return e;
			const from = e.role === "title" ? title : text;
			return from ? {
				...e,
				style: {
					...e.style,
					color: from.color,
					font: from.font
				}
			} : e;
		})
	};
};
/** Inserts a slide after `index` (-1 puts it first). A new slide takes the background of the one before it. */
var addSlide = (deck, index, layout) => {
	if (deck.slides.length >= LIMITS.slides) return {
		deck,
		slideId: deck.slides[index]?.id ?? ""
	};
	const before = deck.slides[index];
	const slide = before ? followDesign(newSlide(layout, before.background), before) : newSlide(layout);
	const withTransition = before ? {
		...slide,
		transition: before.transition
	} : slide;
	return {
		deck: { slides: [
			...deck.slides.slice(0, index + 1),
			withTransition,
			...deck.slides.slice(index + 1)
		] },
		slideId: slide.id
	};
};
var duplicateSlide = (deck, slideId) => {
	const index = deck.slides.findIndex((s) => s.id === slideId);
	const source = deck.slides[index];
	if (!source || deck.slides.length >= LIMITS.slides) return {
		deck,
		slideId
	};
	const ids = new Map(source.elements.map((e) => [e.id, newId(e.kind[0] ?? "e")]));
	const copy = {
		...source,
		id: newId("s"),
		elements: source.elements.map((e) => {
			const trigger = e.animation?.trigger;
			const animation = e.animation && trigger !== void 0 ? { animation: {
				...e.animation,
				trigger: ids.get(trigger) ?? trigger
			} } : {};
			return {
				...e,
				...animation,
				id: ids.get(e.id) ?? e.id
			};
		})
	};
	return {
		deck: { slides: [
			...deck.slides.slice(0, index + 1),
			copy,
			...deck.slides.slice(index + 1)
		] },
		slideId: copy.id
	};
};
/** Removes a slide; the last slide stays (a deck has at least one). Links to it are dropped. */
var deleteSlide = (deck, slideId) => {
	if (deck.slides.length <= 1) return deck;
	return { slides: deck.slides.filter((s) => s.id !== slideId).map((s) => ({
		...s,
		elements: s.elements.map((e) => {
			if (e.link && "slide" in e.link && e.link.slide === slideId) {
				const { link: _dropped, ...rest } = e;
				return rest;
			}
			return e;
		})
	})) };
};
var moveSlide = (deck, from, to) => {
	const moving = deck.slides[from];
	if (!moving || to < 0 || to >= deck.slides.length || from === to) return deck;
	const rest = deck.slides.filter((_, i) => i !== from);
	return { slides: [
		...rest.slice(0, to),
		moving,
		...rest.slice(to)
	] };
};
var updateSlide = (deck, slideId, patch) => replaceSlide(deck, slideId, (s) => ({
	...s,
	...patch
}));
/** Changes the layout and adds the placeholders the slide lacks; what the student made stays. */
var changeLayout = (deck, slideId, layout) => replaceSlide(deck, slideId, (s) => {
	const hasTitle = s.elements.some((e) => e.kind === "text" && e.role === "title");
	const hasBody = s.elements.some((e) => e.kind === "text" && e.role === "body");
	const added = placeholders(layout).filter((p) => p.role === "title" ? !hasTitle : !hasBody);
	return {
		...s,
		layout,
		elements: [...s.elements, ...added].slice(0, LIMITS.elementsPerSlide)
	};
});
var setBackgroundAll = (deck, background) => ({ slides: deck.slides.map((s) => ({
	...s,
	background
})) });
var setTransitionAll = (deck, transition) => ({ slides: deck.slides.map((s) => ({
	...s,
	transition
})) });
var addElement = (deck, slideId, element) => replaceSlide(deck, slideId, (s) => s.elements.length >= LIMITS.elementsPerSlide ? s : {
	...s,
	elements: [...s.elements, element]
});
var updateElement = (deck, slideId, elementId, patch) => replaceSlide(deck, slideId, (s) => ({
	...s,
	elements: s.elements.map((e) => e.id === elementId ? {
		...e,
		...patch,
		id: e.id,
		kind: e.kind
	} : e)
}));
/** Puts new text, style and runs in a text box or a shape; the runs go away when `f` has none. */
var setFormatted = (deck, slideId, elementId, f) => replaceSlide(deck, slideId, (s) => ({
	...s,
	elements: s.elements.map((e) => {
		if (e.id !== elementId || e.kind === "image") return e;
		const { runs: _old, ...rest } = e;
		return {
			...rest,
			text: f.text,
			style: f.style,
			...f.runs ? { runs: f.runs } : {}
		};
	})
}));
/** Drops a field the patch type cannot unset (animation, link, fill). */
var clearElementField = (deck, slideId, elementId, field) => replaceSlide(deck, slideId, (s) => ({
	...s,
	elements: s.elements.map((e) => {
		if (e.id !== elementId) return e;
		const copy = { ...e };
		delete copy[field];
		return copy;
	})
}));
/** Drops the trigger of an animation: the effect goes back to the order of the slide. */
var withoutTrigger = (e) => {
	if (e.animation?.trigger === void 0) return e;
	const { trigger: _dropped, ...animation } = e.animation;
	return {
		...e,
		animation
	};
};
/** Removes an object; effects it triggered go back to the order of the slide. */
var deleteElement = (deck, slideId, elementId) => replaceSlide(deck, slideId, (s) => ({
	...s,
	elements: s.elements.filter((e) => e.id !== elementId).map((e) => e.animation?.trigger === elementId ? withoutTrigger(e) : e)
}));
/** «Тригер › За клацанням на»: the effect of the object waits for a click on `trigger`; `null` puts it back in order. */
var setTrigger = (deck, slideId, elementId, trigger) => replaceSlide(deck, slideId, (s) => {
	if (trigger !== null && !s.elements.some((e) => e.id === trigger)) return s;
	return {
		...s,
		elements: s.elements.map((e) => {
			if (e.id !== elementId || !e.animation) return e;
			return trigger === null ? withoutTrigger(e) : {
				...e,
				animation: {
					...e.animation,
					trigger
				}
			};
		})
	};
});
/** A new name of an object (the «Область виділення» pane); an empty name is refused. */
var renameElement = (deck, slideId, elementId, name) => {
	const clean = name.replace(/\s+/g, " ").trim().slice(0, LIMITS.nameLength);
	return clean === "" ? deck : updateElement(deck, slideId, elementId, { name: clean });
};
/** Moves an element to the top (`front`) or the bottom of the slide. */
var reorderElement = (deck, slideId, elementId, where) => replaceSlide(deck, slideId, (s) => {
	const el = s.elements.find((e) => e.id === elementId);
	if (!el) return s;
	const rest = s.elements.filter((e) => e.id !== elementId);
	return {
		...s,
		elements: where === "front" ? [...rest, el] : [el, ...rest]
	};
});
/** A new text box in the middle of the slide. */
var newTextBox = (text = "") => ({
	...textBox("caption", "Напис", 280, 230, 400, 80, {
		size: 28,
		align: "center"
	}),
	text
});
var newShape = (shape) => {
	const width = shape === "arrow" || shape === "callout" || shape === "rect" || shape === "roundRect" || shape === "line" ? 260 : 180;
	const height = shape === "arrow" ? 110 : shape === "line" ? 24 : 180;
	return {
		id: newId("f"),
		name: SHAPE_NAMES[shape],
		kind: "shape",
		shape,
		x: 480 - width / 2,
		y: 270 - height / 2,
		width,
		height,
		rotation: 0,
		fill: shape === "callout" ? "#ffffff" : "#9ed8f5",
		stroke: "#2563eb",
		text: "",
		style: {
			...DEFAULT_TEXT_STYLE,
			size: 24,
			align: "center"
		}
	};
};
/** A library picture, about a third of the slide high, in the middle. */
var newPicture = (asset, ratio = libraryPicture(asset)?.ratio ?? 1) => {
	const height = Math.round(Math.min(ratio >= 1 ? 300 : 360, 768 / ratio, 324));
	const width = Math.round(height * ratio);
	return {
		id: newId("p"),
		name: libraryPicture(asset)?.name ?? (asset.startsWith("upload:") ? "Моє фото" : "Малюнок"),
		kind: "image",
		asset,
		x: 480 - width / 2,
		y: 270 - height / 2,
		width,
		height,
		rotation: 0
	};
};
var findSlide = (deck, slideId) => deck.slides.find((s) => s.id === slideId);
/** The text of a slide's title placeholder, trimmed; "" when it has none. */
var slideTitle = (slide) => (slide.elements.find((e) => e.kind === "text" && e.role === "title")?.text ?? "").trim();
/** A copy of an object with a new id, moved down and right so the copy does not hide the original. */
var cloneElement = (element, offset) => ({
	...withoutTrigger(element),
	id: newId(element.kind[0] ?? "e"),
	x: element.x + offset,
	y: element.y + offset
});
/** Puts an object at an edge or in the middle of the slide («Вирівняти» in PowerPoint, relative to the slide). */
var alignToSlide = (deck, slideId, elementId, where) => replaceSlide(deck, slideId, (s) => ({
	...s,
	elements: s.elements.map((e) => {
		if (e.id !== elementId) return e;
		switch (where) {
			case "left": return {
				...e,
				x: 0
			};
			case "center": return {
				...e,
				x: Math.round((960 - e.width) / 2)
			};
			case "right": return {
				...e,
				x: 960 - e.width
			};
			case "top": return {
				...e,
				y: 0
			};
			case "middle": return {
				...e,
				y: Math.round((540 - e.height) / 2)
			};
			case "bottom": return {
				...e,
				y: 540 - e.height
			};
		}
	})
}));
/** A picture as the background of a slide; `null` takes it away and leaves the colour. */
var setBackgroundImage = (deck, slideId, asset) => replaceSlide(deck, slideId, (s) => {
	const { backgroundImage: _old, ...rest } = s;
	return asset === null ? rest : {
		...rest,
		backgroundImage: asset
	};
});
/** Gives every slide the background of `source`: the colour and the picture, or no picture. */
var backgroundToAll = (deck, source) => ({ slides: deck.slides.map((s) => {
	const { backgroundImage: _old, ...rest } = s;
	return source.backgroundImage === void 0 ? {
		...rest,
		background: source.background
	} : {
		...rest,
		background: source.background,
		backgroundImage: source.backgroundImage
	};
}) });
/** A theme for the whole deck: the background of every slide, and the colour and font of titles and other text. */
var applyTheme = (deck, theme) => ({ slides: deck.slides.map((s) => {
	const { backgroundImage: _old, ...rest } = s;
	return {
		...rest,
		background: theme.background,
		elements: s.elements.map((e) => e.kind === "text" ? {
			...e,
			style: {
				...e.style,
				font: theme.font,
				color: e.role === "title" ? theme.title : theme.text
			}
		} : e)
	};
}) });
// src/core/goals.ts
var norm = (s) => s.replace(/[’ʼ`]/g, "'").replace(/\s+/g, " ").trim().toLocaleLowerCase("uk");
var roles = (role) => role === void 0 ? null : typeof role === "string" ? [role] : role;
var textsOf = (slide, role) => {
	const wanted = roles(role);
	return slide.elements.filter((e) => e.kind === "text" && (wanted === null || wanted.includes(e.role)));
};
var hex = (c) => [
	1,
	3,
	5
].map((i) => parseInt(c.slice(i, i + 2), 16));
/** Colours count as the same when they are near: a student picks «блакитний» from a palette or a slightly other shade. */
var nearColor = (a, b) => {
	const [r1, g1, b1] = hex(a);
	const [r2, g2, b2] = hex(b);
	return Math.hypot(r1 - r2, g1 - g2, b1 - b2) <= 60;
};
var colorName = (c) => PALETTE.find((p) => nearColor(p.color, c))?.name ?? c;
/** Checks `test` on the slides a goal names. */
var onSlides = (deck, slides, test) => {
	const list = deck.slides;
	if (slides === "any") return list.some(test);
	if (slides === "all") return list.every(test);
	if (typeof slides === "number") {
		const s = list[slides - 1];
		return s !== void 0 && test(s);
	}
	const to = Math.min(slides.to ?? list.length, list.length);
	if (to < slides.from) return false;
	return list.slice(slides.from - 1, to).every(test);
};
var slidesLabel = (slides) => {
	if (slides === "any") return "На слайді";
	if (slides === "all") return "На всіх слайдах";
	if (typeof slides === "number") return `На слайді ${slides}`;
	return slides.to === void 0 ? `На слайдах з ${slides.from}-го` : `На слайдах ${slides.from}–${slides.to}`;
};
var ROLE_WORDS = {
	title: "заголовок",
	body: "текст",
	caption: "напис"
};
var roleWord = (role) => {
	const list = roles(role);
	return list === null ? "напис" : list.map((r) => ROLE_WORDS[r]).join(" або ");
};
var styleWords = (s) => [
	s.bold ? "жирний" : null,
	s.italic ? "курсив" : null,
	s.underline ? "підкреслений" : null,
	s.color ? colorName(s.color) : null,
	s.minSize ? `розмір не менше ${s.minSize}` : null,
	s.font ? `шрифт ${s.font}` : null,
	s.align ? {
		left: "ліворуч",
		center: "по центру",
		right: "праворуч"
	}[s.align] : null
].filter((w) => w !== null).join(", ");
var describeGoal = (goal) => {
	if (goal.text !== void 0) return goal.text;
	switch (goal.type) {
		case "slideCount":
			if (goal.min !== void 0 && goal.max !== void 0) return goal.min === goal.max ? `У презентації ${goal.min} слайдів` : `У презентації від ${goal.min} до ${goal.max} слайдів`;
			return goal.min !== void 0 ? `У презентації не менше ${goal.min} слайдів` : `У презентації не більше ${goal.max ?? 0} слайдів`;
		case "slideOrder": return `Слайди йдуть у порядку: ${goal.titles.join(" → ")}`;
		case "layout": return `${slidesLabel(goal.slides)} макет «${LAYOUT_NAMES[goal.layout]}»`;
		case "text": {
			const where = slidesLabel(goal.slides ?? "any");
			if (goal.equals !== void 0) return `${where} ${roleWord(goal.role)} «${goal.equals}»`;
			if (goal.contains !== void 0) return `${where} ${roleWord(goal.role)} зі словом «${goal.contains}»`;
			return `${where} заповнено ${roleWord(goal.role)}`;
		}
		case "textStyle": return `${slidesLabel(goal.slides ?? "any")} ${roleWord(goal.role)}${goal.contains ? ` «${goal.contains}»` : ""}: ${styleWords(goal.style)}`;
		case "picture": {
			const what = goal.asset ? `малюнок «${libraryPicture(goal.asset)?.name ?? goal.asset}»` : goal.album ? `фото з альбому «${goal.album}»` : "малюнок";
			const size = goal.minWidth ? `, ширший за ${goal.minWidth}` : goal.maxWidth ? `, вужчий за ${goal.maxWidth}` : "";
			const turn = goal.rotation === void 0 ? "" : goal.rotation === 0 ? ", який стоїть рівно" : `, повернутий на ${goal.rotation}°`;
			return `${slidesLabel(goal.slides ?? "any")} є ${what}${size}${goal.keepRatio ? " без спотворення" : ""}${turn}`;
		}
		case "shape": {
			const words = goal.contains !== void 0 ? ` зі словами «${goal.contains}»` : "";
			const color = goal.fill !== void 0 ? `, ${colorName(goal.fill)} колір` : "";
			return `${slidesLabel(goal.slides ?? "any")} є фігура${goal.shape ? ` «${SHAPE_NAMES[goal.shape]}»` : ""}${words}${color}`;
		}
		case "apart": return `${slidesLabel(goal.slides ?? "all")} картинки й фігури не закривають одна одну`;
		case "arrow": return `${slidesLabel(goal.slides ?? "any")} стрілка веде від «${pictureName(goal.from)}» до «${pictureName(goal.to)}»`;
		case "background": return `${slidesLabel(goal.slides ?? "all")} тло ${goal.color ? colorName(goal.color) : "кольорове"}`;
		case "inside": return `${slidesLabel(goal.slides ?? "all")} усі об'єкти в межах слайда`;
		case "transition": return `${slidesLabel(goal.slides ?? "all")} є перехід${goal.effect ? ` «${TRANSITION_NAMES[goal.effect]}»` : ""}`;
		case "animation": return `${slidesLabel(goal.slides ?? "any")} ${goal.kind === "image" ? "малюнок має" : goal.kind === "text" ? "напис має" : "є об'єкт з"} анімацією${goal.group ? ` групи «${GROUP_NAMES[goal.group]}»` : ""}`;
		case "link": {
			const what = goal.contains !== void 0 ? `«${goal.contains}»` : goal.kind !== void 0 ? KIND_WORDS[goal.kind] : "об'єкт";
			const where = goal.to !== void 0 ? ` на слайд «${goal.to}»` : goal.urlContains !== void 0 ? ` на сторінку ${goal.urlContains}` : "";
			return `${slidesLabel(goal.slides ?? "any")} ${what} — посилання${where}`;
		}
		case "trigger": {
			const what = goal.contains !== void 0 ? `«${goal.contains}»` : "об'єкт";
			const by = goal.by !== void 0 ? `«${goal.by}»` : goal.byAsset !== void 0 ? `«${libraryPicture(goal.byAsset)?.name ?? goal.byAsset}»` : "інший об'єкт";
			return `${slidesLabel(goal.slides ?? "any")} анімація ${what} запускається клацанням на ${by}`;
		}
		case "name": {
			const what = goal.asset !== void 0 ? `малюнок «${libraryPicture(goal.asset)?.name ?? goal.asset}»` : goal.kind !== void 0 ? KIND_WORDS[goal.kind] : "об'єкт";
			return `${slidesLabel(goal.slides ?? "any")} ${what} має назву «${goal.equals}»`;
		}
	}
};
var pictureName = (asset) => libraryPicture(asset)?.name ?? asset;
var KIND_WORDS = {
	text: "напис",
	shape: "фігура",
	image: "малюнок"
};
var DEFAULT_HINTS = {
	slideCount: "Новий слайд додає кнопка «Створити слайд» на вкладці «Основне».",
	slideOrder: "Перетягни ескіз слайда в лівій панелі на потрібне місце.",
	layout: "Макет слайда змінює кнопка «Макет» на вкладці «Основне».",
	text: "Клацни двічі по рамці напису і набери текст.",
	textStyle: "Виділи напис і зміни шрифт на вкладці «Основне».",
	picture: "Малюнки є на вкладці «Вставлення» › «Малюнок». Розмір змінюють кутові маркери.",
	shape: "Фігури є на вкладці «Вставлення» › «Фігури». Колір фігури змінює «Основне» › «Заливка».",
	apart: "Перетягни картинку або фігуру на вільне місце. Якщо вона завелика, зменш її кутовим маркером.",
	arrow: "Постав хвіст стрілки біля першого малюнка. Потім тягни круглий маркер над рамкою, щоб повернути стрілку, і кутовий маркер, щоб подовжити її до другого малюнка.",
	background: "Колір тла змінюють на вкладці «Конструктор».",
	inside: "Перетягни об'єкти так, щоб вони не виходили за край слайда.",
	transition: "Перехід вибирають на вкладці «Переходи».",
	animation: "Виділи об'єкт і вибери ефект на вкладці «Анімація».",
	link: "Виділи об'єкт і натисни «Вставлення» › «Посилання». Перевір посилання в показі слайдів (F5).",
	trigger: "Виділи об'єкт з анімацією і вибери «Анімація» › «Тригер» › «За клацанням на» потрібний об'єкт.",
	name: "Відкрий «Основне» › «Область виділення», клацни назву об'єкта й надрукуй нову."
};
var near = (a, b) => norm(a) === norm(b);
var meetsStyle = (t, s) => (s.bold === void 0 || t.style.bold === s.bold) && (s.italic === void 0 || t.style.italic === s.italic) && (s.underline === void 0 || t.style.underline === s.underline) && (s.color === void 0 || nearColor(t.style.color, s.color)) && (s.minSize === void 0 || t.style.size >= s.minSize) && (s.font === void 0 || t.style.font === s.font) && (s.align === void 0 || t.style.align === s.align);
/** Corners of an element's box after rotation about its top-left corner (as Konva rotates). */
var corners = (e) => {
	const a = e.rotation * Math.PI / 180;
	const cos = Math.cos(a);
	const sin = Math.sin(a);
	return [
		[0, 0],
		[e.width, 0],
		[0, e.height],
		[e.width, e.height]
	].map(([dx, dy]) => [e.x + dx * cos - dy * sin, e.y + dx * sin + dy * cos]);
};
/** A few units of slack: a student drags by hand. */
var EDGE_SLACK = 4;
var isInside = (e) => corners(e).every(([x, y]) => x >= -4 && y >= -4 && x <= 960 + EDGE_SLACK && y <= 540 + EDGE_SLACK);
/** An empty placeholder is not shown in the show, so it does not count as sticking out. */
var isVisible = (e) => !(e.kind === "text" && e.text.trim() === "");
var RATIO_SLACK = .08;
/** Degrees a student may miss by when turning a picture with the mouse. */
var TURN_SLACK = 10;
/** The smaller angle between two turns, 0…180. */
var turnGap = (a, b) => {
	const d = ((a - b) % 360 + 360) % 360;
	return Math.min(d, 360 - d);
};
/** The upright box around an element, after rotation. */
var box = (e) => {
	const xs = corners(e).map(([x]) => x);
	const ys = corners(e).map(([, y]) => y);
	return {
		left: Math.min(...xs),
		top: Math.min(...ys),
		right: Math.max(...xs),
		bottom: Math.max(...ys)
	};
};
/** Overlap up to this many units in either direction is not «covering»: edges that touch by hand. */
var OVERLAP_SLACK = 10;
var covers = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > OVERLAP_SLACK && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > OVERLAP_SLACK;
/** How far an end of an arrow may stay from the picture it points to. */
var ARROW_SLACK = 75;
var nearBox = ([x, y], b) => x >= b.left - ARROW_SLACK && x <= b.right + ARROW_SLACK && y >= b.top - ARROW_SLACK && y <= b.bottom + ARROW_SLACK;
/** The tail and the point of an «Стрілка» shape: the middle of its left and right sides, turned with it. */
var arrowEnds = (e) => {
	const a = e.rotation * Math.PI / 180;
	const at = (dx, dy) => [e.x + dx * Math.cos(a) - dy * Math.sin(a), e.y + dx * Math.sin(a) + dy * Math.cos(a)];
	return [at(0, e.height / 2), at(e.width, e.height / 2)];
};
/** The object is named by `word`: its text or its name holds it. `undefined` fits every object. */
var mentions = (e, word) => word === void 0 || norm(e.name).includes(norm(word)) || e.kind !== "image" && norm(e.text).includes(norm(word));
/** A web address as a student reads it: `%D0%9B…` back to letters. */
var readableUrl = (url) => {
	try {
		return decodeURI(url);
	} catch {
		return url;
	}
};
var linkFits = (deck, e, to, urlContains) => {
	const link = e.link;
	if (link === void 0) return false;
	if (to !== void 0) {
		if (!("slide" in link)) return false;
		const target = deck.slides.find((s) => s.id === link.slide);
		return target !== void 0 && near(slideTitle(target), to);
	}
	if (urlContains !== void 0) return "url" in link && norm(readableUrl(link.url)).includes(norm(urlContains));
	return true;
};
var check = (deck, goal) => {
	switch (goal.type) {
		case "slideCount": return deck.slides.length >= (goal.min ?? 0) && deck.slides.length <= (goal.max ?? Infinity);
		case "slideOrder": {
			const titles = deck.slides.map((s) => norm(slideTitle(s)));
			const positions = goal.titles.map((t) => titles.indexOf(norm(t)));
			return positions.every((p, i) => p >= 0 && (i === 0 || p > (positions[i - 1] ?? -1)));
		}
		case "layout": return onSlides(deck, goal.slides, (s) => s.layout === goal.layout);
		case "text": return onSlides(deck, goal.slides ?? "any", (s) => textsOf(s, goal.role).some((t) => goal.equals !== void 0 ? near(t.text, goal.equals) : goal.contains !== void 0 ? norm(t.text).includes(norm(goal.contains)) : t.text.trim() !== ""));
		case "textStyle": return onSlides(deck, goal.slides ?? "any", (s) => textsOf(s, goal.role).some((t) => t.text.trim() !== "" && (goal.contains === void 0 || norm(t.text).includes(norm(goal.contains))) && meetsStyle(t, goal.style)));
		case "picture": return onSlides(deck, goal.slides ?? "any", (s) => s.elements.some((e) => {
			if (e.kind !== "image") return false;
			const pic = libraryPicture(e.asset);
			if (goal.asset !== void 0 && e.asset !== goal.asset) return false;
			if (goal.album !== void 0 && pic?.album !== goal.album) return false;
			if (goal.minWidth !== void 0 && e.width < goal.minWidth) return false;
			if (goal.maxWidth !== void 0 && e.width > goal.maxWidth) return false;
			if (goal.keepRatio && pic && Math.abs(e.width / e.height - pic.ratio) / pic.ratio > RATIO_SLACK) return false;
			if (goal.rotation !== void 0 && turnGap(e.rotation, goal.rotation) > TURN_SLACK) return false;
			return true;
		}));
		case "shape": return onSlides(deck, goal.slides ?? "any", (s) => s.elements.some((e) => e.kind === "shape" && (goal.shape === void 0 || e.shape === goal.shape) && (goal.contains === void 0 || norm(e.text).includes(norm(goal.contains))) && (goal.fill === void 0 || nearColor(e.fill, goal.fill))));
		case "apart": return onSlides(deck, goal.slides ?? "all", (s) => {
			const boxes = s.elements.filter((e) => e.kind !== "text").map(box);
			return boxes.every((a, i) => boxes.slice(i + 1).every((b) => !covers(a, b)));
		});
		case "arrow": return onSlides(deck, goal.slides ?? "any", (s) => {
			const from = s.elements.find((e) => e.kind === "image" && e.asset === goal.from);
			const to = s.elements.find((e) => e.kind === "image" && e.asset === goal.to);
			if (from === void 0 || to === void 0) return false;
			return s.elements.some((e) => {
				if (e.kind !== "shape" || e.shape !== "arrow") return false;
				const [tail, point] = arrowEnds(e);
				return nearBox(tail, box(from)) && nearBox(point, box(to));
			});
		});
		case "background": return onSlides(deck, goal.slides ?? "all", (s) => goal.color === void 0 ? !nearColor(s.background, "#ffffff") : nearColor(s.background, goal.color));
		case "inside": return onSlides(deck, goal.slides ?? "all", (s) => s.elements.filter(isVisible).every(isInside));
		case "transition": return onSlides(deck, goal.slides ?? "all", (s) => goal.effect === void 0 ? s.transition.effect !== "none" : s.transition.effect === goal.effect);
		case "animation": return onSlides(deck, goal.slides ?? "any", (s) => s.elements.some((e) => e.animation !== void 0 && (goal.kind === void 0 || e.kind === goal.kind) && (goal.group === void 0 || e.animation.group === goal.group) && (goal.effect === void 0 || e.animation.effect === goal.effect)));
		case "link": return onSlides(deck, goal.slides ?? "any", (s) => s.elements.some((e) => (goal.kind === void 0 || e.kind === goal.kind) && mentions(e, goal.contains) && linkFits(deck, e, goal.to, goal.urlContains)));
		case "trigger": return onSlides(deck, goal.slides ?? "any", (s) => s.elements.some((e) => {
			const a = e.animation;
			if (a?.trigger === void 0 || !mentions(e, goal.contains) || goal.group !== void 0 && a.group !== goal.group) return false;
			const by = s.elements.find((t) => t.id === a.trigger);
			return by !== void 0 && mentions(by, goal.by) && (goal.byAsset === void 0 || by.kind === "image" && by.asset === goal.byAsset);
		}));
		case "name": return onSlides(deck, goal.slides ?? "any", (s) => s.elements.some((e) => (goal.kind === void 0 || e.kind === goal.kind) && (goal.asset === void 0 || e.kind === "image" && e.asset === goal.asset) && near(e.name, goal.equals)));
	}
};
var checkGoals = (deck, goals) => goals.map((goal) => ({
	goal,
	ok: check(deck, goal),
	text: describeGoal(goal),
	hint: goal.hint ?? DEFAULT_HINTS[goal.type]
}));
var allMet = (results) => results.length > 0 && results.every((r) => r.ok);
// src/core/start.ts
/** Builds the starting deck of a scenario from a short description. Ids are fixed (`s1`, `s1-t1`…) so tests can name them. */
var fill = (box, text) => text === void 0 ? box : {
	...box,
	text
};
var buildSlide = (spec, index) => {
	const sid = `s${index + 1}`;
	const boxes = placeholders(spec.layout).map((p, i) => ({
		...fill(p, p.role === "title" ? spec.title : p.role === "body" && i === placeholders(spec.layout).findIndex((q) => q.role === "body") ? spec.body : void 0),
		id: `${sid}-t${i + 1}`
	}));
	const pictures = (spec.pictures ?? []).map((p, i) => {
		const height = p.height ?? 200;
		return {
			id: `${sid}-p${i + 1}`,
			name: p.name ?? libraryPicture(p.asset)?.name ?? "Малюнок",
			kind: "image",
			asset: p.asset,
			x: p.x,
			y: p.y,
			width: Math.round(height * (libraryPicture(p.asset)?.ratio ?? 1)),
			height,
			rotation: p.rotation ?? 0
		};
	});
	const texts = (spec.texts ?? []).map((t, i) => ({
		id: `${sid}-c${i + 1}`,
		name: t.name ?? `Напис ${i + 1}`,
		kind: "text",
		role: "caption",
		text: t.text,
		x: t.x,
		y: t.y,
		width: t.width,
		height: t.height ?? 50,
		rotation: 0,
		style: {
			...DEFAULT_TEXT_STYLE,
			size: t.size ?? 28,
			align: "center",
			color: t.color ?? DEFAULT_TEXT_STYLE.color
		},
		...t.fill === void 0 ? {} : { fill: t.fill }
	}));
	const shapes = (spec.shapes ?? []).map((f, i) => ({
		id: `${sid}-f${i + 1}`,
		name: f.name ?? `Фігура ${i + 1}`,
		kind: "shape",
		shape: f.shape,
		x: f.x,
		y: f.y,
		width: f.width,
		height: f.height,
		rotation: 0,
		fill: f.fill ?? "#9ed8f5",
		stroke: "#2563eb",
		text: f.text,
		style: {
			...DEFAULT_TEXT_STYLE,
			size: 24,
			align: "center"
		}
	}));
	return {
		id: sid,
		layout: spec.layout,
		background: spec.background ?? "#ffffff",
		elements: [
			...boxes,
			...pictures,
			...shapes,
			...texts
		],
		hidden: false,
		transition: {
			effect: "none",
			duration: 1
		},
		notes: ""
	};
};
/** An empty list gives one title slide. */
var buildDeck = (specs) => ({ slides: (specs.length > 0 ? specs : [{ layout: "title" }]).map(buildSlide) });
// src/scenarios/grade4.ts
/**
* Exercises for grade 4, topic «Графічні об'єкти на слайдах» (textbook «Інформатика 4», Корнієнко та ін., Ранок,
* pp. 110–113): a callout with the words of a hero, the size and the place of a photo, an arrow turned towards a
* picture, and a picture turned straight. The hero is the hamster Бублик from the lesson text.
*/
var grade4Pictures = [
	{
		id: "g4-hamster-says",
		grade: 4,
		title: "Бублик говорить",
		topic: "pictures",
		summary: "Намалювати виноску зі словами героя.",
		passports: ["inf4-25"],
		task: [
			"Відкрий вкладку «Вставлення», натисни «Фігури» і вибери «Виноска».",
			"Клацни двічі всередині виноски й надрукуй: Я люблю моркву!",
			"Перетягни виноску праворуч від Бублика, щоб вона його не закривала."
		],
		start: [{
			layout: "titleOnly",
			title: "Хом'як Бублик",
			pictures: [{
				asset: "library:hamster",
				x: 100,
				y: 180,
				height: 280
			}]
		}],
		goals: [
			{
				type: "shape",
				slides: 1,
				shape: "callout",
				text: "На слайді є виноска",
				hint: "Виноска — фігура з хвостиком. Вона є на вкладці «Вставлення» › «Фігури»."
			},
			{
				type: "shape",
				slides: 1,
				shape: "callout",
				contains: "люблю моркву",
				text: "У виносці слова «Я люблю моркву!»",
				hint: "Клацни двічі всередині виноски, щоб писати в ній. Слова мають бути саме у виносці, а не в окремому написі."
			},
			{
				type: "apart",
				slides: 1,
				text: "Виноска не закриває Бублика",
				hint: "Тягни виноску за її середину на вільне місце праворуч від Бублика."
			},
			{
				type: "inside",
				slides: 1
			}
		]
	},
	{
		id: "g4-hamster-fit",
		grade: 4,
		title: "Фото завелике",
		topic: "pictures",
		summary: "Зменшити фото без спотворення і перемістити його.",
		passports: ["inf4-25"],
		task: [
			"Фото Бублика завелике: воно залазить під виноску.",
			"Клацни по фото і потягни кутовий маркер до середини фото, щоб воно стало приблизно вдвічі меншим.",
			"Перетягни фото ліворуч, щоб виноску було добре видно.",
			"Бублик не має стати «товстим» чи «худим»."
		],
		start: [{
			layout: "titleOnly",
			title: "Бублик обідає",
			pictures: [{
				asset: "library:hamster",
				x: 180,
				y: 40,
				height: 480
			}],
			shapes: [{
				shape: "callout",
				text: "Де моя морква?",
				x: 580,
				y: 150,
				width: 320,
				height: 170,
				name: "Виноска",
				fill: "#ffffff"
			}]
		}],
		goals: [
			{
				type: "picture",
				slides: 1,
				asset: "library:hamster",
				maxWidth: 300,
				text: "Фото Бублика стало приблизно вдвічі меншим",
				hint: "Тягни кутовий маркер до середини фото, доки фото не стане приблизно вдвічі меншим."
			},
			{
				type: "picture",
				slides: 1,
				asset: "library:hamster",
				keepRatio: true,
				text: "Бублик не сплющився",
				hint: "Тягни саме за кутовий маркер, а не за бічний: так пропорції не зміняться."
			},
			{
				type: "apart",
				slides: 1,
				text: "Фото не закриває виноску",
				hint: "Перетягни фото за його середину ліворуч, подалі від виноски."
			},
			{
				type: "inside",
				slides: 1
			}
		]
	},
	{
		id: "g4-arrow-bowl",
		grade: 4,
		title: "Стрілка до миски",
		topic: "pictures",
		summary: "Намалювати стрілку, повернути її і змінити колір.",
		passports: ["inf4-25"],
		task: [
			"Відкрий «Вставлення» › «Фігури» і вибери «Стрілка».",
			"Перетягни стрілку так, щоб її хвіст був біля Бублика.",
			"Потягни круглий маркер над рамкою і поверни стрілку так, щоб вона показувала на миску.",
			"Якщо стрілка закоротка, подовж її маркером, щоб вістря дійшло до миски.",
			"На вкладці «Основне» натисни «Заливка» і вибери червоний колір."
		],
		start: [{
			layout: "titleOnly",
			title: "Де обід Бублика?",
			pictures: [{
				asset: "library:hamster",
				x: 700,
				y: 130,
				height: 180
			}, {
				asset: "library:bowl",
				x: 120,
				y: 380,
				height: 130
			}]
		}],
		goals: [
			{
				type: "arrow",
				slides: 1,
				from: "library:hamster",
				to: "library:bowl"
			},
			{
				type: "shape",
				slides: 1,
				shape: "arrow",
				fill: "#dc2626",
				text: "Стрілка червона",
				hint: "Виділи стрілку. Потім на вкладці «Основне» натисни «Заливка» і вибери червоний колір."
			},
			{
				type: "inside",
				slides: 1
			}
		]
	},
	{
		id: "g4-rocket-up",
		grade: 4,
		title: "Ракета злітає",
		topic: "pictures",
		summary: "Повернути малюнок і додати ще один.",
		passports: ["inf4-25"],
		task: [
			"Ракета лежить на боці. Клацни по ній і потягни круглий маркер обертання, щоб ракета летіла носом угору.",
			"Встав малюнок «Планета»: «Вставлення» › «Малюнок», альбом «Космос».",
			"Перетягни планету так, щоб вона не закривала ракету й не виходила за край слайда. Якщо місця мало, зменш планету кутовим маркером."
		],
		start: [{
			layout: "titleOnly",
			title: "Політ у космос",
			background: "#9ed8f5",
			pictures: [{
				asset: "library:rocket",
				x: 560,
				y: 220,
				height: 300,
				rotation: 90
			}]
		}],
		goals: [
			{
				type: "picture",
				slides: 1,
				asset: "library:rocket",
				rotation: 0,
				text: "Ракета летить носом угору",
				hint: "Круглий маркер обертання є над рамкою ракети. Тягни його, доки ракета не стане рівно, носом угору."
			},
			{
				type: "picture",
				slides: 1,
				asset: "library:planet",
				hint: "На вкладці «Вставлення» натисни «Малюнок» і в альбомі «Космос» вибери «Планета»."
			},
			{
				type: "apart",
				slides: 1,
				text: "Планета не закриває ракету",
				hint: "Перетягни планету на вільне місце. Якщо вона завелика, зменш її кутовим маркером."
			},
			{
				type: "inside",
				slides: 1
			}
		]
	}
];
// src/scenarios/grade7.ts
/** Background of the menu items and the quiz answers: they read as buttons. */
var CREAM = "#fef3c7";
/**
* Exercises for grade 7 (textbook «Інформатика 7», Ривкінд Й. Я. та ін., Генеза, §3.1–3.2): presentations with
* branches (links to slides and pages) and triggers.
*/
var grade7 = [
	{
		id: "g7-lviv-menu",
		grade: 7,
		title: "Меню екскурсії Львовом",
		topic: "links",
		summary: "Слайд-меню: написи ведуть на слайди, кнопки повертають до меню.",
		passports: ["inf7-14"],
		task: [
			"На слайді 2 виділи напис «Ринкова площа».",
			"Натисни «Вставлення» › «Посилання» і вибери слайд «Ринкова площа».",
			"Так само зроби посилання з написів «Оперний театр» і «Високий замок» на їхні слайди.",
			"На кожен зі слайдів 3–5 додай фігуру-кнопку «До меню» і зроби її посиланням на слайд «Куди підемо?».",
			"Перевір у показі (F5): клацання на напис веде на слайд, а кнопка — назад до меню."
		],
		start: [
			{
				layout: "title",
				title: "Наш Львів",
				body: "Екскурсія 7 класу"
			},
			{
				layout: "titleOnly",
				title: "Куди підемо?",
				texts: [
					{
						text: "Ринкова площа",
						x: 300,
						y: 170,
						width: 360,
						name: "Напис 1",
						fill: CREAM
					},
					{
						text: "Оперний театр",
						x: 300,
						y: 270,
						width: 360,
						name: "Напис 2",
						fill: CREAM
					},
					{
						text: "Високий замок",
						x: 300,
						y: 370,
						width: 360,
						name: "Напис 3",
						fill: CREAM
					}
				]
			},
			{
				layout: "titleContent",
				title: "Ринкова площа",
				body: "Серце старого Львова.\nПосередині стоїть ратуша з вежею."
			},
			{
				layout: "titleContent",
				title: "Оперний театр",
				body: "Одна з найкрасивіших будівель міста.\nЙому понад сто років."
			},
			{
				layout: "titleContent",
				title: "Високий замок",
				body: "Гора в центрі Львова.\nЗ неї видно все місто."
			}
		],
		goals: [
			{
				type: "link",
				slides: 2,
				contains: "Ринкова площа",
				to: "Ринкова площа",
				hint: "Виділи напис «Ринкова площа» (не заголовок) і в «Посилання» вибери слайд 3."
			},
			{
				type: "link",
				slides: 2,
				contains: "Оперний театр",
				to: "Оперний театр",
				hint: "Напис «Оперний театр» має вести на слайд «Оперний театр»."
			},
			{
				type: "link",
				slides: 2,
				contains: "Високий замок",
				to: "Високий замок",
				hint: "Напис «Високий замок» має вести на слайд «Високий замок»."
			},
			{
				type: "link",
				slides: {
					from: 3,
					to: 5
				},
				kind: "shape",
				to: "Куди підемо?",
				text: "На слайдах 3–5 є фігура-кнопка, що веде на слайд «Куди підемо?»",
				hint: "Фігури є на вкладці «Вставлення» › «Фігури». Кнопка потрібна на кожному зі слайдів 3, 4 і 5: її можна скопіювати (Ctrl+C) і вставити (Ctrl+V)."
			}
		]
	},
	{
		id: "g7-kyiv-web",
		grade: 7,
		title: "Посилання на сайти",
		topic: "links",
		summary: "Зовнішні посилання на статті Вікіпедії і кнопка на початок.",
		passports: ["inf7-14"],
		task: [
			"На слайді 2 виділи напис «Київ у Вікіпедії».",
			"Натисни «Вставлення» › «Посилання» і в поле адреси введи: https://uk.wikipedia.org/wiki/Київ",
			"Зроби значок-серце «Гімн» посиланням на https://uk.wikipedia.org/wiki/Гімн_України",
			"Додай на слайд 2 фігуру-кнопку «На початок» з посиланням на слайд «Столиця України».",
			"Перевір у показі (F5): перед переходом на інший сайт тренажер питає дозволу."
		],
		start: [{
			layout: "title",
			title: "Столиця України",
			body: "Київ"
		}, {
			layout: "titleOnly",
			title: "Дізнайся більше",
			texts: [{
				text: "Київ у Вікіпедії",
				x: 120,
				y: 200,
				width: 400,
				name: "Напис 1",
				fill: CREAM
			}],
			shapes: [{
				shape: "heart",
				text: "Гімн",
				x: 620,
				y: 160,
				width: 180,
				height: 160,
				name: "Значок гімну",
				fill: "#facc15"
			}]
		}],
		goals: [
			{
				type: "link",
				slides: 2,
				contains: "Київ у Вікіпедії",
				urlContains: "wikipedia.org/wiki/Київ",
				hint: "Адреса має бути https://uk.wikipedia.org/wiki/Київ. Виділи саме напис, а не заголовок слайда."
			},
			{
				type: "link",
				slides: 2,
				kind: "shape",
				contains: "Гімн",
				urlContains: "wikipedia.org/wiki/Гімн",
				text: "На слайді 2 значок «Гімн» — посилання на статтю «Гімн України»",
				hint: "Виділи серце «Гімн» і введи адресу https://uk.wikipedia.org/wiki/Гімн_України"
			},
			{
				type: "link",
				slides: 2,
				kind: "shape",
				to: "Столиця України",
				text: "На слайді 2 є фігура-кнопка, що веде на слайд «Столиця України»",
				hint: "Додай фігуру («Вставлення» › «Фігури»), надрукуй у ній «На початок» і в «Посилання» вибери слайд 1."
			}
		]
	},
	{
		id: "g7-star-quiz",
		grade: 7,
		title: "Вікторина з тригерами",
		topic: "links",
		summary: "Перейменувати малюнки й зробити їх тригерами для відповідей.",
		passports: ["inf7-15"],
		task: [
			"Відкрий «Основне» › «Область виділення» і перейменуй малюнки: Ракета, Сонце, Планета.",
			"Додай кожному з трьох написів унизу ефект входу, наприклад «Вицвітання».",
			"Виділи напис під малюнком і вибери «Анімація» › «Тригер» › «За клацанням на» — цей малюнок. Так зроби для всіх трьох написів.",
			"Перевір у показі (F5): клацни на Сонце — з'явиться «Правильно!», клацни на ракету — «Спробуй ще»."
		],
		start: [{
			layout: "titleOnly",
			title: "Що з цього — зоря?",
			pictures: [
				{
					asset: "library:rocket",
					x: 110,
					y: 170,
					height: 220,
					name: "Малюнок 1"
				},
				{
					asset: "library:sun",
					x: 380,
					y: 180,
					height: 200,
					name: "Малюнок 2"
				},
				{
					asset: "library:planet",
					x: 660,
					y: 200,
					height: 160,
					name: "Малюнок 3"
				}
			],
			texts: [
				{
					text: "Спробуй ще",
					x: 60,
					y: 420,
					width: 240,
					height: 44,
					size: 24,
					name: "Напис 1",
					fill: CREAM
				},
				{
					text: "Правильно! Сонце — зоря.",
					x: 320,
					y: 420,
					width: 320,
					height: 44,
					size: 24,
					name: "Напис 2",
					fill: "#dcfce7"
				},
				{
					text: "Спробуй ще",
					x: 660,
					y: 420,
					width: 240,
					height: 44,
					size: 24,
					name: "Напис 3",
					fill: CREAM
				}
			]
		}],
		goals: [
			{
				type: "name",
				slides: 1,
				asset: "library:rocket",
				equals: "Ракета",
				text: "Малюнок ракети має назву «Ракета»"
			},
			{
				type: "name",
				slides: 1,
				asset: "library:sun",
				equals: "Сонце",
				text: "Малюнок сонця має назву «Сонце»"
			},
			{
				type: "name",
				slides: 1,
				asset: "library:planet",
				equals: "Планета",
				text: "Малюнок планети має назву «Планета»"
			},
			{
				type: "trigger",
				slides: 1,
				contains: "Правильно",
				group: "entrance",
				byAsset: "library:sun",
				text: "Напис «Правильно!» з'являється після клацання на сонце",
				hint: "Спершу дай напису «Правильно!» ефект входу, потім «Тригер» › «За клацанням на» › Сонце."
			},
			{
				type: "trigger",
				slides: 1,
				contains: "Спробуй",
				group: "entrance",
				byAsset: "library:rocket",
				text: "Напис «Спробуй ще» під ракетою з'являється після клацання на ракету",
				hint: "Напис «Спробуй ще» під ракетою має з'являтися після клацання на ракету."
			},
			{
				type: "trigger",
				slides: 1,
				contains: "Спробуй",
				group: "entrance",
				byAsset: "library:planet",
				text: "Напис «Спробуй ще» під планетою з'являється після клацання на планету",
				hint: "Напис «Спробуй ще» під планетою має з'являтися після клацання на планету."
			}
		]
	},
	{
		id: "g7-riddles",
		grade: 7,
		title: "Загадки з відгадками",
		topic: "links",
		summary: "Відгадка з'являється після клацання на свою загадку.",
		passports: ["inf7-15"],
		task: [
			"Додай написам «Клавіатура» і «Мишка» ефект входу, наприклад «Масштабування».",
			"Для напису «Клавіатура» вибери «Анімація» › «Тригер» › «За клацанням на» › «Загадка 1».",
			"Для напису «Мишка» вибери тригер «Загадка 2».",
			"Перевір у показі (F5): відгадка з'являється, лише коли клацнеш на її загадку."
		],
		start: [{
			layout: "titleOnly",
			title: "Відгадай загадки",
			shapes: [{
				shape: "roundRect",
				text: "Має клавіші, але це не піаніно.",
				x: 60,
				y: 170,
				width: 400,
				height: 150,
				name: "Загадка 1"
			}, {
				shape: "roundRect",
				text: "Має хвіст, але не тварина. Бігає по столу.",
				x: 500,
				y: 170,
				width: 400,
				height: 150,
				name: "Загадка 2"
			}],
			texts: [{
				text: "Клавіатура",
				x: 110,
				y: 360,
				width: 300,
				name: "Відгадка 1",
				fill: "#dcfce7"
			}, {
				text: "Мишка",
				x: 550,
				y: 360,
				width: 300,
				name: "Відгадка 2",
				fill: "#dcfce7"
			}]
		}],
		goals: [{
			type: "trigger",
			slides: 1,
			contains: "Клавіатура",
			group: "entrance",
			by: "Загадка 1",
			text: "Відгадка «Клавіатура» з'являється після клацання на «Загадка 1»",
			hint: "Виділи «Клавіатура», дай ефект входу, потім «Тригер» › «Загадка 1»."
		}, {
			type: "trigger",
			slides: 1,
			contains: "Мишка",
			group: "entrance",
			by: "Загадка 2",
			text: "Відгадка «Мишка» з'являється після клацання на «Загадка 2»",
			hint: "Виділи «Мишка», дай ефект входу, потім «Тригер» › «Загадка 2»."
		}]
	}
];
// src/scenarios/index.ts
/** Exercises for grades 3–4 (textbooks «Я досліджую світ 3» and «Інформатика 4», Корнієнко та ін., Ранок), then grade 7. */
var scenarios = [
	{
		id: "g3-autumn-slide",
		grade: 3,
		title: "Слайд «Осінь»",
		topic: "slides",
		summary: "Додай новий слайд і підпиши його.",
		passports: ["inf3-20", "inf3-21"],
		task: [
			"Натисни «Створити слайд» і вибери макет «Заголовок і об'єкт».",
			"Клацни двічі в рамку заголовка нового слайда й надрукуй: Осінь",
			"У рамку тексту надрукуй, що буває восени."
		],
		start: [{
			layout: "title",
			title: "Пори року",
			body: "Учень 3 класу"
		}],
		goals: [
			{
				type: "slideCount",
				min: 2
			},
			{
				type: "layout",
				slides: 2,
				layout: "titleContent"
			},
			{
				type: "text",
				slides: 2,
				role: "title",
				equals: "Осінь",
				hint: "Заголовок другого слайда має бути «Осінь», без лапок."
			},
			{
				type: "text",
				slides: 2,
				role: "body"
			}
		]
	},
	{
		id: "g3-seasons-order",
		grade: 3,
		title: "Пори року по черзі",
		topic: "slides",
		summary: "Переставити слайди в правильному порядку.",
		passports: ["inf3-20"],
		task: ["Слайди переплуталися.", "Перетягни ескізи ліворуч так, щоб після титульного слайда йшли: Зима, Весна, Літо, Осінь."],
		start: [
			{
				layout: "title",
				title: "Пори року"
			},
			{
				layout: "titleOnly",
				title: "Літо",
				background: "#fef3c7",
				pictures: [{
					asset: "library:sun",
					x: 380,
					y: 180
				}]
			},
			{
				layout: "titleOnly",
				title: "Зима",
				background: "#9ed8f5",
				pictures: [{
					asset: "library:snowman",
					x: 405,
					y: 170,
					height: 260
				}]
			},
			{
				layout: "titleOnly",
				title: "Осінь",
				background: "#fde68a",
				pictures: [{
					asset: "library:leaf",
					x: 380,
					y: 180
				}]
			},
			{
				layout: "titleOnly",
				title: "Весна",
				background: "#dcfce7",
				pictures: [{
					asset: "library:flower",
					x: 405,
					y: 170,
					height: 260
				}]
			}
		],
		goals: [{
			type: "slideCount",
			min: 5,
			max: 5,
			hint: "Не додавай і не видаляй слайди, лише переставляй."
		}, {
			type: "slideOrder",
			titles: [
				"Пори року",
				"Зима",
				"Весна",
				"Літо",
				"Осінь"
			]
		}]
	},
	{
		id: "g3-big-snowman",
		grade: 3,
		title: "Більший сніговик",
		topic: "pictures",
		summary: "Збільшити малюнок, не спотворивши його.",
		passports: ["inf3-22"],
		task: [
			"Клацни по сніговику: навколо з'являться маркери.",
			"Потягни за кутовий маркер, щоб сніговик став більшим (вище половини слайда).",
			"Сніговик має лишитися на слайді й не стати «товстим» чи «худим»."
		],
		start: [{
			layout: "titleOnly",
			title: "Зима",
			background: "#9ed8f5",
			pictures: [{
				asset: "library:snowman",
				x: 60,
				y: 300,
				height: 120
			}]
		}],
		goals: [
			{
				type: "picture",
				slides: 1,
				asset: "library:snowman",
				minWidth: 210,
				text: "Сніговик став більшим",
				hint: "Тягни за кутовий маркер від центру назовні."
			},
			{
				type: "picture",
				slides: 1,
				asset: "library:snowman",
				keepRatio: true,
				hint: "Тягни саме за кутовий маркер, а не за бічний: так пропорції не зміняться."
			},
			{
				type: "inside",
				slides: 1
			}
		]
	},
	{
		id: "g3-photo-album",
		grade: 3,
		title: "Фотоальбом «Екскурсія»",
		topic: "pictures",
		summary: "Зібрати фотоальбом з підписами.",
		passports: ["inf3-23"],
		task: [
			"Додай 3 нові слайди.",
			"На кожен встав фото з альбому «Екскурсія» (Вставлення › Малюнок).",
			"Під кожним фото додай напис (Вставлення › Напис) і підпиши, що на фото."
		],
		start: [{
			layout: "title",
			title: "Наша екскурсія",
			body: "3-А клас"
		}],
		goals: [
			{
				type: "slideCount",
				min: 4
			},
			{
				type: "picture",
				slides: { from: 2 },
				album: "Екскурсія",
				text: "На кожному новому слайді є фото з екскурсії"
			},
			{
				type: "text",
				slides: { from: 2 },
				role: [
					"caption",
					"body",
					"title"
				],
				text: "На кожному новому слайді є підпис"
			},
			{
				type: "inside",
				slides: "all"
			}
		]
	},
	{
		id: "g4-sky-background",
		grade: 4,
		title: "Тло як небо",
		topic: "design",
		summary: "Змінити тло всіх слайдів.",
		passports: ["inf4-23"],
		task: ["Відкрий вкладку «Конструктор».", "Вибери блакитне тло й натисни «Застосувати до всіх»."],
		start: [
			{
				layout: "title",
				title: "Космос",
				body: "Розповідь про ракети"
			},
			{
				layout: "titleOnly",
				title: "Ракета",
				pictures: [{
					asset: "library:rocket",
					x: 400,
					y: 150,
					height: 300
				}]
			},
			{
				layout: "titleOnly",
				title: "Планети",
				pictures: [{
					asset: "library:planet",
					x: 340,
					y: 170
				}]
			}
		],
		goals: [{
			type: "background",
			slides: "all",
			color: "#9ed8f5",
			hint: "На вкладці «Конструктор» вибери блакитний колір і натисни «Застосувати до всіх»."
		}]
	},
	{
		id: "g4-fair-title",
		grade: 4,
		title: "Запрошення на ярмарок",
		topic: "text",
		summary: "Відформатувати заголовок.",
		passports: ["inf4-24"],
		task: [
			"Виділи заголовок «Шкільний ярмарок».",
			"Зроби його жирним і червоним.",
			"Збільш розмір шрифту до 54 або більше."
		],
		start: [{
			layout: "title",
			title: "Шкільний ярмарок",
			body: "У п'ятницю о 12:00 в актовій залі"
		}],
		goals: [
			{
				type: "textStyle",
				slides: 1,
				role: "title",
				contains: "ярмарок",
				style: {
					bold: true,
					color: "#dc2626"
				}
			},
			{
				type: "textStyle",
				slides: 1,
				role: "title",
				contains: "ярмарок",
				style: { minSize: 54 }
			},
			{
				type: "text",
				slides: 1,
				role: "title",
				equals: "Шкільний ярмарок",
				hint: "Не змінюй слова заголовка, лише його вигляд."
			}
		]
	},
	...grade4Pictures,
	{
		id: "g4-fish-animation",
		grade: 4,
		title: "Риба з'являється",
		topic: "animation",
		summary: "Ефект появи для фото і перехід для слайдів.",
		passports: ["inf4-26"],
		task: [
			"Виділи рибу на другому слайді.",
			"На вкладці «Анімація» вибери ефект входу, наприклад «Виліт».",
			"На вкладці «Переходи» вибери перехід і натисни «Застосувати до всіх».",
			"Переглянь показ (F5)."
		],
		start: [{
			layout: "title",
			title: "Мешканці моря",
			body: "Презентація про рибу"
		}, {
			layout: "titleOnly",
			title: "Риба",
			background: "#9ed8f5",
			pictures: [{
				asset: "library:fish",
				x: 330,
				y: 180
			}]
		}],
		goals: [{
			type: "animation",
			slides: 2,
			kind: "image",
			group: "entrance"
		}, {
			type: "transition",
			slides: "all"
		}]
	},
	...grade7
];
var scenarioById = (id) => scenarios.find((s) => s.id === id);
/** The exercise after `id` in the list, for «Наступна вправа». */
var nextScenario = (id) => scenarios[scenarios.findIndex((s) => s.id === id) + 1];
// src/scenarios/free.ts
/** Free mode: one empty title slide, no task and nothing to check. Use it with `<EduSlides free />`. */
var freeScenario = {
	id: "free",
	grade: 0,
	title: "Вільна презентація",
	task: [],
	start: [{ layout: "title" }],
	goals: []
};
export { runsOf as $, placeholders as A, updateSlide as B, moveSlide as C, TRANSITION_NAMES as Ct, newShape as D, newPicture as E, setFormatted as F, cssFont as G, safeUrl as H, setTransitionAll as I, layoutText as J, formatAll as K, setTrigger as L, reorderElement as M, setBackgroundAll as N, newSlide as O, setBackgroundImage as P, runStyleAt as Q, slideTitle as R, findSlide as S, TRANSITIONS as St, newId as T, listText as Tt, SCRIPT_SCALE as U, parseDeck as V, charStyle as W, rangeStyle as X, pendingStyle as Y, replaceRange as Z, clearElementField as _, SHAPES as _t, buildDeck as a, EFFECTS as at, deleteSlide as b, SLIDE_WIDTH as bt, checkGoals as c, GROUP_NAMES as ct, addElement as d, LIMITS as dt, settle as et, addSlide as f, LINE_SPACINGS as ft, changeLayout as g, SCRIPTS as gt, backgroundToAll as h, RUN_KEYS as ht, scenarios as i, DEFAULT_TEXT_STYLE as it, renameElement as j, newTextBox as k, describeGoal as l, LAYOUTS as lt, applyTheme as m, PALETTE as mt, nextScenario as n, isAssetId as nt, buildSlide as o, EFFECT_NAMES as ot, alignToSlide as p, LISTS as pt, formatRange as q, scenarioById as r, libraryPicture as rt, allMet as s, FONTS as st, freeScenario as t, LIBRARY as tt, nearColor as u, LAYOUT_NAMES as ut, cloneElement as v, SHAPE_NAMES as vt, newDeck as w, isElementOf as wt, duplicateSlide as x, THEMES as xt, deleteElement as y, SLIDE_HEIGHT as yt, updateElement as z };
