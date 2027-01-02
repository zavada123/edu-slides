import { $ as runsOf, B as updateSlide, C as moveSlide, Ct as TRANSITION_NAMES, D as newShape, E as newPicture, F as setFormatted, G as cssFont, H as safeUrl, I as setTransitionAll, J as layoutText, K as formatAll, L as setTrigger, M as reorderElement, P as setBackgroundImage, Q as runStyleAt, R as slideTitle, St as TRANSITIONS, U as SCRIPT_SCALE, V as parseDeck, W as charStyle, X as rangeStyle, Y as pendingStyle, Z as replaceRange, _ as clearElementField, _t as SHAPES, a as buildDeck, at as EFFECTS, b as deleteSlide, c as checkGoals, ct as GROUP_NAMES, d as addElement$1, dt as LIMITS, et as settle, f as addSlide$1, ft as LINE_SPACINGS, g as changeLayout, h as backgroundToAll, i as scenarios, j as renameElement, k as newTextBox, lt as LAYOUTS, m as applyTheme, mt as PALETTE, n as nextScenario, nt as isAssetId, ot as EFFECT_NAMES, p as alignToSlide, q as formatRange, r as scenarioById, rt as libraryPicture, s as allMet, st as FONTS, t as freeScenario, tt as LIBRARY, ut as LAYOUT_NAMES, v as cloneElement, vt as SHAPE_NAMES$1, w as newDeck, x as duplicateSlide, xt as THEMES, y as deleteElement, z as updateElement } from "./free-CLNCPTmr.js";
import { AArrowDown, AArrowUp, AlignCenter, AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal, AlignEndVertical, AlignLeft, AlignRight, AlignStartHorizontal, AlignStartVertical, ArrowLeftToLine, Ban, Baseline, Blend, BringToFront, Camera, CheckCheck, ChevronDown, ChevronUp, Circle, ClipboardPaste, Copy, CopyPlus, Eye, EyeOff, FilePlus, FolderOpen, Heart, Hexagon, Image as Image$1, ImageDown, ImagePlus, Images, Layers, LayoutTemplate, Link, List, ListOrdered, Maximize2, MessageSquare, Minimize2, MonitorPlay, MousePointerClick, MoveRight, NotebookPen, PaintBucket, Palette, PanelLeftClose, PenLine, Play, Presentation, RectangleHorizontal, Redo2, RemoveFormatting, Save, Scissors, SendToBack, Shapes, Slash, SquarePlus, SquareRoundCorner, Star, Subscript, Superscript, Trash2, Triangle, Type, Undo2, UnfoldVertical, X, ZoomIn } from "lucide-react";
import { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { Ellipse, Group, Image as Image$2, Layer, Line, Rect, Shape, Stage, Transformer } from "react-konva";
import { flushSync } from "react-dom";
// src/ui/uploads.ts
/**
* Pictures a student adds from the device: a photo file, a picture pasted from the clipboard or dropped on the slide.
*
* The deck keeps only the id (`upload:<uuid>`), never the picture or its address. The picture itself is drawn again
* on a canvas (so only pixels stay: no SVG, no scripts, no photo location data), made smaller when it is large and kept
* in this browser (IndexedDB). A site that stores files on its server can serve them through `resolveAsset` instead.
*/
/** Types a student may add. SVG is refused: it can carry scripts and links. */
var PICTURE_TYPES = [
	"image/png",
	"image/jpeg",
	"image/webp",
	"image/gif",
	"image/bmp"
];
/** The longer side of a stored picture: enough for a full-screen show, small enough for the browser storage. */
var MAX_SIDE = 1920;
var DB_NAME = "edu-slides";
var STORE = "pictures";
/** Object URLs of the pictures this page already read, by asset id. */
var urls = /* @__PURE__ */ new Map();
var listeners = /* @__PURE__ */ new Set();
var dbPromise = null;
var openDb = () => {
	dbPromise ??= new Promise((resolve, reject) => {
		if (typeof indexedDB === "undefined") {
			reject(/* @__PURE__ */ new Error("no IndexedDB"));
			return;
		}
		const request = indexedDB.open(DB_NAME, 1);
		request.onupgradeneeded = () => {
			if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
		};
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error ?? /* @__PURE__ */ new Error("IndexedDB"));
	}).catch((e) => {
		dbPromise = null;
		throw e;
	});
	return dbPromise;
};
var putBlob = async (asset, blob) => {
	const db = await openDb();
	await new Promise((resolve, reject) => {
		const tx = db.transaction(STORE, "readwrite");
		tx.objectStore(STORE).put(blob, asset);
		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error ?? /* @__PURE__ */ new Error("IndexedDB"));
	});
};
var getBlob = async (asset) => {
	const db = await openDb();
	return new Promise((resolve, reject) => {
		const request = db.transaction(STORE, "readonly").objectStore(STORE).get(asset);
		request.onsuccess = () => resolve(request.result instanceof Blob ? request.result : void 0);
		request.onerror = () => reject(request.error ?? /* @__PURE__ */ new Error("IndexedDB"));
	});
};
var remember = (asset, blob) => {
	const known = urls.get(asset);
	if (known) return known;
	const url = URL.createObjectURL(blob);
	urls.set(asset, url);
	listeners.forEach((f) => f());
	return url;
};
var newAssetId = () => `upload:${typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`}`;
var toBlob = (canvas, type) => new Promise((resolve) => canvas.toBlob(resolve, type, .88));
/** Draws the picture again, at most `MAX_SIDE` on the longer side. PNG and GIF keep transparency, the rest is JPEG. */
var redraw = async (file) => {
	const bitmap = await createImageBitmap(file).catch(() => null);
	if (!bitmap || bitmap.width < 1 || bitmap.height < 1) return null;
	const k = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
	const canvas = document.createElement("canvas");
	canvas.width = Math.max(1, Math.round(bitmap.width * k));
	canvas.height = Math.max(1, Math.round(bitmap.height * k));
	const ctx = canvas.getContext("2d");
	if (!ctx) return null;
	ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
	const ratio = bitmap.width / bitmap.height;
	bitmap.close();
	const blob = await toBlob(canvas, file.type === "image/png" || file.type === "image/gif" || file.type === "image/webp" ? "image/png" : "image/jpeg");
	return blob ? {
		blob,
		ratio
	} : null;
};
var isPictureType = (type) => PICTURE_TYPES.some((t) => t === type);
/** Checks, draws again and keeps a picture of the student. The message is for the student, in Ukrainian. */
var storePicture = async (file, asset = newAssetId()) => {
	if (!isPictureType(file.type)) return {
		ok: false,
		message: "Це не малюнок. Обери файл JPG, PNG, GIF або WebP."
	};
	if (file.size > 20971520) return {
		ok: false,
		message: "Файл завеликий: можна до 20 МБ."
	};
	const drawn = await redraw(file);
	if (!drawn) return {
		ok: false,
		message: "Не вдалося відкрити цей малюнок. Спробуй інший файл."
	};
	remember(asset, drawn.blob);
	await putBlob(asset, drawn.blob).catch(() => void 0);
	return {
		ok: true,
		picture: {
			asset,
			ratio: drawn.ratio
		}
	};
};
/** The stored picture as a file, to save it with the deck. */
var storedPictureBlob = async (asset) => getBlob(asset).catch(() => void 0);
/** The address of a stored picture; reads it from the browser storage the first time. `undefined` while it loads. */
var useStoredPicture = (asset) => {
	const [url, setUrl] = useState(() => asset ? urls.get(asset) : void 0);
	useEffect(() => {
		if (!asset || !asset.startsWith("upload:")) {
			setUrl(void 0);
			return;
		}
		let alive = true;
		const update = () => {
			if (alive) setUrl(urls.get(asset));
		};
		listeners.add(update);
		update();
		if (!urls.has(asset)) getBlob(asset).then((blob) => {
			if (blob) remember(asset, blob);
		}).catch(() => void 0);
		return () => {
			alive = false;
			listeners.delete(update);
		};
	}, [asset]);
	return url;
};
// src/ui/deckFile.ts
/**
* «Файл»: save the deck to a file on the device and open it again, on this or another computer. The file is JSON:
* the deck and the pictures the student added (they live only in this browser otherwise). Opening a file trusts
* nothing in it: the deck goes through `parseDeck`, and every picture is checked and drawn again by `storePicture`.
*/
var FILE_FORMAT = "edu-slides";
/** Ids of the pictures the student added that the deck uses, as objects or as backgrounds. */
var uploadedAssets = (deck) => [...new Set(deck.slides.flatMap((s) => [...s.backgroundImage === void 0 ? [] : [s.backgroundImage], ...s.elements.flatMap((e) => e.kind === "image" ? [e.asset] : [])]).filter((a) => a.startsWith("upload:")))];
var toDataUrl = (blob) => new Promise((resolve, reject) => {
	const reader = new FileReader();
	reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(/* @__PURE__ */ new Error("read"));
	reader.onerror = () => reject(reader.error ?? /* @__PURE__ */ new Error("read"));
	reader.readAsDataURL(blob);
});
/** A data URL of a picture back to a file, without `fetch` (a site's Content Security Policy may forbid `data:` there). */
var fromDataUrl = (value) => {
	if (typeof value !== "string") return null;
	const match = /^data:(image\/(?:png|jpeg|webp|gif|bmp));base64,([A-Za-z0-9+/=]+)$/.exec(value);
	if (!match || match[2] === void 0 || match[1] === void 0) return null;
	if (match[2].length * 3 / 4 > 20971520) return null;
	try {
		const bytes = atob(match[2]);
		const out = new Uint8Array(bytes.length);
		for (let i = 0; i < bytes.length; i++) out[i] = bytes.charCodeAt(i);
		return new Blob([out], { type: match[1] });
	} catch {
		return null;
	}
};
/** A file name from the title of the first slide, without characters that file systems refuse. */
var deckFileName = (deck, extension) => {
	const first = deck.slides[0];
	return `${(first ? slideTitle(first) : "").replace(/[\\/:*?"<>|\u0000-\u001F]/g, "").replace(/\s+/g, " ").trim().slice(0, 60) || "Презентація"}${extension}`;
};
/** Gives the browser a file to save. */
var download = (href, name) => {
	const a = document.createElement("a");
	a.href = href;
	a.download = name;
	a.rel = "noopener";
	document.body.appendChild(a);
	a.click();
	a.remove();
};
var saveDeckFile = async (deck) => {
	const pictures = {};
	for (const asset of uploadedAssets(deck)) {
		const blob = await storedPictureBlob(asset);
		if (blob) pictures[asset] = await toDataUrl(blob);
	}
	const file = new Blob([JSON.stringify({
		format: FILE_FORMAT,
		version: 1,
		deck,
		pictures
	})], { type: "application/json" });
	const url = URL.createObjectURL(file);
	download(url, deckFileName(deck, ".json"));
	window.setTimeout(() => URL.revokeObjectURL(url), 6e4);
};
var isRecord = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var openDeckFile = async (file) => {
	if (file.size > 83886080) return {
		ok: false,
		message: "Файл завеликий."
	};
	let data;
	try {
		data = JSON.parse(await file.text());
	} catch {
		return {
			ok: false,
			message: "Це не файл презентації. Обери файл, який ти зберіг тут кнопкою «Зберегти у файл»."
		};
	}
	const body = isRecord(data) && data.format === "edu-slides" ? data.deck : data;
	const deck = parseDeck(body);
	if (deck === null) return {
		ok: false,
		message: "Не вдалося прочитати презентацію з цього файла."
	};
	const pictures = isRecord(data) && isRecord(data.pictures) ? data.pictures : {};
	let missing = 0;
	for (const asset of uploadedAssets(deck)) {
		const blob = isAssetId(asset) ? fromDataUrl(pictures[asset]) : null;
		if (!(blob ? await storePicture(blob, asset) : null)?.ok) missing += 1;
	}
	return {
		ok: true,
		deck,
		missing
	};
};
// src/core/pptxMotion.ts
var ms = (seconds) => Math.max(1, Math.round(seconds * 1e3));
/** The 2007 speed of a transition, for programs that do not read the exact duration. */
var speed = (seconds) => seconds <= .5 ? "fast" : seconds <= .75 ? "med" : "slow";
/** The direction of `push` and `wipe` is the way the new slide moves: as in the trainer, from the right and from the left. */
var TRANSITION_XML = {
	fade: "<p:fade/>",
	push: "<p:push dir=\"l\"/>",
	wipe: "<p:wipe dir=\"r\"/>",
	zoom: "<p:zoom dir=\"in\"/>"
};
/** `<p:transition>`, with the exact duration for PowerPoint 2010 and later; empty for a slide without a transition. */
var transitionXml = (t) => {
	if (t.effect === "none") return "";
	const effect = TRANSITION_XML[t.effect];
	const spd = speed(t.duration);
	return `<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"><mc:Choice xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" Requires="p14"><p:transition spd="${spd}" p14:dur="${ms(t.duration)}">${effect}</p:transition></mc:Choice><mc:Fallback><p:transition spd="${spd}">${effect}</p:transition></mc:Fallback></mc:AlternateContent>`;
};
/** Preset number, class and subtype of PowerPoint for each effect of the trainer. */
var PRESETS = {
	appear: {
		id: 1,
		cls: "entr",
		subtype: 0
	},
	fade: {
		id: 10,
		cls: "entr",
		subtype: 0
	},
	flyIn: {
		id: 2,
		cls: "entr",
		subtype: 4
	},
	zoomIn: {
		id: 53,
		cls: "entr",
		subtype: 16
	},
	pulse: {
		id: 6,
		cls: "emph",
		subtype: 0
	},
	spin: {
		id: 8,
		cls: "emph",
		subtype: 0
	},
	disappear: {
		id: 1,
		cls: "exit",
		subtype: 0
	},
	fadeOut: {
		id: 10,
		cls: "exit",
		subtype: 0
	},
	flyOut: {
		id: 2,
		cls: "exit",
		subtype: 4
	}
};
var newIds = () => {
	let n = 1;
	return { next: () => ++n };
};
var target = (spid) => `<p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl>`;
var visibility = (ids, spid, value, delay) => `<p:set><p:cBhvr><p:cTn id="${ids.next()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="${delay}"/></p:stCondLst></p:cTn>${target(spid)}<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="${value}"/></p:to></p:set>`;
var fade = (ids, spid, dir, dur) => `<p:animEffect transition="${dir}" filter="fade"><p:cBhvr><p:cTn id="${ids.next()}" dur="${dur}"/>${target(spid)}</p:cBhvr></p:animEffect>`;
var anim = (ids, spid, attr, from, to, dur) => `<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base"><p:cTn id="${ids.next()}" dur="${dur}" fill="hold"/>${target(spid)}<p:attrNameLst><p:attrName>${attr}</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst><p:tav tm="0"><p:val><p:strVal val="${from}"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="${to}"/></p:val></p:tav></p:tavLst></p:anim>`;
/** Below the slide: where «Виліт» starts and ends, as in the trainer. */
var BELOW = "1+#ppt_h/2";
/** The behaviours of one effect. */
var behaviours = (ids, spid, effect, dur) => {
	switch (effect) {
		case "appear": return visibility(ids, spid, "visible", 0);
		case "fade": return visibility(ids, spid, "visible", 0) + fade(ids, spid, "in", dur);
		case "flyIn": return visibility(ids, spid, "visible", 0) + anim(ids, spid, "ppt_x", "#ppt_x", "#ppt_x", dur) + anim(ids, spid, "ppt_y", BELOW, "#ppt_y", dur);
		case "zoomIn": return visibility(ids, spid, "visible", 0) + anim(ids, spid, "ppt_w", "0", "#ppt_w", dur) + anim(ids, spid, "ppt_h", "0", "#ppt_h", dur) + fade(ids, spid, "in", dur);
		case "pulse": return `<p:animScale><p:cBhvr><p:cTn id="${ids.next()}" dur="${Math.max(1, Math.round(dur / 2))}" autoRev="1" fill="hold"/>${target(spid)}</p:cBhvr><p:by x="112000" y="112000"/></p:animScale>`;
		case "spin": return `<p:animRot by="21600000"><p:cBhvr><p:cTn id="${ids.next()}" dur="${dur}" fill="hold"/>${target(spid)}<p:attrNameLst><p:attrName>r</p:attrName></p:attrNameLst></p:cBhvr></p:animRot>`;
		case "disappear": return visibility(ids, spid, "hidden", 0);
		case "fadeOut": return fade(ids, spid, "out", dur) + visibility(ids, spid, "hidden", Math.max(0, dur - 1));
		case "flyOut": return anim(ids, spid, "ppt_x", "#ppt_x", "#ppt_x", dur) + anim(ids, spid, "ppt_y", "#ppt_y", BELOW, dur) + visibility(ids, spid, "hidden", Math.max(0, dur - 1));
	}
};
var effectXml = (ids, item, nodeType) => {
	const p = PRESETS[item.animation.effect];
	const id = ids.next();
	const dur = ms(item.animation.duration);
	return `<p:par><p:cTn id="${id}" presetID="${p.id}" presetClass="${p.cls}" presetSubtype="${p.subtype}" fill="hold" grpId="0" nodeType="${nodeType}"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>${behaviours(ids, item.spid, item.animation.effect, dur)}</p:childTnLst></p:cTn></p:par>`;
};
/** A par that starts `delay` ms after its parent and holds its children. */
var par = (ids, delay, children) => `<p:par><p:cTn id="${ids.next()}" fill="hold"><p:stCondLst><p:cond delay="${delay}"/></p:stCondLst><p:childTnLst>${children}</p:childTnLst></p:cTn></p:par>`;
/** One click: the effects that start at the same moment share a par, as PowerPoint writes them. */
var clickXml = (ids, step, start) => {
	const outer = ids.next();
	const groups = [];
	for (const item of step) {
		const last = groups[groups.length - 1];
		const delay = item.delay === 0 ? 0 : ms(item.delay);
		if (last && last.delay === delay) last.items.push(item);
		else groups.push({
			delay,
			items: [item]
		});
	}
	return `<p:par><p:cTn id="${outer}" fill="hold"><p:stCondLst><p:cond delay="${start}"/></p:stCondLst><p:childTnLst>${groups.map((g, gi) => par(ids, g.delay, g.items.map((item, i) => effectXml(ids, item, gi === 0 && i === 0 ? "clickEffect" : item.animation.start === "after" ? "afterEffect" : "withEffect")).join(""))).join("")}</p:childTnLst></p:cTn></p:par>`;
};
var onClickOf = (spid) => `<p:cond evt="onClick" delay="0">${target(spid)}</p:cond>`;
/** `<p:seq>` of a trigger: the first group starts with the click on the shape, each next click on it plays the next group. */
var interactiveXml = (ids, trigger) => {
	const id = ids.next();
	const groups = trigger.steps.map((s, i) => clickXml(ids, s, i === 0 ? 0 : "indefinite")).join("");
	return `<p:seq concurrent="1" nextAc="seek"><p:cTn id="${id}" restart="whenNotActive" fill="hold" evtFilter="cancelBubble" nodeType="interactiveSeq"><p:stCondLst>${onClickOf(trigger.spid)}</p:stCondLst><p:endSync evt="end" delay="0"><p:rtn val="all"/></p:endSync><p:childTnLst>${groups}</p:childTnLst></p:cTn><p:nextCondLst>${onClickOf(trigger.spid)}</p:nextCondLst></p:seq>`;
};
/** `<p:timing>` for the clicks of one slide and its triggers; empty for a slide without animations. */
var timingXml = (steps, triggers = []) => {
	const clicks = steps.filter((s) => s.length > 0);
	const interactive = triggers.map((t) => ({
		...t,
		steps: t.steps.filter((s) => s.length > 0)
	})).filter((t) => t.steps.length > 0);
	if (clicks.length === 0 && interactive.length === 0) return "";
	const ids = newIds();
	const seqs = (clicks.length === 0 ? "" : `<p:seq concurrent="1" nextAc="seek"><p:cTn id="${ids.next()}" dur="indefinite" nodeType="mainSeq"><p:childTnLst>${clicks.map((s) => clickXml(ids, s, "indefinite")).join("")}</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>`) + interactive.map((t) => interactiveXml(ids, t)).join("");
	const all = [...clicks.flat(), ...interactive.flatMap((t) => t.steps.flat())];
	const built = [...new Set(all.filter((i) => i.hasText).map((i) => i.spid))];
	return `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>${seqs}</p:childTnLst></p:cTn></p:par></p:tnLst>${built.length === 0 ? "" : `<p:bldLst>${built.map((spid) => `<p:bldP spid="${spid}" grpId="0" animBg="1"/>`).join("")}</p:bldLst>`}</p:timing>`;
};
var SLIDE_END = "</p:sld>";
/** Puts the transition and the timing at the end of a slide's XML, where the schema wants them (after `p:clrMapOvr`). */
var withMotion = (slideXml, transition, timing) => {
	const at = slideXml.lastIndexOf(SLIDE_END);
	if (at < 0 || transition + timing === "") return slideXml;
	return slideXml.slice(0, at) + transition + timing + slideXml.slice(at);
};
// src/core/steps.ts
/** Groups animations into clicks: «За клацанням» starts a new click, «Разом» and «Після» join the last one. */
var stepsOf = (elements) => {
	const steps = [];
	let lastDelay = 0;
	let lastDuration = 0;
	for (const el of elements) {
		const a = el.animation;
		if (!a) continue;
		const current = steps[steps.length - 1];
		if (a.start === "click" || !current) {
			steps.push([{
				el,
				delay: 0
			}]);
			lastDelay = 0;
		} else {
			lastDelay = a.start === "with" ? lastDelay : lastDelay + lastDuration;
			current.push({
				el,
				delay: lastDelay
			});
		}
		lastDuration = a.duration;
	}
	return steps;
};
/** The clicks of a slide in its order. Effects with a trigger wait for their object and are not here. */
var animationSteps = (slide) => stepsOf(slide.elements.filter((e) => e.animation !== void 0 && e.animation.trigger === void 0));
/**
* The clicks on one trigger object, as PowerPoint's interactive sequence: each click on the object plays the next
* group of its effects («Разом» and «Після» join the group before them).
*/
var triggerSteps = (slide, triggerId) => stepsOf(slide.elements.filter((e) => e.animation?.trigger === triggerId));
/** Ids of the objects of a slide that trigger effects, in the order of the slide. */
var triggerIds = (slide) => {
	const used = new Set(slide.elements.flatMap((e) => e.animation?.trigger === void 0 ? [] : [e.animation.trigger]));
	return slide.elements.filter((e) => used.has(e.id)).map((e) => e.id);
};
// src/ui/pictures.ts
/** Our own drawings, bundled with the package. Pictures a student uploads come from the site through `resolveAsset`. */
var LIBRARY_URLS = {
	"library:cat": "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20200%20200'%3e%3cpath%20d='M50%20150c0-50%2020-80%2050-80s50%2030%2050%2080z'%20fill='%23f59e0b'/%3e%3cpath%20d='M150%20140c25%200%2035-20%2030-40'%20stroke='%23f59e0b'%20stroke-width='10'%20fill='none'%20stroke-linecap='round'/%3e%3ccircle%20cx='100'%20cy='70'%20r='38'%20fill='%23f59e0b'/%3e%3cpath%20d='M68%2050l-6-34%2026%2020zM132%2050l6-34-26%2020z'%20fill='%23f59e0b'/%3e%3cpath%20d='M70%2045l-3-18%2013%2011zM130%2045l3-18-13%2011z'%20fill='%23fca5a5'/%3e%3ccircle%20cx='86'%20cy='66'%20r='6'%20fill='%231f2937'/%3e%3ccircle%20cx='114'%20cy='66'%20r='6'%20fill='%231f2937'/%3e%3cpath%20d='M95%2080h10l-5%206z'%20fill='%23ec4899'/%3e%3cpath%20d='M100%2086q-6%208-14%204M100%2086q6%208%2014%204'%20stroke='%231f2937'%20stroke-width='2.5'%20fill='none'/%3e%3cpath%20d='M60%2080h22M60%2088h22M118%2080h22M118%2088h22'%20stroke='%237c2d12'%20stroke-width='2'/%3e%3cpath%20d='M70%20150v-10M90%20150v-12M110%20150v-12M130%20150v-10'%20stroke='%23b45309'%20stroke-width='3'/%3e%3c/svg%3e",
	"library:dog": "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20200%20200'%3e%3cellipse%20cx='105'%20cy='140'%20rx='55'%20ry='38'%20fill='%23d6a46b'/%3e%3crect%20x='62'%20y='150'%20width='16'%20height='36'%20rx='8'%20fill='%23d6a46b'/%3e%3crect%20x='128'%20y='150'%20width='16'%20height='36'%20rx='8'%20fill='%23d6a46b'/%3e%3cpath%20d='M158%20120q22-20%2018-42'%20stroke='%23d6a46b'%20stroke-width='10'%20fill='none'%20stroke-linecap='round'/%3e%3ccircle%20cx='80'%20cy='82'%20r='40'%20fill='%23e8c08c'/%3e%3cellipse%20cx='45'%20cy='80'%20rx='14'%20ry='30'%20fill='%238b5a2b'/%3e%3cellipse%20cx='115'%20cy='80'%20rx='14'%20ry='30'%20fill='%238b5a2b'/%3e%3ccircle%20cx='66'%20cy='76'%20r='6'%20fill='%231f2937'/%3e%3ccircle%20cx='94'%20cy='76'%20r='6'%20fill='%231f2937'/%3e%3cellipse%20cx='80'%20cy='96'%20rx='11'%20ry='8'%20fill='%231f2937'/%3e%3cpath%20d='M80%20104q0%2010-10%2010M80%20104q0%2010%2010%2010'%20stroke='%231f2937'%20stroke-width='2.5'%20fill='none'/%3e%3cpath%20d='M76%20116q4%2012%208%200'%20fill='%23ec4899'/%3e%3ccircle%20cx='114'%20cy='130'%20r='5'%20fill='%23dc2626'/%3e%3cpath%20d='M60%20118q30%2014%2060%200'%20stroke='%23dc2626'%20stroke-width='6'%20fill='none'/%3e%3c/svg%3e",
	"library:fish": "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20300%20200'%3e%3cpath%20d='M230%20100l60-50v100z'%20fill='%23f97316'/%3e%3cellipse%20cx='140'%20cy='100'%20rx='105'%20ry='65'%20fill='%23fb923c'/%3e%3cpath%20d='M110%2040q30-35%2070%200z'%20fill='%23f97316'/%3e%3cpath%20d='M110%20160q30%2030%2060%200z'%20fill='%23f97316'/%3e%3cpath%20d='M100%2050q-20%2050%200%20100M140%2040q-20%2060%200%20120'%20stroke='%23ea580c'%20stroke-width='5'%20fill='none'/%3e%3ccircle%20cx='70'%20cy='85'%20r='15'%20fill='%23fff'/%3e%3ccircle%20cx='66'%20cy='85'%20r='8'%20fill='%231f2937'/%3e%3cpath%20d='M38%20115q10%208%2022%202'%20stroke='%237c2d12'%20stroke-width='4'%20fill='none'%20stroke-linecap='round'/%3e%3ccircle%20cx='20'%20cy='50'%20r='7'%20fill='none'%20stroke='%2338bdf8'%20stroke-width='3'/%3e%3ccircle%20cx='30'%20cy='25'%20r='5'%20fill='none'%20stroke='%2338bdf8'%20stroke-width='3'/%3e%3c/svg%3e",
	"library:hamster": "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20200%20200'%3e%3cellipse%20cx='100'%20cy='128'%20rx='72'%20ry='58'%20fill='%23e7a35a'/%3e%3cellipse%20cx='100'%20cy='142'%20rx='46'%20ry='38'%20fill='%23fbe3c4'/%3e%3ccircle%20cx='52'%20cy='58'%20r='20'%20fill='%23e7a35a'/%3e%3ccircle%20cx='148'%20cy='58'%20r='20'%20fill='%23e7a35a'/%3e%3ccircle%20cx='52'%20cy='58'%20r='11'%20fill='%23f9a8d4'/%3e%3ccircle%20cx='148'%20cy='58'%20r='11'%20fill='%23f9a8d4'/%3e%3cellipse%20cx='100'%20cy='92'%20rx='58'%20ry='50'%20fill='%23f0b46d'/%3e%3cellipse%20cx='62'%20cy='108'%20rx='20'%20ry='16'%20fill='%23fbe3c4'/%3e%3cellipse%20cx='138'%20cy='108'%20rx='20'%20ry='16'%20fill='%23fbe3c4'/%3e%3ccircle%20cx='78'%20cy='84'%20r='8'%20fill='%231f2937'/%3e%3ccircle%20cx='122'%20cy='84'%20r='8'%20fill='%231f2937'/%3e%3ccircle%20cx='81'%20cy='81'%20r='2.5'%20fill='%23fff'/%3e%3ccircle%20cx='125'%20cy='81'%20r='2.5'%20fill='%23fff'/%3e%3cellipse%20cx='100'%20cy='100'%20rx='7'%20ry='5'%20fill='%23db2777'/%3e%3cpath%20d='M100%20105q0%208-8%209M100%20105q0%208%208%209'%20stroke='%231f2937'%20stroke-width='2.5'%20fill='none'%20stroke-linecap='round'/%3e%3cpath%20d='M70%20104h-26M70%20110l-24%206M130%20104h26M130%20110l24%206'%20stroke='%2392400e'%20stroke-width='2'%20stroke-linecap='round'/%3e%3cellipse%20cx='74'%20cy='150'%20rx='13'%20ry='9'%20fill='%23f9a8d4'/%3e%3cellipse%20cx='126'%20cy='150'%20rx='13'%20ry='9'%20fill='%23f9a8d4'/%3e%3cellipse%20cx='66'%20cy='184'%20rx='16'%20ry='8'%20fill='%23f9a8d4'/%3e%3cellipse%20cx='134'%20cy='184'%20rx='16'%20ry='8'%20fill='%23f9a8d4'/%3e%3c/svg%3e",
	"library:bowl": "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20320%20200'%3e%3cpath%20d='M104%2084q-6-30%2014-40q10%2020%202%2040z'%20fill='%2316a34a'/%3e%3cpath%20d='M96%2092l44-52q14%206%2010%2020l-38%2050z'%20fill='%23f97316'/%3e%3cpath%20d='M118%2070l10%208M130%2056l8%208'%20stroke='%23c2410c'%20stroke-width='4'%20stroke-linecap='round'/%3e%3cellipse%20cx='190'%20cy='88'%20rx='14'%20ry='9'%20fill='%23fde68a'/%3e%3cellipse%20cx='218'%20cy='84'%20rx='14'%20ry='9'%20fill='%23fcd34d'/%3e%3cellipse%20cx='204'%20cy='74'%20rx='14'%20ry='9'%20fill='%23fde68a'/%3e%3cellipse%20cx='172'%20cy='78'%20rx='12'%20ry='8'%20fill='%23fcd34d'/%3e%3cpath%20d='M20%2096h280q-8%2082-86%2092h-108q-78-10-86-92z'%20fill='%233b82f6'/%3e%3cpath%20d='M20%2096h280'%20stroke='%231d4ed8'%20stroke-width='10'%20stroke-linecap='round'/%3e%3cpath%20d='M60%20140q100%2026%20200%200'%20stroke='%23bfdbfe'%20stroke-width='8'%20fill='none'%20stroke-linecap='round'/%3e%3c/svg%3e",
	"library:snowman": "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20150%20200'%3e%3ccircle%20cx='75'%20cy='150'%20r='45'%20fill='%23fff'%20stroke='%2393c5fd'%20stroke-width='3'/%3e%3ccircle%20cx='75'%20cy='88'%20r='32'%20fill='%23fff'%20stroke='%2393c5fd'%20stroke-width='3'/%3e%3ccircle%20cx='75'%20cy='40'%20r='23'%20fill='%23fff'%20stroke='%2393c5fd'%20stroke-width='3'/%3e%3crect%20x='55'%20y='4'%20width='40'%20height='18'%20fill='%231f2937'/%3e%3crect%20x='47'%20y='20'%20width='56'%20height='6'%20fill='%231f2937'/%3e%3ccircle%20cx='67'%20cy='36'%20r='3'%20fill='%231f2937'/%3e%3ccircle%20cx='83'%20cy='36'%20r='3'%20fill='%231f2937'/%3e%3cpath%20d='M75%2043l18%205-18%203z'%20fill='%23f97316'/%3e%3cpath%20d='M55%2062q20%2012%2040%200'%20stroke='%23dc2626'%20stroke-width='7'%20fill='none'/%3e%3ccircle%20cx='75'%20cy='82'%20r='4'%20fill='%231f2937'/%3e%3ccircle%20cx='75'%20cy='96'%20r='4'%20fill='%231f2937'/%3e%3cpath%20d='M45%2085l-35-25M105%2085l35-25'%20stroke='%238b5a2b'%20stroke-width='5'%20stroke-linecap='round'/%3e%3c/svg%3e",
	"library:flower": "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20150%20200'%3e%3cpath%20d='M75%2090v105'%20stroke='%2316a34a'%20stroke-width='8'/%3e%3cpath%20d='M75%20150q-40-5-45-35%2035%200%2045%2035zM75%20170q40-5%2045-35-35%200-45%2035z'%20fill='%2322c55e'/%3e%3cg%20fill='%23ec4899'%3e%3ccircle%20cx='75'%20cy='40'%20r='22'/%3e%3ccircle%20cx='105'%20cy='60'%20r='22'/%3e%3ccircle%20cx='95'%20cy='95'%20r='22'/%3e%3ccircle%20cx='55'%20cy='95'%20r='22'/%3e%3ccircle%20cx='45'%20cy='60'%20r='22'/%3e%3c/g%3e%3ccircle%20cx='75'%20cy='68'%20r='18'%20fill='%23facc15'/%3e%3c/svg%3e",
	"library:sun": "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20200%20200'%3e%3cg%20stroke='%23f59e0b'%20stroke-width='10'%20stroke-linecap='round'%3e%3cpath%20d='M100%2010v28M100%20162v28M10%20100h28M162%20100h28M36%2036l20%2020M144%20144l20%2020M36%20164l20-20M144%2056l20-20'/%3e%3c/g%3e%3ccircle%20cx='100'%20cy='100'%20r='50'%20fill='%23facc15'/%3e%3ccircle%20cx='82'%20cy='92'%20r='6'%20fill='%231f2937'/%3e%3ccircle%20cx='118'%20cy='92'%20r='6'%20fill='%231f2937'/%3e%3cpath%20d='M78%20115q22%2020%2044%200'%20stroke='%231f2937'%20stroke-width='5'%20fill='none'%20stroke-linecap='round'/%3e%3c/svg%3e",
	"library:leaf": "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20200%20200'%3e%3cpath%20d='M100%20185V120'%20stroke='%238b5a2b'%20stroke-width='8'%20stroke-linecap='round'/%3e%3cpath%20d='M100%20125L40%20140l20-30-45-20%2040-10-25-40%2045%2015%2010-45%2015%2045%2015-45%2010%2045%2045-15-25%2040%2040%2010-45%2020%2020%2030z'%20fill='%23ea580c'/%3e%3cpath%20d='M100%20125V35M100%2095L55%2070M100%2095l45-25M100%20115L60%20120M100%20115l40%205'%20stroke='%239a3412'%20stroke-width='3'%20fill='none'/%3e%3c/svg%3e",
	"library:rocket": "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20120%20200'%3e%3cpath%20d='M45%20160q15%2040%2015%2040t15-40z'%20fill='%23f97316'/%3e%3cpath%20d='M52%20160q8%2025%208%2025t8-25z'%20fill='%23facc15'/%3e%3cpath%20d='M30%20120l-25%2040h30zM90%20120l25%2040H85z'%20fill='%23dc2626'/%3e%3cpath%20d='M60%205q35%2030%2035%2090v65H25V95q0-60%2035-90z'%20fill='%23e5e7eb'%20stroke='%236b7280'%20stroke-width='3'/%3e%3cpath%20d='M60%205q20%2017%2028%2040H32q8-23%2028-40z'%20fill='%23dc2626'/%3e%3ccircle%20cx='60'%20cy='85'%20r='16'%20fill='%2338bdf8'%20stroke='%236b7280'%20stroke-width='4'/%3e%3c/svg%3e",
	"library:planet": "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20280%20200'%3e%3ccircle%20cx='140'%20cy='100'%20r='70'%20fill='%23a78bfa'/%3e%3cpath%20d='M85%2070q55-20%20110%200M78%20105q62%2018%20124%200M95%20140q45%2012%2090%200'%20stroke='%237c3aed'%20stroke-width='8'%20fill='none'%20opacity='.5'/%3e%3cellipse%20cx='140'%20cy='105'%20rx='135'%20ry='30'%20fill='none'%20stroke='%23facc15'%20stroke-width='10'%20transform='rotate(-12%20140%20105)'/%3e%3cpath%20d='M75%2080a70%2070%200%200%201%20130%200'%20fill='%23a78bfa'/%3e%3ccircle%20cx='30'%20cy='30'%20r='4'%20fill='%23facc15'/%3e%3ccircle%20cx='250'%20cy='170'%20r='5'%20fill='%23facc15'/%3e%3ccircle%20cx='240'%20cy='25'%20r='3'%20fill='%23facc15'/%3e%3c/svg%3e",
	"library:museum": "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20266%20200'%3e%3crect%20width='266'%20height='200'%20fill='%23dbeafe'/%3e%3crect%20y='170'%20width='266'%20height='30'%20fill='%2386efac'/%3e%3cpath%20d='M30%2070L133%2020l103%2050z'%20fill='%23e7e5e4'%20stroke='%2378716c'%20stroke-width='4'/%3e%3crect%20x='40'%20y='70'%20width='186'%20height='14'%20fill='%23d6d3d1'/%3e%3cg%20fill='%23f5f5f4'%20stroke='%23a8a29e'%20stroke-width='3'%3e%3crect%20x='52'%20y='84'%20width='18'%20height='76'/%3e%3crect%20x='92'%20y='84'%20width='18'%20height='76'/%3e%3crect%20x='156'%20y='84'%20width='18'%20height='76'/%3e%3crect%20x='196'%20y='84'%20width='18'%20height='76'/%3e%3c/g%3e%3crect%20x='122'%20y='110'%20width='22'%20height='50'%20fill='%238b5a2b'/%3e%3crect%20x='30'%20y='160'%20width='206'%20height='12'%20fill='%23d6d3d1'/%3e%3c/svg%3e",
	"library:castle": "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20266%20200'%3e%3crect%20width='266'%20height='200'%20fill='%23bfdbfe'/%3e%3crect%20y='165'%20width='266'%20height='35'%20fill='%234ade80'/%3e%3crect%20x='70'%20y='80'%20width='126'%20height='90'%20fill='%23a8a29e'/%3e%3crect%20x='40'%20y='50'%20width='40'%20height='120'%20fill='%2378716c'/%3e%3crect%20x='186'%20y='50'%20width='40'%20height='120'%20fill='%2378716c'/%3e%3cpath%20d='M36%2050l24-35%2024%2035zM182%2050l24-35%2024%2035z'%20fill='%23dc2626'/%3e%3cpath%20d='M70%2080h12v-10h12v10h12v-10h12v10h12v-10h12v10h12v-10h12v10h12v-10h12v10'%20fill='%23a8a29e'/%3e%3cpath%20d='M118%20170v-35q15-20%2030%200v35z'%20fill='%2357534e'/%3e%3crect%20x='54'%20y='80'%20width='12'%20height='18'%20rx='6'%20fill='%231f2937'/%3e%3crect%20x='200'%20y='80'%20width='12'%20height='18'%20rx='6'%20fill='%231f2937'/%3e%3cpath%20d='M60%2015V0l14%206-14%206'%20fill='%23facc15'/%3e%3c/svg%3e",
	"library:park": "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20266%20200'%3e%3crect%20width='266'%20height='200'%20fill='%23e0f2fe'/%3e%3ccircle%20cx='220'%20cy='40'%20r='22'%20fill='%23facc15'/%3e%3crect%20y='140'%20width='266'%20height='60'%20fill='%2386efac'/%3e%3cpath%20d='M100%20200q30-40%2060-60h20q-20%2020-40%2060z'%20fill='%23d6d3d1'/%3e%3crect%20x='55'%20y='100'%20width='12'%20height='55'%20fill='%238b5a2b'/%3e%3ccircle%20cx='61'%20cy='85'%20r='35'%20fill='%2316a34a'/%3e%3crect%20x='190'%20y='110'%20width='10'%20height='45'%20fill='%238b5a2b'/%3e%3ccircle%20cx='195'%20cy='95'%20r='28'%20fill='%2322c55e'/%3e%3crect%20x='120'%20y='128'%20width='50'%20height='6'%20fill='%2392400e'/%3e%3crect%20x='124'%20y='134'%20width='5'%20height='12'%20fill='%2392400e'/%3e%3crect%20x='161'%20y='134'%20width='5'%20height='12'%20fill='%2392400e'/%3e%3ccircle%20cx='25'%20cy='170'%20r='6'%20fill='%23f472b6'/%3e%3ccircle%20cx='240'%20cy='175'%20r='6'%20fill='%23facc15'/%3e%3c/svg%3e"
};
var pictureUrl = (id, resolve) => LIBRARY_URLS[id] ?? (id.startsWith("upload:") ? resolve?.(id) : void 0);
var cache = /* @__PURE__ */ new Map();
/** Loads a picture once per page; `undefined` while it loads or when it cannot be loaded. */
var usePicture = (url) => {
	const [image, setImage] = useState(() => url ? cache.get(url) : void 0);
	useEffect(() => {
		if (!url) return void 0;
		const cached = cache.get(url);
		if (cached) {
			setImage(cached);
			return;
		}
		let alive = true;
		const img = new Image();
		img.decoding = "async";
		img.onload = () => {
			cache.set(url, img);
			if (alive) setImage(img);
		};
		img.src = url;
		return () => {
			alive = false;
		};
	}, [url]);
	return image;
};
/** The picture of an asset id: a library drawing, a file the site serves, or a picture kept in this browser. */
var useAssetImage = (asset, resolve) => {
	const direct = pictureUrl(asset, resolve);
	const stored = useStoredPicture(direct === void 0 ? asset : void 0);
	return usePicture(direct ?? stored);
};
// src/ui/exportPptx.ts
var POINTS_PER_INCH = 72;
var inch = (points) => points / POINTS_PER_INCH;
/** Text boxes keep the inner margin of the trainer (8 units). */
var TEXT_MARGIN = 8;
/** Pixels per slide unit for pictures in the file: sharp enough for a projector. */
var PICTURE_SCALE = 2;
var SHAPE_NAMES = {
	rect: "rect",
	roundRect: "roundRect",
	ellipse: "ellipse",
	triangle: "triangle",
	star: "star5",
	arrow: "rightArrow",
	callout: "wedgeRectCallout",
	hexagon: "hexagon",
	heart: "heart"
};
var hex = (color) => color.replace("#", "").toUpperCase();
var loadImage = (src) => new Promise((resolve) => {
	const img = new Image();
	img.crossOrigin = "anonymous";
	img.onload = () => resolve(img);
	img.onerror = () => resolve(null);
	img.src = src;
});
/** The address of a picture for this page: a library drawing, a file of the site, or a photo kept in this browser. */
var pictureSource = async (asset, resolve) => {
	const direct = pictureUrl(asset, resolve);
	if (direct !== void 0) return {
		src: direct,
		revoke: false
	};
	const blob = await storedPictureBlob(asset);
	return blob ? {
		src: URL.createObjectURL(blob),
		revoke: true
	} : null;
};
/**
* A picture as a PNG data URL of `width`×`height` slide units. `cover` fills the box and cuts off what sticks out
* (backgrounds); otherwise the picture is stretched to the box, as on the slide.
*/
var pictureData = async (asset, resolve, width, height, cover) => {
	const source = await pictureSource(asset, resolve);
	if (!source) return null;
	const img = await loadImage(source.src);
	if (source.revoke) URL.revokeObjectURL(source.src);
	if (!img) return null;
	const canvas = document.createElement("canvas");
	canvas.width = Math.max(1, Math.round(width * PICTURE_SCALE));
	canvas.height = Math.max(1, Math.round(height * PICTURE_SCALE));
	const ctx = canvas.getContext("2d");
	if (!ctx) return null;
	if (cover) {
		const ratio = libraryPicture(asset)?.ratio ?? (img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1);
		const w = Math.max(canvas.width, canvas.height * ratio);
		const h = w / ratio;
		ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
	} else ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
	try {
		return canvas.toDataURL("image/png");
	} catch {
		return null;
	}
};
/**
* Letters of a run as pptxgenjs options, all of them: pptxgenjs fills a run's missing or `false` options from the
* box, so a run that is not bold in a bold box must not get `bold` from the box (the box options carry no letters).
*/
var runOptions = (s) => ({
	fontFace: s.font,
	fontSize: s.size,
	color: hex(s.color),
	bold: s.bold,
	italic: s.italic,
	...s.underline ? { underline: { style: "sng" } } : {},
	...s.strike ? { strike: "sngStrike" } : {},
	...s.script === "super" ? { superscript: true } : s.script === "sub" ? { subscript: true } : {}
});
/** The text of a box as runs of pptxgenjs: each paragraph ends with a line break, each part keeps its formatting. */
var textRuns = (f) => {
	const paragraphs = [[]];
	for (const r of runsOf(f)) r.text.split("\n").forEach((part, i) => {
		if (i > 0) paragraphs.push([]);
		if (part !== "") paragraphs[paragraphs.length - 1]?.push({
			text: part,
			style: charStyle(f.style, r.style)
		});
	});
	const bullet = f.style.list === "none" ? {} : { bullet: f.style.list === "number" ? { type: "number" } : true };
	return paragraphs.flatMap((para) => {
		const listed = para.some((p) => p.text.trim() !== "") ? bullet : {};
		if (para.length === 0) return [{
			text: "",
			options: { breakLine: true }
		}];
		return para.map((p, i) => ({
			text: p.text,
			options: {
				...runOptions(p.style),
				...listed,
				...i === para.length - 1 ? { breakLine: true } : {}
			}
		}));
	});
};
/** Options of the box: the paragraph and the size of an empty line; the letters come with each run. */
var textOptions = (style) => ({
	fontFace: style.font,
	fontSize: style.size,
	color: hex(style.color),
	...style.lineSpacing === 1 ? {} : { lineSpacingMultiple: style.lineSpacing },
	align: style.align
});
var formattedOf$1 = (el) => ({
	text: el.text,
	style: el.style,
	...el.runs ? { runs: el.runs } : {}
});
var box = (el) => ({
	x: inch(el.x),
	y: inch(el.y),
	w: inch(el.width),
	h: inch(el.height),
	...el.rotation === 0 ? {} : { rotate: el.rotation }
});
var link = (el, slideNumbers) => {
	if (!el.link) return {};
	if ("url" in el.link) return { hyperlink: { url: el.link.url } };
	const n = slideNumbers.get(el.link.slide);
	return n === void 0 ? {} : { hyperlink: { slide: n } };
};
var addElement = async (out, el, resolve, slideNumbers) => {
	const margin = inch(TEXT_MARGIN) * POINTS_PER_INCH;
	switch (el.kind) {
		case "text":
			if (el.text.trim() === "") return "empty";
			out.addText(textRuns(formattedOf$1(el)), {
				...box(el),
				...textOptions(el.style),
				...link(el, slideNumbers),
				objectName: el.name,
				margin,
				valign: el.role === "title" ? "middle" : "top",
				...el.fill === void 0 ? {} : { fill: { color: hex(el.fill) } }
			});
			return "added";
		case "shape":
			if (el.shape === "line") {
				out.addShape("line", {
					x: inch(el.x),
					y: inch(el.y + el.height / 2),
					w: inch(el.width),
					h: 0,
					line: {
						color: hex(el.stroke),
						width: 3
					},
					objectName: el.name,
					...el.rotation === 0 ? {} : { rotate: el.rotation }
				});
				return "added";
			}
			out.addText(el.text === "" ? "" : textRuns(formattedOf$1(el)), {
				...box(el),
				...textOptions(el.style),
				...link(el, slideNumbers),
				objectName: el.name,
				shape: SHAPE_NAMES[el.shape],
				fill: { color: hex(el.fill) },
				line: {
					color: hex(el.stroke),
					width: 2.25
				},
				margin,
				valign: "middle"
			});
			return "added";
		case "image": {
			const data = await pictureData(el.asset, resolve, el.width, el.height, false);
			if (data === null) return "missing";
			out.addImage({
				data,
				...box(el),
				...link(el, slideNumbers),
				altText: el.name,
				objectName: el.name
			});
			return "added";
		}
	}
};
var addSlide = async (pptx, slide, resolve, slideNumbers) => {
	const out = pptx.addSlide();
	out.background = { color: hex(slide.background) };
	let missing = 0;
	if (slide.backgroundImage !== void 0) {
		const data = await pictureData(slide.backgroundImage, resolve, 960, 540, true);
		if (data === null) missing += 1;
		else out.background = { data };
	}
	if (slide.hidden) out.hidden = true;
	const spids = /* @__PURE__ */ new Map();
	for (const el of slide.elements) {
		const added = await addElement(out, el, resolve, slideNumbers);
		if (added === "added") spids.set(el.id, spids.size + 2);
		else if (added === "missing") missing += 1;
	}
	if (slide.notes.trim() !== "") out.addNotes(slide.notes);
	const motion = (steps) => steps.map((step) => step.flatMap((item) => {
		const spid = spids.get(item.el.id);
		return spid === void 0 || !item.el.animation ? [] : [{
			spid,
			animation: item.el.animation,
			delay: item.delay,
			hasText: item.el.kind !== "image"
		}];
	}));
	const triggers = triggerIds(slide).flatMap((id) => {
		const spid = spids.get(id);
		return spid === void 0 ? [] : [{
			spid,
			steps: motion(triggerSteps(slide, id))
		}];
	});
	return {
		missing,
		transition: transitionXml(slide.transition),
		timing: timingXml(motion(animationSteps(slide)), triggers)
	};
};
/** Adds the transitions and animations to the slide XML of the file that pptxgenjs wrote. */
var addMotion = async (file, slides) => {
	const { default: JSZip } = await import("jszip");
	const zip = await JSZip.loadAsync(file);
	for (const [i, s] of slides.entries()) {
		if (s.transition + s.timing === "") continue;
		const path = `ppt/slides/slide${i + 1}.xml`;
		const xml = await zip.file(path)?.async("string");
		if (xml !== void 0) zip.file(path, withMotion(xml, s.transition, s.timing));
	}
	return zip.generateAsync({
		type: "blob",
		mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
		compression: "DEFLATE"
	});
};
/** Builds the .pptx file. `missing` counts the pictures that could not be read (the file goes without them). */
var buildPptx = async (deck, resolve) => {
	const { default: Pptx } = await import("pptxgenjs");
	const pptx = new Pptx();
	pptx.defineLayout({
		name: "EDU_SLIDES",
		width: inch(960),
		height: inch(540)
	});
	pptx.layout = "EDU_SLIDES";
	pptx.title = deckFileName(deck, "");
	const slideNumbers = new Map(deck.slides.map((s, i) => [s.id, i + 1]));
	const slides = [];
	for (const slide of deck.slides) slides.push(await addSlide(pptx, slide, resolve, slideNumbers));
	const written = await pptx.write({ outputType: "arraybuffer" });
	if (!(written instanceof ArrayBuffer)) throw new Error("pptxgenjs gave no ArrayBuffer");
	return {
		file: await addMotion(written, slides),
		missing: slides.reduce((n, s) => n + s.missing, 0)
	};
};
// src/ui/fullscreen.ts
/** While the trainer covers the page, the page under it does not scroll and keeps no space for a scrollbar. */
var PAGE_FULL_CLASS = "esl-page-full";
var isEditing = (target) => target instanceof HTMLElement && (target.isContentEditable || target.tagName === "INPUT" || target.tagName === "TEXTAREA");
/**
* Full screen for the trainer. The trainer covers the page (a fixed layer), so it works on an iPhone too, and where
* the browser can, the whole page goes to the browser's full screen. Not the trainer alone: menus and pickers
* may open near the edges and must stay visible. Esc or the button leaves it.
*/
var useFullScreen = () => {
	const [full, setFull] = useState(false);
	const leave = useCallback(() => {
		setFull(false);
		if (document.fullscreenElement) document.exitFullscreen().catch(() => void 0);
	}, []);
	const enter = useCallback(() => {
		setFull(true);
		const page = document.documentElement;
		if (typeof page.requestFullscreen === "function" && document.fullscreenEnabled && !document.fullscreenElement) page.requestFullscreen().catch(() => void 0);
	}, []);
	useEffect(() => {
		if (!full) return void 0;
		const page = document.documentElement;
		page.classList.add(PAGE_FULL_CLASS);
		const onChange = () => {
			if (!document.fullscreenElement) setFull(false);
		};
		const onKey = (e) => {
			if (e.key === "Escape" && !isEditing(e.target)) leave();
		};
		document.addEventListener("fullscreenchange", onChange);
		document.addEventListener("keydown", onKey);
		return () => {
			page.classList.remove(PAGE_FULL_CLASS);
			document.removeEventListener("fullscreenchange", onChange);
			document.removeEventListener("keydown", onKey);
		};
	}, [full, leave]);
	const isFull = useRef(full);
	isFull.current = full;
	useEffect(() => () => {
		if (isFull.current && document.fullscreenElement) document.exitFullscreen().catch(() => void 0);
	}, []);
	return {
		full,
		toggle: full ? leave : enter
	};
};
// src/ui/ObjectPanels.tsx
var KIND_WORDS = {
	text: "напис",
	shape: "фігура",
	image: "малюнок"
};
/** The object as the lists show it: its name, and the start of its text when it has one. */
var label = (el) => {
	const text = el.kind === "image" ? "" : el.text.trim().replace(/\s+/g, " ");
	return text === "" || text === el.name ? el.name : `${el.name}: «${text.length > 24 ? `${text.slice(0, 24)}…` : text}»`;
};
/**
* «Тригер» on the «Анімація» tab: the effect of the selected object waits for a click on an object of the slide,
* or goes back to the order of clicks.
*/
var TriggerPanel = ({ slide, selected, onTrigger, close }) => {
	const current = selected.animation?.trigger;
	return /* @__PURE__ */ jsxs("div", {
		className: "esl-link-panel",
		role: "menu",
		"aria-label": "Тригер",
		children: [
			/* @__PURE__ */ jsx("button", {
				type: "button",
				role: "menuitemradio",
				"aria-checked": current === void 0,
				className: "esl-menu-item",
				"data-command": "animation.trigger.none",
				onClick: () => {
					onTrigger(null);
					close();
				},
				children: "За послідовністю клацань"
			}),
			/* @__PURE__ */ jsx("div", {
				className: "esl-album",
				children: "За клацанням на"
			}),
			slide.elements.map((el) => /* @__PURE__ */ jsxs("button", {
				type: "button",
				role: "menuitemradio",
				"aria-checked": current === el.id,
				className: "esl-menu-item",
				"data-command": `animation.trigger:${el.name}`,
				onClick: () => {
					onTrigger(el.id);
					close();
				},
				children: [
					/* @__PURE__ */ jsx(MousePointerClick, {
						className: "esl-menu-svg",
						"aria-hidden": "true"
					}),
					" ",
					label(el)
				]
			}, el.id))
		]
	});
};
/** One row of the selection pane: a click selects the object, the field renames it. */
var PaneRow = ({ el, selected, onSelect, onRename }) => {
	const [name, setName] = useState(el.name);
	const save = () => {
		if (name.trim() === "") setName(el.name);
		else if (name !== el.name) onRename(name);
	};
	return /* @__PURE__ */ jsxs("div", {
		className: `esl-pane-row ${selected ? "is-selected" : ""}`,
		children: [/* @__PURE__ */ jsx("button", {
			type: "button",
			className: "esl-pane-pick",
			"aria-label": `Виділити: ${el.name} (${KIND_WORDS[el.kind]})`,
			"aria-pressed": selected,
			"data-command": `arrange.pane.select:${el.name}`,
			onClick: onSelect,
			children: /* @__PURE__ */ jsx(Eye, {
				className: "esl-menu-svg",
				"aria-hidden": "true"
			})
		}), /* @__PURE__ */ jsx("input", {
			className: "esl-input",
			"aria-label": `Назва об'єкта (${KIND_WORDS[el.kind]})`,
			"data-command": `arrange.pane.name:${el.name}`,
			value: name,
			maxLength: LIMITS.nameLength,
			onChange: (e) => setName(e.target.value),
			onFocus: onSelect,
			onBlur: save,
			onKeyDown: (e) => {
				if (e.key === "Enter") e.currentTarget.blur();
				if (e.key === "Escape") setName(el.name);
			}
		})]
	});
};
/**
* «Область виділення»: the objects of the slide, top first as in PowerPoint. A student gives them clear names, so
* the «Тригер» list reads «Сонце» and not «Малюнок 2».
*/
var SelectionPane = ({ slide, selectedId, onSelect, onRename }) => /* @__PURE__ */ jsxs("div", {
	className: "esl-link-panel esl-pane",
	"aria-label": "Область виділення",
	children: [
		/* @__PURE__ */ jsx("div", {
			className: "esl-album",
			children: "Об'єкти слайда (клацни назву, щоб змінити)"
		}),
		slide.elements.length === 0 && /* @__PURE__ */ jsx("p", {
			className: "esl-tip",
			children: "На слайді немає об'єктів."
		}),
		[...slide.elements].reverse().map((el) => /* @__PURE__ */ jsx(PaneRow, {
			el,
			selected: selectedId === el.id,
			onSelect: () => onSelect(el.id),
			onRename: (name) => onRename(el.id, name)
		}, `${el.id}:${el.name}`))
	]
});
// src/ui/RibbonParts.tsx
var lookOf = (wide, large) => large ? "large" : wide ? "wide" : "icon";
/** A button of the ribbon. `command` names the action for guides and tests, as `data-u-command` does in edu-sheets. */
var Btn = ({ command, label, caption, icon, onClick, disabled, pressed, wide, large }) => {
	const look = lookOf(wide, large);
	return /* @__PURE__ */ jsxs("button", {
		type: "button",
		className: `esl-btn is-${look}`,
		"data-command": command,
		title: label,
		"aria-label": label,
		...pressed === void 0 ? {} : { "aria-pressed": pressed },
		disabled,
		onClick,
		children: [icon !== void 0 && /* @__PURE__ */ jsx("span", {
			className: "esl-btn-icon",
			"aria-hidden": "true",
			children: icon
		}), look !== "icon" && /* @__PURE__ */ jsx("span", {
			className: "esl-btn-label",
			children: caption ?? label
		})]
	});
};
/** Small buttons one over the other, next to a large button, as in the «Буфер обміну» group of PowerPoint. */
var Stack = ({ children }) => /* @__PURE__ */ jsx("div", {
	className: "esl-stack",
	children
});
/** A button that opens a small panel under it (layouts, shapes, pictures, colours). */
var Menu = ({ command, label, caption, icon, children, disabled, large, iconOnly }) => {
	const look = large ? "large" : iconOnly ? "icon" : "wide";
	const [open, setOpen] = useState(false);
	const [at, setAt] = useState({
		top: 0,
		left: 0
	});
	const box = useRef(null);
	const panel = useRef(null);
	const toggle = () => {
		const r = box.current?.getBoundingClientRect();
		if (r) setAt({
			top: r.bottom + 4,
			left: Math.max(8, Math.min(r.left, window.innerWidth - 280))
		});
		setOpen((o) => !o);
	};
	useLayoutEffect(() => {
		const p = panel.current;
		const b = box.current;
		if (!open || !p || !b) return;
		p.style.transform = "none";
		const btn = b.getBoundingClientRect();
		const r = p.getBoundingClientRect();
		const gap = 4;
		const margin = 8;
		const below = btn.bottom + gap;
		const above = btn.top - gap - r.height;
		const top = below + r.height <= window.innerHeight - margin || above < margin ? Math.max(margin, Math.min(below, window.innerHeight - margin - r.height)) : above;
		const dx = Math.max(margin, Math.min(btn.left, window.innerWidth - margin - r.width)) - r.left;
		const dy = top - r.top;
		if (Number.isFinite(dx) && Number.isFinite(dy) && (Math.abs(dx) > .5 || Math.abs(dy) > .5)) p.style.transform = `translate(${dx}px, ${dy}px)`;
	}, [open, at]);
	useEffect(() => {
		if (!open) return void 0;
		const away = (e) => {
			if (box.current && !box.current.contains(e.target)) setOpen(false);
		};
		const esc = (e) => e.key === "Escape" && setOpen(false);
		const start = box.current?.getBoundingClientRect();
		const close = (e) => {
			if (e.target instanceof Node && panel.current?.contains(e.target)) return;
			const now = box.current?.getBoundingClientRect();
			if (!start || !now || Math.abs(now.top - start.top) > 1 || Math.abs(now.left - start.left) > 1) setOpen(false);
		};
		document.addEventListener("pointerdown", away);
		document.addEventListener("keydown", esc);
		window.addEventListener("scroll", close, true);
		window.addEventListener("resize", close);
		return () => {
			document.removeEventListener("pointerdown", away);
			document.removeEventListener("keydown", esc);
			window.removeEventListener("scroll", close, true);
			window.removeEventListener("resize", close);
		};
	}, [open]);
	return /* @__PURE__ */ jsxs("div", {
		className: "esl-menu",
		ref: box,
		children: [/* @__PURE__ */ jsxs("button", {
			type: "button",
			className: `esl-btn is-${look} is-menu`,
			"data-command": command,
			title: label,
			"aria-label": look === "icon" ? label : void 0,
			"aria-haspopup": "menu",
			"aria-expanded": open,
			disabled,
			onClick: toggle,
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "esl-btn-icon",
					"aria-hidden": "true",
					children: icon
				}),
				look !== "icon" && /* @__PURE__ */ jsx("span", {
					className: "esl-btn-label",
					children: caption ?? label
				}),
				/* @__PURE__ */ jsx(ChevronDown, {
					className: "esl-chevron",
					"aria-hidden": "true"
				})
			]
		}), open && /* @__PURE__ */ jsx("div", {
			ref: panel,
			className: "esl-menu-panel",
			role: "menu",
			style: at,
			children: children(() => setOpen(false))
		})]
	});
};
var Swatches = ({ command, current, onPick, onNone }) => /* @__PURE__ */ jsxs("div", {
	className: "esl-swatches",
	children: [
		onNone !== void 0 && /* @__PURE__ */ jsx("button", {
			type: "button",
			className: "esl-swatch is-none",
			"data-command": `${command}:none`,
			title: "Немає",
			"aria-label": "Немає",
			"aria-pressed": current === void 0,
			onClick: onNone
		}),
		PALETTE.map((p) => /* @__PURE__ */ jsx("button", {
			type: "button",
			className: "esl-swatch",
			"data-command": `${command}:${p.color}`,
			style: { background: p.color },
			title: p.name,
			"aria-label": p.name,
			"aria-pressed": current === p.color,
			onClick: () => onPick(p.color)
		}, p.color)),
		/* @__PURE__ */ jsxs("label", {
			className: "esl-swatch-more",
			title: "Інші кольори",
			children: [
				/* @__PURE__ */ jsx(Palette, {
					className: "esl-menu-svg",
					"aria-hidden": "true"
				}),
				" Інші кольори",
				/* @__PURE__ */ jsx(ColorInput, {
					command: `${command}:custom`,
					start: current ?? "#2563eb",
					onPick
				})
			]
		})
	]
});
/**
* The browser's colour picker. It reports the colour once, when the student closes the picker (the `change` event),
* not on every move of the mouse inside it: one choice is one step to undo.
*/
var ColorInput = ({ command, start, onPick }) => {
	const ref = useRef(null);
	const pick = useRef(onPick);
	pick.current = onPick;
	useEffect(() => {
		const input = ref.current;
		if (!input) return void 0;
		const on = () => /^#[0-9a-f]{6}$/i.test(input.value) && pick.current(input.value.toLowerCase());
		input.addEventListener("change", on);
		return () => input.removeEventListener("change", on);
	}, []);
	return /* @__PURE__ */ jsx("input", {
		ref,
		type: "color",
		"data-command": command,
		defaultValue: start
	});
};
var Group$1 = ({ title, children, rows }) => /* @__PURE__ */ jsxs("div", {
	className: "esl-group",
	role: "group",
	"aria-label": title,
	children: [/* @__PURE__ */ jsx("div", {
		className: `esl-group-body ${rows ? "is-rows" : ""}`,
		children
	}), /* @__PURE__ */ jsx("div", {
		className: "esl-group-title",
		children: title
	})]
});
/** One line of buttons in a group with `rows`, as the two lines of a PowerPoint ribbon group. */
var Row = ({ children }) => /* @__PURE__ */ jsx("div", {
	className: "esl-row",
	children
});
/** A tiny picture of a layout for the menus. */
var LayoutIcon = ({ layout }) => /* @__PURE__ */ jsxs("svg", {
	width: "40",
	height: "24",
	viewBox: "0 0 40 24",
	"aria-hidden": "true",
	className: "esl-layout-icon",
	children: [
		/* @__PURE__ */ jsx("rect", {
			x: "0.5",
			y: "0.5",
			width: "39",
			height: "23",
			fill: "#fff",
			stroke: "#9ca3af"
		}),
		layout === "title" && /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("rect", {
			x: "6",
			y: "7",
			width: "28",
			height: "5",
			fill: "#6b7280"
		}), /* @__PURE__ */ jsx("rect", {
			x: "11",
			y: "14",
			width: "18",
			height: "3",
			fill: "#cbd5e1"
		})] }),
		(layout === "titleContent" || layout === "twoContent" || layout === "titleOnly") && /* @__PURE__ */ jsx("rect", {
			x: "4",
			y: "3",
			width: "32",
			height: "4",
			fill: "#6b7280"
		}),
		layout === "titleContent" && /* @__PURE__ */ jsx("rect", {
			x: "4",
			y: "9",
			width: "32",
			height: "12",
			fill: "#cbd5e1"
		}),
		layout === "twoContent" && /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("rect", {
			x: "4",
			y: "9",
			width: "15",
			height: "12",
			fill: "#cbd5e1"
		}), /* @__PURE__ */ jsx("rect", {
			x: "21",
			y: "9",
			width: "15",
			height: "12",
			fill: "#cbd5e1"
		})] })
	]
});
// src/ui/Ribbon.tsx
var TABS = [
	["file", "Файл"],
	["home", "Основне"],
	["insert", "Вставлення"],
	["design", "Конструктор"],
	["transitions", "Переходи"],
	["animations", "Анімація"],
	["show", "Показ слайдів"]
];
var SIZES = [
	12,
	14,
	18,
	20,
	24,
	28,
	32,
	36,
	40,
	44,
	48,
	54,
	60,
	66,
	72,
	80,
	96
];
/** Lucide icons draw with `currentColor`; the CSS sets their size by the look of the button. */
var shapeIcon = {
	rect: RectangleHorizontal,
	roundRect: SquareRoundCorner,
	ellipse: Circle,
	triangle: Triangle,
	star: Star,
	arrow: MoveRight,
	callout: MessageSquare,
	hexagon: Hexagon,
	heart: Heart,
	line: Slash
};
var ALIGN_NAMES = {
	left: "До лівого краю слайда",
	center: "По центру слайда",
	right: "До правого краю слайда",
	top: "До верхнього краю слайда",
	middle: "Посередині слайда",
	bottom: "До нижнього краю слайда"
};
var ALIGN_ICONS = {
	left: AlignStartVertical,
	center: AlignCenterVertical,
	right: AlignEndVertical,
	top: AlignStartHorizontal,
	middle: AlignCenterHorizontal,
	bottom: AlignEndHorizontal
};
var TRANSITION_ICONS = {
	none: Ban,
	fade: Blend,
	push: ArrowLeftToLine,
	wipe: PanelLeftClose,
	zoom: ZoomIn
};
var PARAGRAPH_ALIGN = [
	{
		align: "left",
		label: "Ліворуч",
		Icon: AlignLeft
	},
	{
		align: "center",
		label: "По центру",
		Icon: AlignCenter
	},
	{
		align: "right",
		label: "Праворуч",
		Icon: AlignRight
	}
];
/** A colour under an icon, as «Колір тексту» and «Заливка» show the current colour in PowerPoint. */
var ColorIcon = ({ Icon, color }) => /* @__PURE__ */ jsxs("span", {
	className: "esl-color-icon",
	children: [/* @__PURE__ */ jsx(Icon, {}), /* @__PURE__ */ jsx("span", {
		className: "esl-color-bar",
		style: { background: color ?? "transparent" }
	})]
});
var ShapeGrid = ({ command, onPick }) => /* @__PURE__ */ jsx("div", {
	className: "esl-grid",
	children: SHAPES.map((s) => {
		const Icon = shapeIcon[s];
		return /* @__PURE__ */ jsx("button", {
			type: "button",
			className: "esl-tile",
			"data-command": `${command}:${s}`,
			title: SHAPE_NAMES$1[s],
			"aria-label": SHAPE_NAMES$1[s],
			onClick: () => onPick(s),
			children: /* @__PURE__ */ jsx(Icon, { "aria-hidden": "true" })
		}, s);
	})
});
var LayoutItems = ({ command, current, onPick }) => /* @__PURE__ */ jsx(Fragment, { children: LAYOUTS.map((l) => /* @__PURE__ */ jsxs("button", {
	type: "button",
	role: current === void 0 ? "menuitem" : "menuitemradio",
	...current === void 0 ? {} : { "aria-checked": current === l },
	className: "esl-menu-item",
	"data-command": `${command}:${l}`,
	onClick: () => onPick(l),
	children: [
		/* @__PURE__ */ jsx(LayoutIcon, { layout: l }),
		" ",
		LAYOUT_NAMES[l]
	]
}, l)) });
var PictureLibrary = ({ command, onPick }) => /* @__PURE__ */ jsx("div", {
	className: "esl-pictures",
	children: [...new Set(LIBRARY.map((p) => p.album))].map((album) => /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
		className: "esl-album",
		children: album
	}), /* @__PURE__ */ jsx("div", {
		className: "esl-grid",
		children: LIBRARY.filter((p) => p.album === album).map((p) => /* @__PURE__ */ jsx("button", {
			type: "button",
			className: "esl-tile is-picture",
			"data-command": `${command}:${p.id}`,
			title: p.name,
			"aria-label": p.name,
			onClick: () => onPick(p.id),
			children: /* @__PURE__ */ jsx("img", {
				src: pictureUrl(p.id),
				alt: ""
			})
		}, p.id))
	})] }, album))
});
/** «Посилання»: to a slide of this deck or to a web page by `https:`. */
var LinkPanel = ({ deck, selected, onLink, close }) => {
	const [url, setUrl] = useState(selected.link && "url" in selected.link ? selected.link.url : "https://");
	const [error, setError] = useState(false);
	const current = selected.link && "slide" in selected.link ? selected.link.slide : void 0;
	return /* @__PURE__ */ jsxs("div", {
		className: "esl-link-panel",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "esl-album",
				children: "На слайд цієї презентації"
			}),
			deck.slides.map((s, i) => /* @__PURE__ */ jsxs("button", {
				type: "button",
				role: "menuitemradio",
				"aria-checked": current === s.id,
				className: "esl-menu-item",
				"data-command": `insert.link:slide:${i + 1}`,
				onClick: () => {
					onLink({ slide: s.id });
					close();
				},
				children: [
					i + 1,
					". ",
					slideTitle(s) || "Слайд без заголовка"
				]
			}, s.id)),
			/* @__PURE__ */ jsx("div", {
				className: "esl-album",
				children: "На сторінку в інтернеті"
			}),
			/* @__PURE__ */ jsxs("form", {
				className: "esl-link-form",
				onSubmit: (e) => {
					e.preventDefault();
					const safe = safeUrl(url);
					if (safe === null) setError(true);
					else {
						onLink({ url: safe });
						close();
					}
				},
				children: [/* @__PURE__ */ jsx("input", {
					className: "esl-input",
					type: "url",
					inputMode: "url",
					"aria-label": "Адреса сторінки",
					value: url,
					maxLength: 500,
					onChange: (e) => {
						setUrl(e.target.value);
						setError(false);
					}
				}), /* @__PURE__ */ jsx("button", {
					type: "submit",
					className: "esl-btn is-wide is-solid",
					children: "Додати"
				})]
			}),
			error && /* @__PURE__ */ jsx("p", {
				className: "esl-error",
				role: "alert",
				children: "Адреса має починатися з https://"
			}),
			selected.link !== void 0 && /* @__PURE__ */ jsxs("button", {
				type: "button",
				className: "esl-menu-item",
				"data-command": "insert.link.remove",
				onClick: () => {
					onLink(null);
					close();
				},
				children: [/* @__PURE__ */ jsx(X, {
					className: "esl-menu-svg",
					"aria-hidden": "true"
				}), " Прибрати посилання"]
			})
		]
	});
};
var Ribbon = ({ tab, onTab, deck, slide, selected, format: style, actions: a, files, full, onToggleFull }) => {
	const textual = selected && (selected.kind === "text" || selected.kind === "shape") ? selected : void 0;
	const list = (kind) => a.setStyle({ list: style?.list === kind ? "none" : kind });
	const first = deck.slides[0];
	const title = (first ? slideTitle(first) : "") || "Презентація";
	return /* @__PURE__ */ jsxs("div", {
		className: "esl-ribbon",
		"data-keep-editor": true,
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "esl-titlebar",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "esl-quick",
					children: [/* @__PURE__ */ jsx(Btn, {
						command: "edit.undo",
						label: "Скасувати (Ctrl+Z)",
						icon: /* @__PURE__ */ jsx(Undo2, {}),
						onClick: a.undo,
						disabled: !a.canUndo
					}), /* @__PURE__ */ jsx(Btn, {
						command: "edit.redo",
						label: "Повторити (Ctrl+Y)",
						icon: /* @__PURE__ */ jsx(Redo2, {}),
						onClick: a.redo,
						disabled: !a.canRedo
					})]
				}), /* @__PURE__ */ jsxs("div", {
					className: "esl-title",
					title,
					children: [/* @__PURE__ */ jsx(Presentation, {
						className: "esl-title-icon",
						"aria-hidden": "true"
					}), /* @__PURE__ */ jsx("span", {
						className: "esl-title-text",
						children: title
					})]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "esl-tabs",
				children: [/* @__PURE__ */ jsx("div", {
					className: "esl-tablist",
					role: "tablist",
					"aria-label": "Вкладки стрічки",
					children: TABS.filter(([id]) => files || id !== "file").map(([id, name]) => /* @__PURE__ */ jsx("button", {
						type: "button",
						role: "tab",
						"aria-selected": tab === id,
						"data-tab": id,
						className: "esl-tab",
						onClick: () => onTab(id),
						children: name
					}, id))
				}), /* @__PURE__ */ jsxs("div", {
					className: "esl-tabs-end",
					children: [/* @__PURE__ */ jsxs("button", {
						type: "button",
						className: "esl-top-btn is-primary",
						"data-command": "show.start",
						title: "Показ слайдів з початку (F5)",
						onClick: a.showFromStart,
						children: [
							/* @__PURE__ */ jsx(Play, { "aria-hidden": "true" }),
							" ",
							/* @__PURE__ */ jsx("span", {
								className: "esl-top-label",
								children: "Показ"
							})
						]
					}), /* @__PURE__ */ jsxs("button", {
						type: "button",
						className: "esl-top-btn",
						"data-command": "view.full",
						"aria-pressed": full,
						title: full ? "Вийти з повного екрана (Esc)" : "Розгорнути тренажер на весь екран",
						onClick: onToggleFull,
						children: [
							full ? /* @__PURE__ */ jsx(Minimize2, { "aria-hidden": "true" }) : /* @__PURE__ */ jsx(Maximize2, { "aria-hidden": "true" }),
							" ",
							/* @__PURE__ */ jsx("span", {
								className: "esl-top-label",
								children: full ? "Згорнути" : "На весь екран"
							})
						]
					})]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "esl-panel",
				role: "tabpanel",
				children: [
					tab === "file" && /* @__PURE__ */ jsxs(Fragment, { children: [
						/* @__PURE__ */ jsxs(Group$1, {
							title: "Презентація",
							children: [
								/* @__PURE__ */ jsx(Btn, {
									command: "file.new",
									label: "Створити нову",
									icon: /* @__PURE__ */ jsx(FilePlus, {}),
									large: true,
									onClick: a.newDeck
								}),
								/* @__PURE__ */ jsx(Btn, {
									command: "file.open",
									label: "Відкрити файл",
									icon: /* @__PURE__ */ jsx(FolderOpen, {}),
									large: true,
									onClick: a.openFile
								}),
								/* @__PURE__ */ jsx(Btn, {
									command: "file.save",
									label: "Зберегти у файл",
									icon: /* @__PURE__ */ jsx(Save, {}),
									large: true,
									onClick: a.saveFile
								})
							]
						}),
						/* @__PURE__ */ jsxs(Group$1, {
							title: "Експорт",
							children: [/* @__PURE__ */ jsx(Btn, {
								command: "file.pptx",
								label: "Завантажити PowerPoint (.pptx)",
								caption: "PowerPoint (.pptx)",
								icon: /* @__PURE__ */ jsx(Presentation, {}),
								large: true,
								onClick: a.savePptx
							}), /* @__PURE__ */ jsx(Btn, {
								command: "file.png",
								label: "Зберегти слайд як малюнок",
								caption: "Слайд як малюнок",
								icon: /* @__PURE__ */ jsx(ImageDown, {}),
								large: true,
								onClick: a.savePicture
							})]
						}),
						/* @__PURE__ */ jsx("p", {
							className: "esl-tip",
							children: "Презентація з фото сама зберігається в цьому браузері. Щоб надіслати її або перенести на інший комп'ютер, завантаж файл PowerPoint."
						})
					] }),
					tab === "home" && /* @__PURE__ */ jsxs(Fragment, { children: [
						/* @__PURE__ */ jsxs(Group$1, {
							title: "Буфер обміну",
							children: [/* @__PURE__ */ jsx(Btn, {
								command: "edit.paste",
								label: "Вставити (Ctrl+V)",
								caption: "Вставити",
								icon: /* @__PURE__ */ jsx(ClipboardPaste, {}),
								large: true,
								disabled: !a.canPaste,
								onClick: a.paste
							}), /* @__PURE__ */ jsxs(Stack, { children: [
								/* @__PURE__ */ jsx(Btn, {
									command: "edit.cut",
									label: "Вирізати (Ctrl+X)",
									icon: /* @__PURE__ */ jsx(Scissors, {}),
									disabled: !selected,
									onClick: a.cut
								}),
								/* @__PURE__ */ jsx(Btn, {
									command: "edit.copy",
									label: "Копіювати (Ctrl+C)",
									icon: /* @__PURE__ */ jsx(Copy, {}),
									disabled: !selected,
									onClick: a.copy
								}),
								/* @__PURE__ */ jsx(Btn, {
									command: "edit.duplicate",
									label: "Дублювати об'єкт (Ctrl+D)",
									icon: /* @__PURE__ */ jsx(CopyPlus, {}),
									disabled: !selected,
									onClick: a.duplicateElement
								})
							] })]
						}),
						/* @__PURE__ */ jsxs(Group$1, {
							title: "Слайди",
							children: [/* @__PURE__ */ jsx(Menu, {
								command: "slide.new",
								label: "Створити слайд",
								icon: /* @__PURE__ */ jsx(SquarePlus, {}),
								large: true,
								children: (close) => /* @__PURE__ */ jsx(LayoutItems, {
									command: "slide.new",
									current: void 0,
									onPick: (l) => {
										a.newSlide(l);
										close();
									}
								})
							}), /* @__PURE__ */ jsxs(Stack, { children: [
								/* @__PURE__ */ jsx(Menu, {
									command: "slide.layout",
									label: "Макет",
									icon: /* @__PURE__ */ jsx(LayoutTemplate, {}),
									children: (close) => /* @__PURE__ */ jsx(LayoutItems, {
										command: "slide.layout",
										current: slide.layout,
										onPick: (l) => {
											a.setLayout(l);
											close();
										}
									})
								}),
								/* @__PURE__ */ jsx(Btn, {
									command: "slide.duplicate",
									label: "Дублювати слайд",
									caption: "Дублювати",
									icon: /* @__PURE__ */ jsx(Copy, {}),
									wide: true,
									onClick: a.duplicateSlide
								}),
								/* @__PURE__ */ jsx(Btn, {
									command: "slide.delete",
									label: "Видалити слайд",
									caption: "Видалити",
									icon: /* @__PURE__ */ jsx(Trash2, {}),
									wide: true,
									onClick: a.deleteSlide
								})
							] })]
						}),
						/* @__PURE__ */ jsxs(Group$1, {
							title: "Шрифт",
							rows: true,
							children: [/* @__PURE__ */ jsxs(Row, { children: [
								/* @__PURE__ */ jsx("select", {
									className: "esl-select",
									"aria-label": "Шрифт",
									"data-command": "format.font",
									disabled: !style,
									value: style?.font ?? "Arial",
									onChange: (e) => a.format({ font: FONTS.find((f) => f === e.target.value) ?? "Arial" }),
									children: FONTS.map((f) => /* @__PURE__ */ jsx("option", {
										value: f,
										children: f
									}, f))
								}),
								/* @__PURE__ */ jsx("select", {
									className: "esl-select is-narrow",
									"aria-label": "Розмір шрифту",
									"data-command": "format.size",
									disabled: !style,
									value: style?.size ?? 28,
									onChange: (e) => a.format({ size: Number(e.target.value) }),
									children: [.../* @__PURE__ */ new Set([...SIZES, style?.size ?? 28])].sort((x, y) => x - y).map((s) => /* @__PURE__ */ jsx("option", {
										value: s,
										children: s
									}, s))
								}),
								/* @__PURE__ */ jsx(Btn, {
									command: "format.grow",
									label: "Збільшити шрифт (Ctrl+])",
									icon: /* @__PURE__ */ jsx(AArrowUp, {}),
									disabled: !style,
									onClick: () => a.growFont(1)
								}),
								/* @__PURE__ */ jsx(Btn, {
									command: "format.shrink",
									label: "Зменшити шрифт (Ctrl+[)",
									icon: /* @__PURE__ */ jsx(AArrowDown, {}),
									disabled: !style,
									onClick: () => a.growFont(-1)
								}),
								/* @__PURE__ */ jsx(Btn, {
									command: "format.clear",
									label: "Очистити форматування",
									icon: /* @__PURE__ */ jsx(RemoveFormatting, {}),
									disabled: !style,
									onClick: a.clearFormat
								})
							] }), /* @__PURE__ */ jsxs(Row, { children: [
								/* @__PURE__ */ jsx(Btn, {
									command: "format.bold",
									label: "Жирний (Ctrl+B)",
									icon: /* @__PURE__ */ jsx("b", {
										className: "esl-letter",
										children: "Ж"
									}),
									disabled: !style,
									pressed: style?.bold ?? false,
									onClick: () => a.format({ bold: !style?.bold })
								}),
								/* @__PURE__ */ jsx(Btn, {
									command: "format.italic",
									label: "Курсив (Ctrl+I)",
									icon: /* @__PURE__ */ jsx("i", {
										className: "esl-letter is-serif",
										children: "К"
									}),
									disabled: !style,
									pressed: style?.italic ?? false,
									onClick: () => a.format({ italic: !style?.italic })
								}),
								/* @__PURE__ */ jsx(Btn, {
									command: "format.underline",
									label: "Підкреслений (Ctrl+U)",
									icon: /* @__PURE__ */ jsx("u", {
										className: "esl-letter",
										children: "П"
									}),
									disabled: !style,
									pressed: style?.underline ?? false,
									onClick: () => a.format({ underline: !style?.underline })
								}),
								/* @__PURE__ */ jsx(Btn, {
									command: "format.strike",
									label: "Закреслений",
									icon: /* @__PURE__ */ jsx("s", {
										className: "esl-letter is-small",
										children: "abc"
									}),
									disabled: !style,
									pressed: style?.strike ?? false,
									onClick: () => a.format({ strike: !style?.strike })
								}),
								/* @__PURE__ */ jsx(Btn, {
									command: "format.superscript",
									label: "Надрядковий знак (Ctrl+Shift+=)",
									icon: /* @__PURE__ */ jsx(Superscript, {}),
									disabled: !style,
									pressed: style?.script === "super",
									onClick: () => a.format({ script: style?.script === "super" ? null : "super" })
								}),
								/* @__PURE__ */ jsx(Btn, {
									command: "format.subscript",
									label: "Підрядковий знак (Ctrl+=)",
									icon: /* @__PURE__ */ jsx(Subscript, {}),
									disabled: !style,
									pressed: style?.script === "sub",
									onClick: () => a.format({ script: style?.script === "sub" ? null : "sub" })
								}),
								/* @__PURE__ */ jsx("span", {
									className: "esl-divider",
									"aria-hidden": "true"
								}),
								/* @__PURE__ */ jsx(Menu, {
									command: "format.color",
									label: "Колір тексту",
									icon: /* @__PURE__ */ jsx(ColorIcon, {
										Icon: Baseline,
										color: style?.color ?? "#1f2937"
									}),
									iconOnly: true,
									disabled: !style,
									children: (close) => /* @__PURE__ */ jsx(Swatches, {
										command: "format.color",
										current: style?.color,
										onPick: (c) => {
											a.format({ color: c });
											close();
										}
									})
								})
							] })]
						}),
						/* @__PURE__ */ jsxs(Group$1, {
							title: "Абзац",
							rows: true,
							children: [/* @__PURE__ */ jsxs(Row, { children: [
								/* @__PURE__ */ jsx(Btn, {
									command: "format.list:bullet",
									label: "Маркери",
									icon: /* @__PURE__ */ jsx(List, {}),
									disabled: !style,
									pressed: style?.list === "bullet",
									onClick: () => list("bullet")
								}),
								/* @__PURE__ */ jsx(Btn, {
									command: "format.list:number",
									label: "Нумерація",
									icon: /* @__PURE__ */ jsx(ListOrdered, {}),
									disabled: !style,
									pressed: style?.list === "number",
									onClick: () => list("number")
								}),
								/* @__PURE__ */ jsx(Menu, {
									command: "format.lineSpacing",
									label: "Міжрядковий інтервал",
									icon: /* @__PURE__ */ jsx(UnfoldVertical, {}),
									iconOnly: true,
									disabled: !style,
									children: (close) => LINE_SPACINGS.map((l) => /* @__PURE__ */ jsx("button", {
										type: "button",
										role: "menuitemradio",
										"aria-checked": style?.lineSpacing === l,
										className: "esl-menu-item",
										"data-command": `format.lineSpacing:${l}`,
										onClick: () => {
											a.setStyle({ lineSpacing: l });
											close();
										},
										children: l.toFixed(l === 1.15 ? 2 : 1).replace(".", ",")
									}, l))
								})
							] }), /* @__PURE__ */ jsx(Row, { children: PARAGRAPH_ALIGN.map(({ align: al, label, Icon }) => /* @__PURE__ */ jsx(Btn, {
								command: `format.align:${al}`,
								label,
								icon: /* @__PURE__ */ jsx(Icon, {}),
								disabled: !style,
								pressed: style?.align === al,
								onClick: () => a.setStyle({ align: al })
							}, al)) })]
						}),
						/* @__PURE__ */ jsxs(Group$1, {
							title: "Креслення",
							children: [/* @__PURE__ */ jsx(Menu, {
								command: "draw.shape",
								label: "Фігури",
								icon: /* @__PURE__ */ jsx(Shapes, {}),
								large: true,
								children: (close) => /* @__PURE__ */ jsx(ShapeGrid, {
									command: "draw.shape",
									onPick: (s) => {
										a.insertShape(s);
										close();
									}
								})
							}), /* @__PURE__ */ jsxs(Stack, { children: [/* @__PURE__ */ jsx(Menu, {
								command: "format.fill",
								label: "Заливка",
								icon: /* @__PURE__ */ jsx(ColorIcon, {
									Icon: PaintBucket,
									color: textual?.fill
								}),
								disabled: !textual,
								children: (close) => /* @__PURE__ */ jsx(Swatches, {
									command: "format.fill",
									current: textual?.fill,
									onPick: (c) => {
										a.setFill(c);
										close();
									},
									...textual?.kind === "text" ? { onNone: () => {
										a.setFill(null);
										close();
									} } : {}
								})
							}), /* @__PURE__ */ jsx(Menu, {
								command: "format.stroke",
								label: "Контур",
								icon: /* @__PURE__ */ jsx(ColorIcon, {
									Icon: PenLine,
									color: selected?.kind === "shape" ? selected.stroke : void 0
								}),
								disabled: selected?.kind !== "shape",
								children: (close) => /* @__PURE__ */ jsx(Swatches, {
									command: "format.stroke",
									current: selected?.kind === "shape" ? selected.stroke : void 0,
									onPick: (c) => {
										a.setStroke(c);
										close();
									}
								})
							})] })]
						}),
						/* @__PURE__ */ jsxs(Group$1, {
							title: "Упорядкування",
							children: [/* @__PURE__ */ jsxs(Stack, { children: [
								/* @__PURE__ */ jsx(Btn, {
									command: "arrange.front",
									label: "На передній план",
									icon: /* @__PURE__ */ jsx(BringToFront, {}),
									wide: true,
									disabled: !selected,
									onClick: () => a.arrange("front")
								}),
								/* @__PURE__ */ jsx(Btn, {
									command: "arrange.back",
									label: "На задній план",
									icon: /* @__PURE__ */ jsx(SendToBack, {}),
									wide: true,
									disabled: !selected,
									onClick: () => a.arrange("back")
								}),
								/* @__PURE__ */ jsx(Menu, {
									command: "arrange.pane",
									label: "Область виділення",
									icon: /* @__PURE__ */ jsx(Layers, {}),
									children: () => /* @__PURE__ */ jsx(SelectionPane, {
										slide,
										selectedId: selected?.id ?? null,
										onSelect: a.selectElement,
										onRename: a.renameElement
									})
								}),
								/* @__PURE__ */ jsx(Menu, {
									command: "arrange.align",
									label: "Вирівняти",
									icon: /* @__PURE__ */ jsx(AlignCenterHorizontal, {}),
									disabled: !selected,
									children: (close) => Object.keys(ALIGN_NAMES).map((w) => {
										const Icon = ALIGN_ICONS[w];
										return /* @__PURE__ */ jsxs("button", {
											type: "button",
											role: "menuitem",
											className: "esl-menu-item",
											"data-command": `arrange.align:${w}`,
											onClick: () => {
												a.alignToSlide(w);
												close();
											},
											children: [
												/* @__PURE__ */ jsx(Icon, {
													className: "esl-menu-svg",
													"aria-hidden": "true"
												}),
												" ",
												ALIGN_NAMES[w]
											]
										}, w);
									})
								})
							] }), /* @__PURE__ */ jsx(Btn, {
								command: "element.delete",
								label: "Видалити об'єкт (Delete)",
								caption: "Видалити",
								icon: /* @__PURE__ */ jsx(Trash2, {}),
								large: true,
								disabled: !selected,
								onClick: a.deleteElement
							})]
						})
					] }),
					tab === "insert" && /* @__PURE__ */ jsxs(Fragment, { children: [
						/* @__PURE__ */ jsx(Group$1, {
							title: "Слайди",
							children: /* @__PURE__ */ jsx(Menu, {
								command: "insert.slide",
								label: "Створити слайд",
								icon: /* @__PURE__ */ jsx(SquarePlus, {}),
								large: true,
								children: (close) => /* @__PURE__ */ jsx(LayoutItems, {
									command: "insert.slide",
									current: void 0,
									onPick: (l) => {
										a.newSlide(l);
										close();
									}
								})
							})
						}),
						/* @__PURE__ */ jsxs(Group$1, {
							title: "Зображення",
							children: [/* @__PURE__ */ jsx(Btn, {
								command: "insert.upload",
								label: "Моє фото",
								icon: /* @__PURE__ */ jsx(ImagePlus, {}),
								large: true,
								onClick: () => a.uploadPicture("element")
							}), /* @__PURE__ */ jsx(Menu, {
								command: "insert.picture",
								label: "Малюнок",
								icon: /* @__PURE__ */ jsx(Images, {}),
								large: true,
								children: (close) => /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs("button", {
									type: "button",
									className: "esl-menu-item",
									"data-command": "insert.picture:upload",
									onClick: () => {
										close();
										a.uploadPicture("element");
									},
									children: [/* @__PURE__ */ jsx(Camera, {
										className: "esl-menu-svg",
										"aria-hidden": "true"
									}), " З цього пристрою…"]
								}), /* @__PURE__ */ jsx(PictureLibrary, {
									command: "insert.picture",
									onPick: (id) => {
										a.insertPicture(id);
										close();
									}
								})] })
							})]
						}),
						/* @__PURE__ */ jsx(Group$1, {
							title: "Ілюстрації",
							children: /* @__PURE__ */ jsx(Menu, {
								command: "insert.shape",
								label: "Фігури",
								icon: /* @__PURE__ */ jsx(Shapes, {}),
								large: true,
								children: (close) => /* @__PURE__ */ jsx(ShapeGrid, {
									command: "insert.shape",
									onPick: (s) => {
										a.insertShape(s);
										close();
									}
								})
							})
						}),
						/* @__PURE__ */ jsx(Group$1, {
							title: "Текст",
							children: /* @__PURE__ */ jsx(Btn, {
								command: "insert.text",
								label: "Напис",
								icon: /* @__PURE__ */ jsx(Type, {}),
								large: true,
								onClick: a.insertText
							})
						}),
						/* @__PURE__ */ jsx(Group$1, {
							title: "Посилання",
							children: /* @__PURE__ */ jsx(Menu, {
								command: "insert.link",
								label: "Посилання",
								icon: /* @__PURE__ */ jsx(Link, {}),
								large: true,
								disabled: !selected,
								children: (close) => selected ? /* @__PURE__ */ jsx(LinkPanel, {
									deck,
									selected,
									onLink: a.setLink,
									close
								}) : null
							})
						}),
						/* @__PURE__ */ jsx("p", {
							className: "esl-tip",
							children: "Фото можна також вставити з буфера (Ctrl+V) або перетягнути на слайд."
						})
					] }),
					tab === "design" && /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(Group$1, {
						title: "Теми",
						children: /* @__PURE__ */ jsx("div", {
							className: "esl-themes",
							children: THEMES.map((t) => /* @__PURE__ */ jsxs("button", {
								type: "button",
								className: "esl-theme",
								"data-command": `design.theme:${t.id}`,
								title: `Тема «${t.name}» для всіх слайдів`,
								"aria-label": `Тема «${t.name}»`,
								style: {
									background: t.background,
									color: t.title,
									fontFamily: t.font
								},
								onClick: () => a.applyTheme(t),
								children: [/* @__PURE__ */ jsx("span", {
									className: "esl-theme-aa",
									children: "Аа"
								}), /* @__PURE__ */ jsx("span", {
									className: "esl-theme-bar",
									style: { background: t.text }
								})]
							}, t.id))
						})
					}), /* @__PURE__ */ jsx(Group$1, {
						title: "Формат тла",
						children: /* @__PURE__ */ jsxs(Stack, { children: [
							/* @__PURE__ */ jsx(Menu, {
								command: "design.background",
								label: "Колір тла",
								icon: /* @__PURE__ */ jsx(ColorIcon, {
									Icon: PaintBucket,
									color: slide.background
								}),
								children: (close) => /* @__PURE__ */ jsx(Swatches, {
									command: "design.background",
									current: slide.background,
									onPick: (c) => {
										a.setBackground(c);
										close();
									}
								})
							}),
							/* @__PURE__ */ jsx(Menu, {
								command: "design.backgroundImage",
								label: "Малюнок тла",
								icon: /* @__PURE__ */ jsx(Image$1, {}),
								children: (close) => /* @__PURE__ */ jsxs(Fragment, { children: [
									/* @__PURE__ */ jsxs("button", {
										type: "button",
										className: "esl-menu-item",
										"data-command": "design.backgroundImage:upload",
										onClick: () => {
											close();
											a.uploadPicture("background");
										},
										children: [/* @__PURE__ */ jsx(Camera, {
											className: "esl-menu-svg",
											"aria-hidden": "true"
										}), " Моє фото з цього пристрою…"]
									}),
									slide.backgroundImage !== void 0 && /* @__PURE__ */ jsxs("button", {
										type: "button",
										className: "esl-menu-item",
										"data-command": "design.backgroundImage:none",
										onClick: () => {
											a.setBackgroundImage(null);
											close();
										},
										children: [/* @__PURE__ */ jsx(X, {
											className: "esl-menu-svg",
											"aria-hidden": "true"
										}), " Прибрати малюнок тла"]
									}),
									/* @__PURE__ */ jsx(PictureLibrary, {
										command: "design.backgroundImage",
										onPick: (id) => {
											a.setBackgroundImage(id);
											close();
										}
									})
								] })
							}),
							/* @__PURE__ */ jsx(Btn, {
								command: "design.background.all",
								label: "Застосувати до всіх",
								icon: /* @__PURE__ */ jsx(CheckCheck, {}),
								wide: true,
								onClick: a.backgroundToAll
							})
						] })
					})] }),
					tab === "transitions" && /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(Group$1, {
						title: "Перехід до цього слайда",
						children: TRANSITIONS.map((t) => {
							const Icon = TRANSITION_ICONS[t];
							return /* @__PURE__ */ jsx(Btn, {
								command: `transition:${t}`,
								label: TRANSITION_NAMES[t],
								icon: /* @__PURE__ */ jsx(Icon, {}),
								large: true,
								pressed: slide.transition.effect === t,
								onClick: () => a.setTransition(t)
							}, t);
						})
					}), /* @__PURE__ */ jsx(Group$1, {
						title: "Час",
						children: /* @__PURE__ */ jsx(Btn, {
							command: "transition.all",
							label: "Застосувати до всіх",
							icon: /* @__PURE__ */ jsx(CheckCheck, {}),
							large: true,
							onClick: a.transitionToAll
						})
					})] }),
					tab === "animations" && /* @__PURE__ */ jsxs(Fragment, { children: [
						Object.keys(EFFECTS).map((g) => /* @__PURE__ */ jsx(Group$1, {
							title: GROUP_NAMES[g],
							children: EFFECTS[g].map((ef) => /* @__PURE__ */ jsx(Btn, {
								command: `animation:${g}:${ef}`,
								label: EFFECT_NAMES[ef],
								icon: /* @__PURE__ */ jsx(Star, { className: `esl-star is-${g}` }),
								large: true,
								disabled: !selected,
								pressed: selected?.animation?.effect === ef,
								onClick: () => a.setAnimation(g, ef)
							}, ef))
						}, g)),
						/* @__PURE__ */ jsx(Group$1, {
							title: "Час",
							children: /* @__PURE__ */ jsxs(Stack, { children: [/* @__PURE__ */ jsxs("select", {
								className: "esl-select",
								"aria-label": "Початок анімації",
								"data-command": "animation.start",
								disabled: !selected?.animation,
								value: selected?.animation?.start ?? "click",
								onChange: (e) => a.setAnimationStart(e.target.value === "with" ? "with" : e.target.value === "after" ? "after" : "click"),
								children: [
									/* @__PURE__ */ jsx("option", {
										value: "click",
										children: "За клацанням"
									}),
									/* @__PURE__ */ jsx("option", {
										value: "with",
										children: "Разом з попереднім"
									}),
									/* @__PURE__ */ jsx("option", {
										value: "after",
										children: "Після попереднього"
									})
								]
							}), /* @__PURE__ */ jsx(Btn, {
								command: "animation.remove",
								label: "Прибрати анімацію",
								icon: /* @__PURE__ */ jsx(X, {}),
								wide: true,
								disabled: !selected?.animation,
								onClick: a.removeAnimation
							})] })
						}),
						/* @__PURE__ */ jsx(Group$1, {
							title: "Розширена анімація",
							children: /* @__PURE__ */ jsx(Menu, {
								command: "animation.trigger",
								label: "Тригер",
								icon: /* @__PURE__ */ jsx(MousePointerClick, {}),
								large: true,
								disabled: !selected?.animation,
								children: (close) => selected ? /* @__PURE__ */ jsx(TriggerPanel, {
									slide,
									selected,
									onTrigger: a.setTrigger,
									close
								}) : null
							})
						}),
						!selected && /* @__PURE__ */ jsx("p", {
							className: "esl-tip",
							children: "Спершу клацни об'єкт на слайді."
						}),
						selected?.animation?.trigger !== void 0 && /* @__PURE__ */ jsxs("p", {
							className: "esl-tip",
							children: [
								"Тригер: за клацанням на «",
								slide.elements.find((e) => e.id === selected.animation?.trigger)?.name ?? "?",
								"»"
							]
						})
					] }),
					tab === "show" && /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs(Group$1, {
						title: "Почати показ",
						children: [/* @__PURE__ */ jsx(Btn, {
							command: "show.start",
							label: "З початку (F5)",
							caption: "З початку",
							icon: /* @__PURE__ */ jsx(Play, {}),
							large: true,
							onClick: a.showFromStart
						}), /* @__PURE__ */ jsx(Btn, {
							command: "show.current",
							label: "З поточного слайда (Shift+F5)",
							caption: "З поточного слайда",
							icon: /* @__PURE__ */ jsx(MonitorPlay, {}),
							large: true,
							onClick: a.showFromCurrent
						})]
					}), /* @__PURE__ */ jsx(Group$1, {
						title: "Налаштування",
						children: /* @__PURE__ */ jsx(Btn, {
							command: "slide.hide",
							label: "Приховати слайд",
							icon: /* @__PURE__ */ jsx(EyeOff, {}),
							large: true,
							pressed: slide.hidden,
							onClick: a.toggleHidden
						})
					})] })
				]
			})
		]
	});
};
// src/ui/saveOnLeave.ts
/**
* Keeps what the student is typing when the page goes away (a reload, a closed tab, a phone that switches apps).
* A text box saves its text when it loses the focus, and a reload gives it no blur: this saves it at once instead,
* so `onChange` of the trainer gets the deck before the page is gone.
*/
var useSaveOnLeave = (save) => {
	const latest = useRef(save);
	latest.current = save;
	useEffect(() => {
		const now = () => flushSync(() => latest.current());
		const onHidden = () => {
			if (document.visibilityState === "hidden") now();
		};
		window.addEventListener("pagehide", now);
		document.addEventListener("visibilitychange", onHidden);
		return () => {
			window.removeEventListener("pagehide", now);
			document.removeEventListener("visibilitychange", onHidden);
		};
	}, []);
};
// src/ui/textDraw.ts
var measureContext = null;
var widths = /* @__PURE__ */ new Map();
var MAX_CACHED = 5e3;
/** Width of a text in a font, by the browser; cached, because a slide is drawn many times while it is edited. */
var measureText = (text, font) => {
	const key = `${font}\u0000${text}`;
	const known = widths.get(key);
	if (known !== void 0) return known;
	measureContext ??= document.createElement("canvas").getContext("2d");
	if (!measureContext) return text.length * 10;
	measureContext.font = font;
	const w = measureContext.measureText(text).width;
	if (widths.size > MAX_CACHED) widths.clear();
	widths.set(key, w);
	return w;
};
/** Fonts load after the first drawing: the widths measured with a fallback font must go. */
var forgetWidths = () => widths.clear();
var layoutBox = (f, width, height, middle) => layoutText(f, width, height, middle, measureText);
/** The scene function of a Konva shape that draws a laid-out text. */
var drawText = (layout, colour) => (ctx) => {
	ctx.setAttr("textBaseline", "alphabetic");
	for (const p of layout.pieces) {
		const fill = colour ?? p.style.color;
		ctx.setAttr("font", cssFont(p.style, p.size));
		ctx.setAttr("fillStyle", fill);
		ctx.fillText(p.text, p.x, p.y);
		const thick = Math.max(1, p.size / 16);
		if (p.style.underline) ctx.fillRect(p.x, p.y + p.size * .1, p.width, thick);
		if (p.style.strike) ctx.fillRect(p.x, p.y - p.size * .3, p.width, thick);
	}
};
/** Grows when the page has loaded a font, so the text is laid out again with its real widths. */
var useFontsVersion = () => {
	const [version, setVersion] = useState(0);
	useEffect(() => {
		const fonts = typeof document === "undefined" ? void 0 : document.fonts;
		if (!fonts) return void 0;
		let alive = true;
		const on = () => {
			if (!alive) return;
			forgetWidths();
			setVersion((v) => v + 1);
		};
		fonts.addEventListener("loadingdone", on);
		fonts.ready.then(on);
		return () => {
			alive = false;
			fonts.removeEventListener("loadingdone", on);
		};
	}, []);
	return version;
};
// src/ui/RichTextEditor.tsx
/**
* Typing in a text box: a `contenteditable` element over the slide, so the student can select a word and make it bold,
* as in PowerPoint. The page owns the text: typing, Enter, paste and the format commands change the model
* (`richText.ts`), and the element is drawn again from it. Only what the browser must do itself (deleting a word,
* the letters of a phone keyboard or an IME) goes the browser way; then the text is read back from the element.
*
* The element is filled with `textContent` only, never with HTML, and a paste takes the plain text only.
*/
/** Typing that follows within this time is one step of Ctrl+Z. */
var TYPING_STEP_MS = 800;
var formattedOf = (el) => ({
	text: el.text,
	style: el.style,
	...el.runs ? { runs: el.runs } : {}
});
/** CSS of one run, at the zoom of the slide. */
var runCss = (span, s, scale) => {
	span.style.fontFamily = `"${s.font}"`;
	span.style.fontSize = `${(s.script === "none" ? s.size : s.size * SCRIPT_SCALE) * scale}px`;
	span.style.fontWeight = s.bold ? "700" : "400";
	span.style.fontStyle = s.italic ? "italic" : "normal";
	span.style.textDecoration = [s.underline ? "underline" : "", s.strike ? "line-through" : ""].join(" ").trim() || "none";
	span.style.color = s.color;
	span.style.verticalAlign = s.script === "super" ? "super" : s.script === "sub" ? "sub" : "baseline";
};
/** Leaves of the element in order: text nodes and line breaks. */
var leaves = (root) => {
	const out = [];
	const walk = (n) => {
		for (const c of Array.from(n.childNodes)) if (c.nodeType === Node.TEXT_NODE || c.nodeName === "BR") out.push(c);
		else walk(c);
	};
	walk(root);
	return out;
};
/** A line break counts as a letter, except the last one, which only holds an empty last line open. */
var leafLength = (n, last) => n.nodeType === Node.TEXT_NODE ? (n.textContent ?? "").length : last ? 0 : 1;
var offsetOf = (root, node, offset) => {
	const all = leaves(root);
	const point = document.createRange();
	point.setStart(node, offset);
	let total = 0;
	for (const [i, leaf] of all.entries()) {
		if (leaf === node) return total + Math.min(offset, leafLength(leaf, i === all.length - 1));
		const r = document.createRange();
		r.selectNode(leaf);
		if (point.compareBoundaryPoints(Range.START_TO_END, r) < 0) break;
		total += leafLength(leaf, i === all.length - 1);
	}
	return total;
};
var readSelection = (root) => {
	const s = window.getSelection();
	if (!s || s.rangeCount === 0 || !s.anchorNode || !s.focusNode || !root.contains(s.anchorNode) || !root.contains(s.focusNode)) return null;
	const a = offsetOf(root, s.anchorNode, s.anchorOffset);
	const b = offsetOf(root, s.focusNode, s.focusOffset);
	return {
		start: Math.min(a, b),
		end: Math.max(a, b)
	};
};
var pointAt = (root, pos) => {
	const all = leaves(root);
	let acc = 0;
	for (const [i, leaf] of all.entries()) {
		const len = leafLength(leaf, i === all.length - 1);
		if (leaf.nodeType === Node.TEXT_NODE && pos <= acc + len) return {
			node: leaf,
			offset: pos - acc
		};
		if (leaf.nodeName === "BR" && pos <= acc && leaf.parentNode) return {
			node: leaf.parentNode,
			offset: Array.from(leaf.parentNode.childNodes).indexOf(leaf)
		};
		acc += len;
	}
	return {
		node: root,
		offset: root.childNodes.length > 0 && root.lastChild?.nodeName === "BR" ? root.childNodes.length - 1 : root.childNodes.length
	};
};
var writeSelection = (root, sel) => {
	const s = window.getSelection();
	if (!s) return;
	const a = pointAt(root, sel.start);
	const b = pointAt(root, sel.end);
	s.setBaseAndExtent(a.node, a.offset, b.node, b.offset);
};
/** Fills the element from the model. Each run is a span; its style index stays on clones the browser makes. */
var draw = (root, f, scale, styles) => {
	styles.length = 0;
	root.style.textAlign = f.style.align;
	root.style.lineHeight = String(f.style.lineSpacing);
	root.replaceChildren();
	for (const r of runsOf(f)) {
		if (r.text === "") continue;
		const span = document.createElement("span");
		span.dataset.run = String(styles.length);
		styles.push(r.style);
		runCss(span, charStyle(f.style, r.style), scale);
		span.textContent = r.text;
		root.append(span);
	}
	if (f.text === "" || f.text.endsWith("\n")) root.append(document.createElement("br"));
};
/** Reads the text back after the browser changed it itself. */
var read = (root, box, styles) => {
	const runs = [];
	const all = leaves(root);
	const last = all[all.length - 1];
	const walk = (n, style) => {
		for (const c of Array.from(n.childNodes)) if (c.nodeType === Node.TEXT_NODE) runs.push({
			text: (c.textContent ?? "").replace(/ /g, " "),
			style
		});
		else if (c.nodeName === "BR") {
			if (c !== last) runs.push({
				text: "\n",
				style
			});
		} else if (c instanceof HTMLElement) {
			const index = Number(c.dataset.run);
			const own = Number.isInteger(index) ? styles[index] : void 0;
			if ((c.nodeName === "DIV" || c.nodeName === "P") && runs.some((r) => r.text !== "")) runs.push({
				text: "\n",
				style
			});
			walk(c, own ?? style);
		}
	};
	walk(root, {});
	const text = runs.map((r) => r.text).join("").slice(0, LIMITS.textLength);
	return settle(text, box.style, runs.map((r) => r.text).join("") === text ? runs : [{
		text,
		style: {}
	}]);
};
/** The previous letter starts here: a pair of UTF-16 units (an emoji) is one letter. */
var prevLetter = (text, at) => at >= 2 && /[\uDC00-\uDFFF]/.test(text.charAt(at - 1)) && /[\uD800-\uDBFF]/.test(text.charAt(at - 2)) ? at - 2 : Math.max(0, at - 1);
var nextLetter = (text, at) => /[\uD800-\uDBFF]/.test(text.charAt(at)) && /[\uDC00-\uDFFF]/.test(text.charAt(at + 1)) ? at + 2 : Math.min(text.length, at + 1);
var lower = (k) => k.toLowerCase();
var RichTextEditor = forwardRef(({ el, scale, onCommit, onClose, onFormatState, middle }, handle) => {
	const ref = useRef(null);
	const model = useRef(formattedOf(el));
	const styles = useRef([]);
	const sel = useRef({
		start: el.text.length,
		end: el.text.length
	});
	/** The style of the next letters, after a format command with nothing selected, at this caret position. */
	const pending = useRef(null);
	const past = useRef([]);
	const future = useRef([]);
	const lastTyping = useRef(0);
	const latest = useRef({
		onCommit,
		onFormatState,
		scale
	});
	latest.current = {
		onCommit,
		onFormatState,
		scale
	};
	/** Draws the model and puts the lines where the slide has them: at the top or in the middle of the box. */
	const show = (root, f) => {
		const k = latest.current.scale;
		draw(root, f, k, styles.current);
		const free = middle ? Math.max(0, (el.height - 16 - layoutBox(f, el.width, el.height, false).height) / 2) : 0;
		root.style.paddingTop = `${(8 + free) * k}px`;
	};
	/** Takes the selection from the page: a key may come before the `selectionchange` of Ctrl+A or Shift+arrow. */
	const syncSelection = () => {
		const root = ref.current;
		const s = root ? readSelection(root) : null;
		if (s) sel.current = s;
	};
	/** The formatting of the selection, or of the next letters typed. */
	const current = () => {
		syncSelection();
		const f = model.current;
		const p = pending.current;
		const s = sel.current;
		return p && p.at === s.start && s.start === s.end ? charStyle(f.style, p.style) : rangeStyle(f, s.start, s.end);
	};
	const report = () => latest.current.onFormatState(current());
	const remember = (typing) => {
		const now = Date.now();
		if (!typing || now - lastTyping.current > TYPING_STEP_MS) {
			past.current = [...past.current.slice(-99), {
				f: model.current,
				sel: sel.current
			}];
			future.current = [];
		}
		lastTyping.current = typing ? now : 0;
	};
	/** Puts a new model in place and draws it, with the caret or selection at `next`. */
	const apply = (f, next) => {
		model.current = f;
		sel.current = next;
		const root = ref.current;
		if (!root) return;
		show(root, f);
		if (document.activeElement !== root) root.focus({ preventScroll: true });
		writeSelection(root, next);
		report();
	};
	const insert = (data) => {
		const f = model.current;
		const { start, end } = sel.current;
		const room = LIMITS.textLength - (f.text.length - (end - start));
		const text = data.replace(/\r\n?/g, "\n").slice(0, Math.max(0, room));
		if (text === "" && start === end) return;
		const p = pending.current;
		const style = p && p.at === start && start === end ? p.style : runStyleAt(f, start);
		remember(text.length === 1 && text !== "\n");
		pending.current = null;
		apply(replaceRange(f, start, end, text, style), {
			start: start + text.length,
			end: start + text.length
		});
	};
	const remove = (forward) => {
		const f = model.current;
		const { start, end } = sel.current;
		const [a, b] = start !== end ? [start, end] : forward ? [start, nextLetter(f.text, start)] : [prevLetter(f.text, start), start];
		if (a === b) return;
		remember(true);
		apply(replaceRange(f, a, b, "", {}), {
			start: a,
			end: a
		});
	};
	const format = (fmt) => {
		syncSelection();
		const f = model.current;
		const { start, end } = sel.current;
		if (f.text === "") {
			remember(false);
			apply(formatAll(f, fmt), sel.current);
		} else if (start === end) {
			const base = pending.current?.at === start ? pending.current.style : runStyleAt(f, start);
			pending.current = {
				at: start,
				style: pendingStyle(f.style, base, fmt)
			};
			ref.current?.focus({ preventScroll: true });
			if (ref.current) writeSelection(ref.current, sel.current);
			report();
		} else {
			remember(false);
			apply(formatRange(f, start, end, fmt), sel.current);
		}
	};
	const step = (from, to) => {
		const snap = from[from.length - 1];
		if (!snap) return null;
		const back = [...to, {
			f: model.current,
			sel: sel.current
		}];
		pending.current = null;
		apply(snap.f, snap.sel);
		return [from.slice(0, -1), back];
	};
	const undo = () => {
		const r = step(past.current, future.current);
		if (r) [past.current, future.current] = r;
	};
	const redo = () => {
		const r = step(future.current, past.current);
		if (r) [future.current, past.current] = r;
	};
	const paragraph = (patch) => {
		remember(false);
		apply({
			...model.current,
			style: {
				...model.current.style,
				...patch
			}
		}, sel.current);
	};
	useImperativeHandle(handle, () => ({
		format,
		paragraph
	}));
	useEffect(() => {
		const root = ref.current;
		if (!root) return void 0;
		show(root, model.current);
		root.focus({ preventScroll: true });
		writeSelection(root, sel.current);
		report();
		return () => latest.current.onCommit(model.current);
	}, []);
	useEffect(() => {
		const root = ref.current;
		if (!root || !root.firstChild) return;
		show(root, model.current);
		if (document.activeElement === root) writeSelection(root, sel.current);
	}, [scale]);
	useSaveOnLeave(() => latest.current.onCommit(model.current));
	useEffect(() => {
		const root = ref.current;
		if (!root) return void 0;
		const onBeforeInput = (e) => {
			if (e.isComposing) return;
			const s = readSelection(root);
			if (s) sel.current = s;
			const t = e.inputType;
			const own = (f) => {
				e.preventDefault();
				f();
			};
			if (t === "insertText" || t === "insertReplacementText") {
				const data = e.data ?? e.dataTransfer?.getData("text/plain") ?? "";
				own(() => insert(data));
			} else if (t === "insertParagraph" || t === "insertLineBreak") own(() => insert("\n"));
			else if (t === "insertFromPaste" || t === "insertFromDrop" || t === "insertFromYank") own(() => insert(e.dataTransfer?.getData("text/plain") ?? e.data ?? ""));
			else if (t === "deleteContentBackward") own(() => remove(false));
			else if (t === "deleteContentForward") own(() => remove(true));
			else if (t === "historyUndo") own(undo);
			else if (t === "historyRedo") own(redo);
			else if (t.startsWith("format")) e.preventDefault();
			else remember(false);
		};
		const onInput = (e) => {
			if (e instanceof InputEvent && e.isComposing) return;
			syncFromDom();
		};
		const syncFromDom = () => {
			const s = readSelection(root) ?? sel.current;
			model.current = read(root, model.current, styles.current);
			const len = model.current.text.length;
			apply(model.current, {
				start: Math.min(s.start, len),
				end: Math.min(s.end, len)
			});
		};
		const onCompositionStart = () => remember(false);
		const onSelection = () => {
			const s = readSelection(root);
			if (!s) return;
			sel.current = s;
			if (pending.current && pending.current.at !== s.start) pending.current = null;
			report();
		};
		root.addEventListener("beforeinput", onBeforeInput);
		root.addEventListener("input", onInput);
		root.addEventListener("compositionstart", onCompositionStart);
		root.addEventListener("compositionend", syncFromDom);
		document.addEventListener("selectionchange", onSelection);
		return () => {
			root.removeEventListener("beforeinput", onBeforeInput);
			root.removeEventListener("input", onInput);
			root.removeEventListener("compositionstart", onCompositionStart);
			root.removeEventListener("compositionend", syncFromDom);
			document.removeEventListener("selectionchange", onSelection);
		};
	}, []);
	const onKeyDown = (e) => {
		const ctrl = e.ctrlKey || e.metaKey;
		const key = lower(e.key);
		const run = (f) => {
			e.preventDefault();
			e.stopPropagation();
			f();
		};
		const toggle = (k) => () => format({ [k]: !current()[k] });
		if (e.key === "Escape") run(onClose);
		else if (ctrl && (key === "b" || key === "и")) run(toggle("bold"));
		else if (ctrl && (key === "i" || key === "ш")) run(toggle("italic"));
		else if (ctrl && (key === "u" || key === "г")) run(toggle("underline"));
		else if (ctrl && (key === "z" || key === "я")) run(e.shiftKey ? redo : undo);
		else if (ctrl && (key === "y" || key === "н")) run(redo);
		else if (ctrl && (e.key === "=" || e.key === "+")) {
			const script = e.shiftKey ? "super" : "sub";
			run(() => format({ script: current().script === script ? null : script }));
		}
	};
	return /* @__PURE__ */ jsx("div", {
		ref,
		className: "esl-text-editor",
		role: "textbox",
		"aria-multiline": "true",
		"aria-label": "Текст напису",
		contentEditable: true,
		suppressContentEditableWarning: true,
		spellCheck: true,
		onKeyDown,
		onBlur: (e) => {
			if (e.relatedTarget instanceof Element && e.relatedTarget.closest("[data-keep-editor]")) return;
			onClose();
		},
		style: {
			left: el.x * scale,
			top: el.y * scale,
			width: el.width * scale,
			minHeight: el.height * scale,
			transform: `rotate(${el.rotation}deg)`,
			fontFamily: `"${el.style.font}"`,
			fontSize: el.style.size * scale,
			color: el.style.color,
			padding: 8 * scale
		}
	});
});
RichTextEditor.displayName = "RichTextEditor";
// src/ui/SlideElements.tsx
var PLACEHOLDER = {
	title: "Клацніть двічі, щоб додати заголовок",
	body: "Клацніть двічі, щоб додати текст",
	caption: "Клацніть двічі, щоб додати напис"
};
/** Points of a polygon that fills a w×h box. */
var polygon = (shape, w, h) => {
	switch (shape) {
		case "triangle": return [
			w / 2,
			0,
			w,
			h,
			0,
			h
		];
		case "arrow": return [
			0,
			h * .3,
			w * .62,
			h * .3,
			w * .62,
			0,
			w,
			h / 2,
			w * .62,
			h,
			w * .62,
			h * .7,
			0,
			h * .7
		];
		case "callout": return [
			0,
			0,
			w,
			0,
			w,
			h * .72,
			w * .45,
			h * .72,
			w * .2,
			h,
			w * .25,
			h * .72,
			0,
			h * .72
		];
		case "hexagon": return [
			w * .25,
			0,
			w * .75,
			0,
			w,
			h / 2,
			w * .75,
			h,
			w * .25,
			h,
			0,
			h / 2
		];
		case "heart": {
			const pts = [];
			for (let i = 0; i < 48; i++) {
				const t = i / 48 * Math.PI * 2;
				const x = 16 * Math.sin(t) ** 3;
				const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
				pts.push(w / 2 + x / 34 * w, h * .42 - y / 30 * h);
			}
			return pts;
		}
		case "star": {
			const pts = [];
			for (let i = 0; i < 10; i++) {
				const r = i % 2 === 0 ? .5 : .2;
				const a = -Math.PI / 2 + i * Math.PI / 5;
				pts.push(w / 2 + Math.cos(a) * r * w, h * .53 + Math.sin(a) * r * h * 1.05);
			}
			return pts;
		}
		default: return [];
	}
};
var TextBody = ({ el, text, editing, empty }) => {
	const middle = el.kind === "shape" || el.kind === "text" && el.role === "title";
	const fontsReady = useFontsVersion();
	const layout = useMemo(() => layoutBox(empty ? {
		text,
		style: {
			...el.style,
			list: "none"
		}
	} : {
		text: el.text,
		style: el.style,
		...el.runs ? { runs: el.runs } : {}
	}, el.width, el.height, middle), [
		el.text,
		el.style,
		el.runs,
		el.width,
		el.height,
		middle,
		empty,
		text,
		fontsReady
	]);
	if (editing) return null;
	return /* @__PURE__ */ jsx(Shape, {
		sceneFunc: drawText(layout, empty ? "#9ca3af" : void 0),
		listening: false,
		perfectDrawEnabled: false
	});
};
var TextNode = ({ el, editor, editing }) => {
	const empty = el.text.trim() === "";
	if (empty && !editor) return null;
	return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(Rect, {
		width: el.width,
		height: el.height,
		...el.fill ? { fill: el.fill } : { fill: "rgba(0,0,0,0.001)" },
		...empty && editor ? {
			stroke: "#9ca3af",
			dash: [6, 4],
			strokeWidth: 1.5,
			strokeScaleEnabled: false
		} : {}
	}), /* @__PURE__ */ jsx(TextBody, {
		el: empty && editor ? {
			...el,
			style: {
				...el.style,
				size: Math.min(el.style.size, 28),
				bold: false
			}
		} : el,
		text: empty ? PLACEHOLDER[el.role] : el.text,
		editing,
		empty
	})] });
};
var ShapeNode = ({ el, editing }) => {
	const common = {
		fill: el.fill,
		stroke: el.stroke,
		strokeWidth: 3
	};
	return /* @__PURE__ */ jsxs(Fragment, { children: [
		el.shape === "rect" && /* @__PURE__ */ jsx(Rect, {
			width: el.width,
			height: el.height,
			...common
		}),
		el.shape === "roundRect" && /* @__PURE__ */ jsx(Rect, {
			width: el.width,
			height: el.height,
			cornerRadius: Math.min(el.width, el.height) * .18,
			...common
		}),
		el.shape === "ellipse" && /* @__PURE__ */ jsx(Ellipse, {
			x: el.width / 2,
			y: el.height / 2,
			radiusX: el.width / 2,
			radiusY: el.height / 2,
			...common
		}),
		(el.shape === "triangle" || el.shape === "arrow" || el.shape === "callout" || el.shape === "star" || el.shape === "hexagon" || el.shape === "heart") && /* @__PURE__ */ jsx(Line, {
			points: [...polygon(el.shape, el.width, el.height)],
			closed: true,
			...common,
			lineJoin: "round"
		}),
		el.shape === "line" && /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(Rect, {
			width: el.width,
			height: el.height,
			fill: "rgba(0,0,0,0.001)"
		}), /* @__PURE__ */ jsx(Line, {
			points: [
				0,
				el.height / 2,
				el.width,
				el.height / 2
			],
			stroke: el.stroke,
			strokeWidth: 4,
			lineCap: "round"
		})] }),
		el.text !== "" && el.shape !== "line" && /* @__PURE__ */ jsx(TextBody, {
			el: el.shape === "callout" ? {
				...el,
				height: el.height * .72
			} : el,
			text: el.text,
			editing
		})
	] });
};
var ImageNode = ({ el, resolve }) => {
	const image = useAssetImage(el.asset, resolve);
	return image ? /* @__PURE__ */ jsx(Image$2, {
		image,
		width: el.width,
		height: el.height
	}) : /* @__PURE__ */ jsx(Rect, {
		width: el.width,
		height: el.height,
		fill: "#e5e7eb"
	});
};
/** A background picture fills the slide and keeps its proportions: the parts outside the slide are cut off. */
var BackgroundImage = ({ asset, resolve }) => {
	const image = useAssetImage(asset, resolve);
	const ratio = libraryPicture(asset)?.ratio ?? (image && image.height > 0 ? image.width / image.height : 0);
	if (!image || !(ratio > 0)) return null;
	const width = Math.max(960, 540 * ratio);
	const height = width / ratio;
	return /* @__PURE__ */ jsx(Group, {
		clipX: 0,
		clipY: 0,
		clipWidth: 960,
		clipHeight: 540,
		listening: false,
		children: /* @__PURE__ */ jsx(Image$2, {
			image,
			x: (960 - width) / 2,
			y: (540 - height) / 2,
			width,
			height,
			listening: false
		})
	});
};
var SlideElements = ({ slide, editor = false, editingId = null, resolveAsset, nodeRef, onSelect, onEdit, onMoved, onLinkClick, triggers }) => /* @__PURE__ */ jsxs(Fragment, { children: [
	/* @__PURE__ */ jsx(Rect, {
		width: 960,
		height: 540,
		fill: slide.background,
		listening: editor,
		onMouseDown: () => onSelect?.(""),
		onTap: () => onSelect?.("")
	}),
	slide.backgroundImage !== void 0 && /* @__PURE__ */ jsx(BackgroundImage, {
		asset: slide.backgroundImage,
		resolve: resolveAsset
	}),
	slide.elements.map((el) => {
		const clickable = !editor && (el.link !== void 0 || triggers?.has(el.id) === true);
		return /* @__PURE__ */ jsxs(Group, {
			id: el.id,
			ref: (node) => nodeRef?.(el.id, node),
			x: el.x,
			y: el.y,
			rotation: el.rotation,
			draggable: editor && editingId !== el.id,
			listening: editor || clickable,
			onMouseDown: () => onSelect?.(el.id),
			onTap: () => onSelect?.(el.id),
			onDblClick: () => (el.kind === "text" || el.kind === "shape") && onEdit?.(el.id),
			onDblTap: () => (el.kind === "text" || el.kind === "shape") && onEdit?.(el.id),
			onDragEnd: (e) => onMoved?.(el.id, Math.round(e.target.x()), Math.round(e.target.y())),
			onClick: () => onLinkClick?.(el),
			...clickable ? {
				onMouseEnter: (e) => setCursor(e, "pointer"),
				onMouseLeave: (e) => setCursor(e, "")
			} : {},
			children: [
				el.kind === "text" && /* @__PURE__ */ jsx(TextNode, {
					el,
					editor,
					editing: editingId === el.id
				}),
				el.kind === "shape" && /* @__PURE__ */ jsx(ShapeNode, {
					el,
					editing: editingId === el.id
				}),
				el.kind === "image" && /* @__PURE__ */ jsx(ImageNode, {
					el,
					resolve: resolveAsset
				})
			]
		}, el.id);
	})
] });
var setCursor = (e, cursor) => {
	const stage = e.target.getStage();
	if (stage) stage.container().style.cursor = cursor;
};
// src/ui/SlideCanvas.tsx
/** Whether typing changed a box: its text, its style or its runs. */
var changed = (el, f) => el.text !== f.text || JSON.stringify(el.style) !== JSON.stringify(f.style) || JSON.stringify(el.runs ?? null) !== JSON.stringify(f.runs ?? null);
/** Size of the slide on screen: as large as the workspace allows, 16:9. */
var useFit = (box) => {
	const [width, setWidth] = useState(640);
	useLayoutEffect(() => {
		const el = box.current;
		if (!el) return void 0;
		const measure = () => {
			const w = el.clientWidth - 24;
			const h = el.clientHeight - 24;
			setWidth(Math.max(240, Math.floor(Math.min(w, h > 120 ? h * 960 / 540 : w))));
		};
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(el);
		return () => ro.disconnect();
	}, [box]);
	return width;
};
/** The slide being edited: drag, resize and rotate objects, double-click to type. */
var SlideCanvas = ({ slide, selectedId, editingId, resolveAsset, onSelect, onEdit, onChange, onFormatted, editorRef, onFormatState, onDropFile, stageRef, transformerRef: transformer }) => {
	const box = useRef(null);
	const width = useFit(box);
	const scale = width / 960;
	const nodes = useRef(/* @__PURE__ */ new Map());
	const [dropping, setDropping] = useState(false);
	const selected = slide.elements.find((e) => e.id === selectedId);
	const editing = slide.elements.find((e) => e.id === editingId);
	const nodeRef = useCallback((id, node) => {
		if (node) nodes.current.set(id, node);
		else nodes.current.delete(id);
	}, []);
	useEffect(() => {
		const tr = transformer.current;
		if (!tr) return;
		const node = selectedId && !editingId ? nodes.current.get(selectedId) : void 0;
		tr.nodes(node ? [node] : []);
		tr.getLayer()?.batchDraw();
	}, [
		selectedId,
		editingId,
		slide
	]);
	const onTransformEnd = () => {
		const node = selectedId ? nodes.current.get(selectedId) : void 0;
		if (!node || !selected) return;
		const sx = node.scaleX();
		const sy = node.scaleY();
		node.scale({
			x: 1,
			y: 1
		});
		onChange(selected.id, {
			x: Math.round(node.x()),
			y: Math.round(node.y()),
			rotation: Math.round(node.rotation()),
			width: Math.max(10, Math.round(selected.width * sx)),
			height: Math.max(10, Math.round(selected.height * sy))
		});
	};
	return /* @__PURE__ */ jsx("div", {
		className: `esl-workspace ${dropping ? "is-dropping" : ""}`,
		ref: box,
		onDragOver: (e) => {
			if (!e.dataTransfer.types.includes("Files")) return;
			e.preventDefault();
			e.dataTransfer.dropEffect = "copy";
			setDropping(true);
		},
		onDragLeave: (e) => {
			if (!(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget))) setDropping(false);
		},
		onDrop: (e) => {
			const file = e.dataTransfer.files[0];
			setDropping(false);
			if (!file) return;
			e.preventDefault();
			onDropFile(file);
		},
		children: /* @__PURE__ */ jsxs("div", {
			className: "esl-stage",
			style: {
				width,
				height: width * (540 / 960)
			},
			"data-target": "slide",
			children: [/* @__PURE__ */ jsx(Stage, {
				ref: stageRef,
				width,
				height: width * (540 / 960),
				scaleX: scale,
				scaleY: scale,
				children: /* @__PURE__ */ jsxs(Layer, { children: [/* @__PURE__ */ jsx(SlideElements, {
					slide,
					editor: true,
					editingId,
					resolveAsset,
					nodeRef,
					onSelect: (id) => {
						if (editingId && id !== editingId) onEdit(null);
						onSelect(id === "" ? null : id);
					},
					onEdit: (id) => {
						onSelect(id);
						onEdit(id);
					},
					onMoved: (id, x, y) => onChange(id, {
						x,
						y
					})
				}), /* @__PURE__ */ jsx(Transformer, {
					ref: transformer,
					rotateEnabled: true,
					keepRatio: selected?.kind === "image",
					rotationSnaps: [
						0,
						90,
						180,
						270
					],
					anchorSize: 12,
					anchorCornerRadius: 6,
					borderStroke: "#2563eb",
					anchorStroke: "#2563eb",
					boundBoxFunc: (oldBox, newBox) => newBox.width < 10 || newBox.height < 10 ? oldBox : newBox,
					onTransformEnd
				})] })
			}), editing && (editing.kind === "text" || editing.kind === "shape") && /* @__PURE__ */ jsx(RichTextEditor, {
				ref: editorRef,
				el: editing,
				scale,
				onCommit: (f) => changed(editing, f) && onFormatted(editing.id, f),
				onClose: () => onEdit(null),
				onFormatState,
				middle: editing.kind === "shape" || editing.role === "title"
			}, editing.id)]
		})
	});
};
// src/ui/SlideShow.tsx
var useWindowFit = () => {
	const fit = () => Math.min(window.innerWidth, window.innerHeight * 960 / 540);
	const [width, setWidth] = useState(fit);
	useEffect(() => {
		const on = () => setWidth(fit());
		window.addEventListener("resize", on);
		return () => window.removeEventListener("resize", on);
	}, []);
	return width;
};
/** Puts a node in the state before its effect: entrance objects wait unseen. */
var prepare = (node, el) => {
	node.opacity(el.animation?.group === "entrance" ? 0 : 1);
	node.position({
		x: el.x,
		y: el.y
	});
	node.scale({
		x: 1,
		y: 1
	});
	node.rotation(el.rotation);
};
/** Puts a node in the state after its effect, for a slide the show comes back to. Trigger effects wait again. */
var finish = (node, el) => {
	prepare(node, el);
	if (el.animation?.trigger === void 0) node.opacity(el.animation?.group === "exit" ? 0 : 1);
};
var play = (node, el, delay) => {
	const a = el.animation;
	if (!a) return;
	const d = a.duration;
	const run = () => {
		switch (a.effect) {
			case "appear":
				node.opacity(1);
				break;
			case "fade":
				node.to({
					opacity: 1,
					duration: d
				});
				break;
			case "flyIn":
				node.y(560);
				node.opacity(1);
				node.to({
					y: el.y,
					duration: d
				});
				break;
			case "zoomIn":
				node.scale({
					x: .2,
					y: .2
				});
				node.position({
					x: el.x + el.width * .4,
					y: el.y + el.height * .4
				});
				node.opacity(1);
				node.to({
					scaleX: 1,
					scaleY: 1,
					x: el.x,
					y: el.y,
					duration: d
				});
				break;
			case "pulse":
				node.to({
					scaleX: 1.12,
					scaleY: 1.12,
					x: el.x - el.width * .06,
					y: el.y - el.height * .06,
					duration: d / 2,
					onFinish: () => node.to({
						scaleX: 1,
						scaleY: 1,
						x: el.x,
						y: el.y,
						duration: d / 2
					})
				});
				break;
			case "spin":
				node.to({
					rotation: el.rotation + 360,
					duration: d,
					onFinish: () => node.rotation(el.rotation)
				});
				break;
			case "disappear":
				node.opacity(0);
				break;
			case "fadeOut":
				node.to({
					opacity: 0,
					duration: d
				});
				break;
			case "flyOut": node.to({
				y: 560,
				duration: d,
				onFinish: () => node.opacity(0)
			});
		}
	};
	if (delay > 0) window.setTimeout(run, delay * 1e3);
	else run();
};
/** The slide show over the whole screen: clicks, arrows, space and Enter go on, Esc ends it. */
var SlideShow = ({ deck, startAt, resolveAsset, onClose }) => {
	const shown = deck.slides.filter((s) => !s.hidden);
	const first = Math.max(0, shown.findIndex((s) => s.id === deck.slides[startAt]?.id));
	const [pos, setPos] = useState({
		index: first,
		step: 0,
		built: false
	});
	const [leaving, setLeaving] = useState(null);
	const width = useWindowFit();
	const scale = width / 960;
	const nodes = useRef(/* @__PURE__ */ new Map());
	const box = useRef(null);
	const linkClicked = useRef(false);
	const slide = shown[pos.index];
	const steps = slide ? animationSteps(slide) : [];
	const triggers = new Set(slide ? triggerIds(slide) : []);
	/** How many clicks each trigger object of the slide has had. */
	const triggerClicks = useRef(/* @__PURE__ */ new Map());
	const nodeRef = useCallback((id, node) => {
		if (node) nodes.current.set(id, node);
		else nodes.current.delete(id);
	}, []);
	useLayoutEffect(() => {
		if (!slide) return;
		triggerClicks.current = /* @__PURE__ */ new Map();
		for (const el of slide.elements) {
			const node = nodes.current.get(el.id);
			if (node) (pos.built ? finish : prepare)(node, el);
		}
		nodes.current.forEach((n) => n.getLayer()?.batchDraw());
	}, [slide?.id, pos.built]);
	const next = useCallback(() => {
		if (!slide) return onClose();
		if (!pos.built && pos.step < steps.length) {
			for (const item of steps[pos.step] ?? []) {
				const node = nodes.current.get(item.el.id);
				if (node) play(node, item.el, item.delay);
			}
			setPos({
				...pos,
				step: pos.step + 1
			});
			return;
		}
		setPos({
			index: pos.index + 1,
			step: 0,
			built: false
		});
	}, [
		slide,
		pos,
		steps,
		onClose
	]);
	const prev = useCallback(() => {
		if (pos.index > 0) setPos({
			index: Math.min(pos.index, shown.length) - 1,
			step: 0,
			built: true
		});
	}, [pos.index, shown.length]);
	useEffect(() => {
		const onKey = (e) => {
			if (leaving !== null) return;
			if ([
				"ArrowRight",
				"ArrowDown",
				"PageDown",
				" ",
				"Enter",
				"n"
			].includes(e.key)) {
				e.preventDefault();
				next();
			} else if ([
				"ArrowLeft",
				"ArrowUp",
				"PageUp",
				"Backspace",
				"p"
			].includes(e.key)) {
				e.preventDefault();
				prev();
			} else if (e.key === "Escape") {
				e.preventDefault();
				onClose();
			} else if (e.key === "Home") setPos({
				index: 0,
				step: 0,
				built: false
			});
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [
		next,
		prev,
		onClose,
		leaving
	]);
	useEffect(() => {
		const el = box.current;
		if (el && typeof el.requestFullscreen === "function" && document.fullscreenEnabled) el.requestFullscreen().catch(() => void 0);
		const onChange = () => {
			if (!document.fullscreenElement) onClose();
		};
		document.addEventListener("fullscreenchange", onChange);
		return () => {
			document.removeEventListener("fullscreenchange", onChange);
			if (document.fullscreenElement) document.exitFullscreen().catch(() => void 0);
		};
	}, [onClose]);
	/** A click on a trigger plays its next group of effects; after the last group the click does nothing. */
	const onTrigger = (el) => {
		if (!slide) return;
		const done = triggerClicks.current.get(el.id) ?? 0;
		const step = triggerSteps(slide, el.id)[done];
		if (!step) return;
		for (const item of step) {
			const node = nodes.current.get(item.el.id);
			if (node) play(node, item.el, item.delay);
		}
		triggerClicks.current.set(el.id, done + 1);
	};
	const onLink = (el) => {
		if (triggers.has(el.id)) {
			linkClicked.current = true;
			onTrigger(el);
			if (!el.link) return;
		}
		if (!el.link) return;
		linkClicked.current = true;
		if ("slide" in el.link) {
			const target = shown.findIndex((s) => "slide" in el.link && s.id === el.link.slide);
			if (target >= 0) setPos({
				index: target,
				step: 0,
				built: false
			});
		} else setLeaving(el.link.url);
	};
	const transition = slide?.transition ?? {
		effect: "none",
		duration: 1
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "esl-show",
		ref: box,
		role: "dialog",
		"aria-label": "Показ слайдів",
		onClick: () => {
			if (linkClicked.current) {
				linkClicked.current = false;
				return;
			}
			if (leaving === null) next();
		},
		onContextMenu: (e) => {
			e.preventDefault();
			prev();
		},
		children: [
			slide ? /* @__PURE__ */ jsx("div", {
				className: `esl-show-slide esl-tr-${transition.effect}`,
				style: {
					width,
					height: width * (540 / 960),
					animationDuration: `${transition.duration}s`
				},
				children: /* @__PURE__ */ jsx(Stage, {
					width,
					height: width * (540 / 960),
					scaleX: scale,
					scaleY: scale,
					children: /* @__PURE__ */ jsx(Layer, { children: /* @__PURE__ */ jsx(SlideElements, {
						slide,
						resolveAsset,
						nodeRef,
						onLinkClick: onLink,
						triggers
					}) })
				})
			}, slide.id) : /* @__PURE__ */ jsx("p", {
				className: "esl-show-end",
				children: "Кінець показу слайдів. Клацніть, щоб вийти."
			}),
			/* @__PURE__ */ jsx("button", {
				type: "button",
				className: "esl-show-close",
				"aria-label": "Завершити показ (Esc)",
				title: "Завершити показ (Esc)",
				onClick: (e) => {
					e.stopPropagation();
					onClose();
				},
				children: "✕"
			}),
			leaving !== null && /* @__PURE__ */ jsxs("div", {
				className: "esl-leave",
				role: "alertdialog",
				"aria-label": "Перехід на інший сайт",
				onClick: (e) => e.stopPropagation(),
				children: [
					/* @__PURE__ */ jsx("p", { children: "Посилання веде на інший сайт:" }),
					/* @__PURE__ */ jsx("p", {
						className: "esl-leave-url",
						children: leaving
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "esl-leave-actions",
						children: [/* @__PURE__ */ jsx("a", {
							href: leaving,
							target: "_blank",
							rel: "noopener noreferrer nofollow",
							referrerPolicy: "no-referrer",
							onClick: () => setLeaving(null),
							children: "Відкрити"
						}), /* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: () => setLeaving(null),
							children: "Залишитися"
						})]
					})
				]
			})
		]
	});
};
// src/ui/TaskPanel.tsx
/** The task card: what to do, «Перевірити» and the result of each condition. Same layout as in edu-sheets. */
var TaskPanel = ({ scenario, results, open, selfCheck, onNext, onToggle, onCheck, onReset }) => {
	const solved = results !== null && results.length > 0 && results.every((r) => r.ok);
	return /* @__PURE__ */ jsxs("div", {
		className: `esl-task ${open ? "is-open" : ""}`,
		children: [/* @__PURE__ */ jsxs("div", {
			className: "esl-task-head",
			children: [
				scenario.grade > 0 && /* @__PURE__ */ jsxs("span", {
					className: "esl-grade",
					children: [scenario.grade, " клас"]
				}),
				/* @__PURE__ */ jsx("h2", { children: scenario.title }),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "esl-icon-btn",
					"aria-expanded": open,
					"aria-label": open ? "Сховати завдання" : "Показати завдання",
					onClick: onToggle,
					children: open ? "▴" : "▾"
				})
			]
		}), open && /* @__PURE__ */ jsxs(Fragment, { children: [
			/* @__PURE__ */ jsx("ol", {
				className: "esl-task-steps",
				children: scenario.task.map((step) => /* @__PURE__ */ jsx("li", { children: step }, step))
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "esl-task-actions",
				children: [selfCheck && /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "esl-check",
					"data-command": "task.check",
					onClick: onCheck,
					children: "Перевірити"
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "esl-reset",
					onClick: onReset,
					children: "Почати спочатку"
				})]
			}),
			results !== null && /* @__PURE__ */ jsxs("div", {
				className: `esl-results ${solved ? "is-solved" : ""}`,
				role: "status",
				children: [
					/* @__PURE__ */ jsx("p", {
						className: "esl-results-head",
						children: solved ? "🎉 Молодець! Усе виконано." : `Виконано ${results.filter((r) => r.ok).length} з ${results.length}`
					}),
					/* @__PURE__ */ jsx("ul", { children: results.map((r) => /* @__PURE__ */ jsxs("li", {
						className: r.ok ? "is-ok" : "is-bad",
						children: [
							/* @__PURE__ */ jsx("span", {
								"aria-hidden": "true",
								children: r.ok ? "✅" : "❌"
							}),
							" ",
							r.text,
							!r.ok && r.hint !== "" && /* @__PURE__ */ jsx("small", { children: r.hint })
						]
					}, r.text)) }),
					solved && onNext !== void 0 && /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "esl-next",
						onClick: onNext,
						children: "Наступна вправа →"
					})
				]
			})
		] })]
	});
};
// src/ui/Thumbs.tsx
var THUMB_WIDTH = 150;
var Thumb = memo(({ slide, resolveAsset }) => /* @__PURE__ */ jsx(Stage, {
	width: THUMB_WIDTH,
	height: 1350 / 16,
	scaleX: THUMB_WIDTH / 960,
	scaleY: THUMB_WIDTH / 960,
	listening: false,
	children: /* @__PURE__ */ jsx(Layer, {
		listening: false,
		children: /* @__PURE__ */ jsx(SlideElements, {
			slide,
			resolveAsset
		})
	})
}));
/** The slide list: click to open a slide, drag a thumbnail (or use the arrows) to change the order. */
var Thumbs = ({ slides, current, resolveAsset, onPick, onMove }) => {
	const [dragging, setDragging] = useState(null);
	const [over, setOver] = useState(null);
	const currentIndex = slides.findIndex((s) => s.id === current);
	return /* @__PURE__ */ jsxs("div", {
		className: "esl-thumbs",
		role: "listbox",
		"aria-label": "Слайди",
		"data-target": "thumbs",
		children: [slides.map((slide, i) => /* @__PURE__ */ jsxs("div", {
			role: "option",
			"aria-selected": slide.id === current,
			tabIndex: slide.id === current ? 0 : -1,
			className: `esl-thumb ${slide.id === current ? "is-current" : ""} ${over === i && dragging !== null && dragging !== i ? "is-over" : ""}`,
			draggable: true,
			onDragStart: (e) => {
				setDragging(i);
				e.dataTransfer.effectAllowed = "move";
				e.dataTransfer.setData("text/plain", String(i));
			},
			onDragOver: (e) => {
				e.preventDefault();
				setOver(i);
			},
			onDragLeave: () => setOver((o) => o === i ? null : o),
			onDrop: (e) => {
				e.preventDefault();
				if (dragging !== null && dragging !== i) onMove(dragging, i);
				setDragging(null);
				setOver(null);
			},
			onDragEnd: () => {
				setDragging(null);
				setOver(null);
			},
			onClick: () => onPick(slide.id),
			onKeyDown: (e) => {
				if (e.key === "ArrowDown" || e.key === "ArrowRight") {
					e.preventDefault();
					const next = slides[i + 1];
					if (e.ctrlKey && next) onMove(i, i + 1);
					else if (next) onPick(next.id);
				}
				if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
					e.preventDefault();
					const prev = slides[i - 1];
					if (e.ctrlKey && prev) onMove(i, i - 1);
					else if (prev) onPick(prev.id);
				}
			},
			children: [/* @__PURE__ */ jsx("span", {
				className: "esl-thumb-no",
				children: i + 1
			}), /* @__PURE__ */ jsx("div", {
				className: `esl-thumb-img ${slide.hidden ? "is-hidden" : ""}`,
				children: /* @__PURE__ */ jsx(Thumb, {
					slide,
					resolveAsset
				})
			})]
		}, slide.id)), currentIndex >= 0 && slides.length > 1 && /* @__PURE__ */ jsxs("div", {
			className: "esl-thumb-move",
			"aria-label": "Перемістити поточний слайд",
			children: [/* @__PURE__ */ jsx("button", {
				type: "button",
				"data-command": "slide.moveUp",
				disabled: currentIndex === 0,
				onClick: () => onMove(currentIndex, currentIndex - 1),
				title: "Перемістити слайд вище",
				"aria-label": "Перемістити слайд вище",
				children: /* @__PURE__ */ jsx(ChevronUp, { "aria-hidden": "true" })
			}), /* @__PURE__ */ jsx("button", {
				type: "button",
				"data-command": "slide.moveDown",
				disabled: currentIndex === slides.length - 1,
				onClick: () => onMove(currentIndex, currentIndex + 1),
				title: "Перемістити слайд нижче",
				"aria-label": "Перемістити слайд нижче",
				children: /* @__PURE__ */ jsx(ChevronDown, { "aria-hidden": "true" })
			})]
		})]
	});
};
// src/ui/EduSlides.tsx
/** How far a pasted copy moves from the original, and how far an arrow key moves an object (Shift: 1). */
var PASTE_OFFSET = 20;
var NUDGE = 10;
var FONT_SIZES = [
	8,
	10,
	12,
	14,
	16,
	18,
	20,
	24,
	28,
	32,
	36,
	40,
	44,
	48,
	54,
	60,
	66,
	72,
	80,
	88,
	96
];
/** Pixels of the saved picture of a slide: Full HD. */
var PNG_WIDTH = 1920;
var NOTICE_MS = 5e3;
/** «Очистити форматування»: the letters take the box style again. */
var CLEAR_FORMAT = {
	font: null,
	size: null,
	color: null,
	bold: null,
	italic: null,
	underline: null,
	strike: null,
	script: null
};
var isTyping = (t) => t instanceof HTMLElement && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
var nextSize = (size, step) => step > 0 ? FONT_SIZES.find((s) => s > size) ?? 96 : [...FONT_SIZES].reverse().find((s) => s < size) ?? 8;
/** The presentation trainer: ribbon, slide list, the slide, the task card and the show. */
var EduSlides = ({ scenario, initialDeck, onChange, onCheck, selfCheck = true, onNext, resolveAsset, free = false }) => {
	const start = useMemo(() => initialDeck ?? buildDeck(scenario.start), [scenario, initialDeck]);
	const [history, setHistory] = useState({
		past: [],
		present: start,
		future: []
	});
	const deck = history.present;
	const [currentId, setCurrentId] = useState(start.slides[0]?.id ?? "");
	const [selectedId, setSelectedId] = useState(null);
	const [editingId, setEditingId] = useState(null);
	const [tab, setTab] = useState("home");
	const [showAt, setShowAt] = useState(null);
	const [results, setResults] = useState(null);
	const [taskOpen, setTaskOpen] = useState(true);
	const [notesOpen, setNotesOpen] = useState(false);
	const [notice, setNotice] = useState("");
	const [clipboard, setClipboard] = useState(null);
	const editorRef = useRef(null);
	const [editFormat, setEditFormat] = useState(null);
	const { full, toggle: toggleFull } = useFullScreen();
	const root = useRef(null);
	const pictureInput = useRef(null);
	const deckInput = useRef(null);
	const uploadTarget = useRef("element");
	const stage = useRef(null);
	const transformer = useRef(null);
	const slide = deck.slides.find((s) => s.id === currentId) ?? deck.slides[0];
	const slideIndex = slide ? deck.slides.indexOf(slide) : 0;
	const selected = slide?.elements.find((e) => e.id === selectedId);
	const onChangeRef = useRef(onChange);
	onChangeRef.current = onChange;
	useEffect(() => {
		if (notice === "") return void 0;
		const t = window.setTimeout(() => setNotice(""), NOTICE_MS);
		return () => window.clearTimeout(t);
	}, [notice]);
	const commit = useCallback((f) => {
		setHistory((h) => {
			const next = f(h.present);
			if (next === h.present) return h;
			onChangeRef.current?.(next);
			return {
				past: [...h.past, h.present].slice(-100),
				present: next,
				future: []
			};
		});
		setResults(null);
	}, []);
	const undo = useCallback(() => {
		setHistory((h) => {
			const prev = h.past[h.past.length - 1];
			if (!prev) return h;
			onChangeRef.current?.(prev);
			return {
				past: h.past.slice(0, -1),
				present: prev,
				future: [h.present, ...h.future]
			};
		});
		setEditingId(null);
	}, []);
	const redo = useCallback(() => {
		setHistory((h) => {
			const next = h.future[0];
			if (!next) return h;
			onChangeRef.current?.(next);
			return {
				past: [...h.past, h.present],
				present: next,
				future: h.future.slice(1)
			};
		});
		setEditingId(null);
	}, []);
	const sid = slide?.id ?? "";
	/** Character formatting: the selected letters while typing, the whole text of a selected box otherwise. */
	const formatText = (f) => {
		if (editingId && editorRef.current) editorRef.current.format(f);
		else if (selected && (selected.kind === "text" || selected.kind === "shape")) commit((d) => setFormatted(d, sid, selected.id, formatAll(selected, f)));
	};
	const patchSelected = useCallback((patch) => {
		if (selectedId) commit((d) => updateElement(d, sid, selectedId, patch));
	}, [
		commit,
		selectedId,
		sid
	]);
	const select = (id) => {
		setSelectedId(id);
		if (id === null) setEditingId(null);
	};
	const pickSlide = (id) => {
		setCurrentId(id);
		setSelectedId(null);
		setEditingId(null);
	};
	/** Puts an object on a slide and selects it; a full slide says so instead. */
	const insertOn = (slideId, el) => {
		const target = deck.slides.find((s) => s.id === slideId);
		if (target && target.elements.length >= LIMITS.elementsPerSlide) {
			setNotice(`На слайді вже ${LIMITS.elementsPerSlide} об'єктів: більше не можна.`);
			return;
		}
		commit((d) => addElement$1(d, slideId, el));
		if (slideId === sid) setSelectedId(el.id);
	};
	const insert = (el) => insertOn(sid, el);
	/** Adds a picture file of the student: as an object or as the background of the slide it was added to. */
	const addPictureFile = async (file, target) => {
		const slideId = sid;
		setNotice("Додаю фото…");
		const r = await storePicture(file);
		if (!r.ok) {
			setNotice(r.message);
			return;
		}
		setNotice("");
		if (target === "background") commit((d) => setBackgroundImage(d, slideId, r.picture.asset));
		else insertOn(slideId, newPicture(r.picture.asset, r.picture.ratio));
	};
	const copy = () => {
		if (selected) setClipboard(selected);
	};
	const paste = () => {
		if (clipboard) insert(cloneElement(clipboard, clipboard.id === selectedId || slide?.elements.some((e) => e.id === clipboard.id) ? PASTE_OFFSET : 0));
	};
	const savePicture = () => {
		const s = stage.current;
		if (!s || !slide) return;
		const tr = transformer.current;
		const nodes = tr?.nodes() ?? [];
		tr?.nodes([]);
		const url = s.toDataURL({
			pixelRatio: PNG_WIDTH / s.width(),
			mimeType: "image/png"
		});
		tr?.nodes(nodes);
		download(url, deckFileName({ slides: [slide] }, `-${slideIndex + 1}.png`));
	};
	const actions = {
		undo,
		redo,
		canUndo: history.past.length > 0,
		canRedo: history.future.length > 0,
		newSlide: (layout) => {
			if (deck.slides.length >= LIMITS.slides) {
				setNotice(`У презентації вже ${LIMITS.slides} слайдів: більше не можна.`);
				return;
			}
			let created = "";
			commit((d) => {
				const r = addSlide$1(d, slideIndex, layout);
				created = r.slideId;
				return r.deck;
			});
			if (created) pickSlide(created);
		},
		duplicateSlide: () => {
			let created = "";
			commit((d) => {
				const r = duplicateSlide(d, sid);
				created = r.slideId;
				return r.deck;
			});
			if (created) pickSlide(created);
		},
		deleteSlide: () => {
			const neighbour = deck.slides[slideIndex + 1] ?? deck.slides[slideIndex - 1];
			commit((d) => deleteSlide(d, sid));
			if (neighbour) pickSlide(neighbour.id);
		},
		setLayout: (layout) => commit((d) => changeLayout(d, sid, layout)),
		setStyle: (patch) => {
			if (editingId && editorRef.current) editorRef.current.paragraph(patch);
			else if (selected && (selected.kind === "text" || selected.kind === "shape")) patchSelected({ style: {
				...selected.style,
				...patch
			} });
		},
		format: formatText,
		clearFormat: () => formatText(CLEAR_FORMAT),
		growFont: (step) => formatText((s) => ({ size: nextSize(s.size, step) })),
		setFill: (fill) => {
			if (!selectedId || !selected) return;
			if (fill === null) commit((d) => clearElementField(d, sid, selectedId, "fill"));
			else if (selected.kind === "shape" || selected.kind === "text") patchSelected({ fill });
		},
		setStroke: (stroke) => selected?.kind === "shape" && patchSelected({ stroke }),
		arrange: (where) => selectedId && commit((d) => reorderElement(d, sid, selectedId, where)),
		alignToSlide: (where) => selectedId && commit((d) => alignToSlide(d, sid, selectedId, where)),
		copy,
		cut: () => {
			if (!selected) return;
			setClipboard(selected);
			commit((d) => deleteElement(d, sid, selected.id));
			select(null);
		},
		paste,
		canPaste: clipboard !== null,
		duplicateElement: () => selected && insert(cloneElement(selected, PASTE_OFFSET)),
		deleteElement: () => {
			if (!selectedId) return;
			commit((d) => deleteElement(d, sid, selectedId));
			select(null);
		},
		insertText: () => {
			const box = newTextBox();
			insert(box);
			setEditingId(box.id);
		},
		insertShape: (shape) => insert(newShape(shape)),
		insertPicture: (asset) => insert(newPicture(asset)),
		uploadPicture: (target) => {
			uploadTarget.current = target;
			pictureInput.current?.click();
		},
		setLink: (link) => {
			if (!selectedId) return;
			if (link === null) commit((d) => clearElementField(d, sid, selectedId, "link"));
			else patchSelected({ link });
		},
		setBackground: (color) => commit((d) => updateSlide(d, sid, { background: color })),
		setBackgroundImage: (asset) => commit((d) => setBackgroundImage(d, sid, asset)),
		backgroundToAll: () => slide && commit((d) => backgroundToAll(d, slide)),
		applyTheme: (theme) => commit((d) => applyTheme(d, theme)),
		setTransition: (effect) => commit((d) => updateSlide(d, sid, { transition: {
			effect,
			duration: slide?.transition.duration ?? 1
		} })),
		transitionToAll: () => slide && commit((d) => setTransitionAll(d, slide.transition)),
		setAnimation: (group, effect) => selected && patchSelected({ animation: {
			group,
			effect,
			start: selected.animation?.start ?? "click",
			duration: selected.animation?.duration ?? (effect === "appear" || effect === "disappear" ? .25 : 1)
		} }),
		setAnimationStart: (s) => selected?.animation && patchSelected({ animation: {
			...selected.animation,
			start: s
		} }),
		removeAnimation: () => selectedId && commit((d) => clearElementField(d, sid, selectedId, "animation")),
		setTrigger: (trigger) => selectedId && commit((d) => setTrigger(d, sid, selectedId, trigger)),
		selectElement: (id) => select(id),
		renameElement: (id, name) => commit((d) => renameElement(d, sid, id, name)),
		toggleHidden: () => slide && commit((d) => updateSlide(d, sid, { hidden: !slide.hidden })),
		showFromStart: () => setShowAt(0),
		showFromCurrent: () => setShowAt(slideIndex),
		newDeck: () => {
			const fresh = newDeck("title");
			commit(() => fresh);
			pickSlide(fresh.slides[0]?.id ?? "");
			setNotice("Нова презентація. Попередню поверне «Скасувати» (Ctrl+Z).");
		},
		openFile: () => deckInput.current?.click(),
		saveFile: () => {
			saveDeckFile(deck).catch(() => setNotice("Не вдалося зберегти файл."));
		},
		savePicture,
		savePptx: () => {
			setNotice("Готую файл PowerPoint…");
			buildPptx(deck, resolveAsset).then(({ file, missing }) => {
				const url = URL.createObjectURL(file);
				download(url, deckFileName(deck, ".pptx"));
				window.setTimeout(() => URL.revokeObjectURL(url), 6e4);
				setNotice(missing > 0 ? `Файл готовий, але ${missing} фото не вдалося додати.` : "Файл PowerPoint готовий.");
			}).catch(() => setNotice("Не вдалося створити файл PowerPoint."));
		}
	};
	const actionsRef = useRef(actions);
	actionsRef.current = actions;
	const selectedRef = useRef(selected);
	selectedRef.current = selected;
	const inside = () => root.current?.contains(document.activeElement) || document.activeElement === document.body;
	useEffect(() => {
		const onKey = (e) => {
			if (showAt !== null || isTyping(e.target) || !inside()) return;
			const a = actionsRef.current;
			const el = selectedRef.current;
			const ctrl = e.ctrlKey || e.metaKey;
			const key = e.key.toLowerCase();
			const run = (f) => {
				e.preventDefault();
				f();
			};
			const style = (f) => () => {
				if (el && el.kind !== "image") a.format(f(rangeStyle(el, 0, el.text.length)));
			};
			if (e.key === "F5") run(e.shiftKey ? a.showFromCurrent : a.showFromStart);
			else if (ctrl && (key === "z" || key === "я")) run(e.shiftKey ? a.redo : a.undo);
			else if (ctrl && (key === "y" || key === "н")) run(a.redo);
			else if (ctrl && (key === "m" || key === "ь")) run(() => a.newSlide("titleContent"));
			else if (ctrl && (key === "b" || key === "и")) run(style((s) => ({ bold: !s.bold })));
			else if (ctrl && (key === "i" || key === "ш")) run(style((s) => ({ italic: !s.italic })));
			else if (ctrl && (key === "u" || key === "г")) run(style((s) => ({ underline: !s.underline })));
			else if (ctrl && (e.key === "]" || e.key === "ї")) run(() => a.growFont(1));
			else if (ctrl && (e.key === "[" || e.key === "х")) run(() => a.growFont(-1));
			else if (ctrl && (key === "c" || key === "с") && el) run(a.copy);
			else if (ctrl && (key === "x" || key === "ч") && el) run(a.cut);
			else if (ctrl && (key === "d" || key === "в") && el) run(a.duplicateElement);
			else if (ctrl && (key === "s" || key === "і") && free) run(a.saveFile);
			else if ((e.key === "Delete" || e.key === "Backspace") && el) run(a.deleteElement);
			else if (e.key === "Escape" && el) run(() => select(null));
			else if (e.key.startsWith("Arrow") && el && !ctrl) {
				const d = e.shiftKey ? 1 : NUDGE;
				const dx = e.key === "ArrowLeft" ? -d : e.key === "ArrowRight" ? d : 0;
				const dy = e.key === "ArrowUp" ? -d : e.key === "ArrowDown" ? d : 0;
				run(() => commit((deck) => updateElement(deck, sidRef.current, el.id, {
					x: el.x + dx,
					y: el.y + dy
				})));
			}
		};
		const onPaste = (e) => {
			if (showAt !== null || isTyping(e.target) || !inside()) return;
			const file = [...e.clipboardData?.files ?? []].find((f) => PICTURE_TYPES.some((t) => t === f.type));
			if (file) {
				e.preventDefault();
				addPictureRef.current(file, "element");
			} else if (actionsRef.current.canPaste) {
				e.preventDefault();
				actionsRef.current.paste();
			}
		};
		window.addEventListener("keydown", onKey);
		window.addEventListener("paste", onPaste);
		return () => {
			window.removeEventListener("keydown", onKey);
			window.removeEventListener("paste", onPaste);
		};
	}, [
		showAt,
		free,
		commit
	]);
	const sidRef = useRef(sid);
	sidRef.current = sid;
	const addPictureRef = useRef(addPictureFile);
	addPictureRef.current = addPictureFile;
	const check = () => {
		const r = checkGoals(deck, scenario.goals);
		setResults(r);
		onCheck?.(allMet(r));
	};
	const reset = () => {
		const fresh = buildDeck(scenario.start);
		setHistory({
			past: [...history.past, deck].slice(-100),
			present: fresh,
			future: []
		});
		onChange?.(fresh);
		pickSlide(fresh.slides[0]?.id ?? "");
		setResults(null);
	};
	const openFile = async (file) => {
		const r = await openDeckFile(file);
		if (!r.ok) {
			setNotice(r.message);
			return;
		}
		commit(() => r.deck);
		pickSlide(r.deck.slides[0]?.id ?? "");
		setNotice(r.missing > 0 ? `Презентацію відкрито, але ${r.missing} фото не вдалося прочитати.` : "Презентацію відкрито.");
	};
	if (!slide) return null;
	const textual = selected && (selected.kind === "text" || selected.kind === "shape") ? selected : void 0;
	const shownFormat = editingId && editFormat ? editFormat : textual ? rangeStyle(textual, 0, textual.text.length) : void 0;
	return /* @__PURE__ */ jsxs("div", {
		className: `esl-root ${full ? "is-full" : ""} ${free ? "is-free" : ""}`,
		ref: root,
		lang: "uk",
		children: [
			!free && /* @__PURE__ */ jsx(TaskPanel, {
				scenario,
				results,
				open: taskOpen,
				selfCheck,
				onNext,
				onToggle: () => setTaskOpen((o) => !o),
				onCheck: check,
				onReset: reset
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "esl-app",
				children: [
					/* @__PURE__ */ jsx(Ribbon, {
						tab,
						onTab: setTab,
						deck,
						slide,
						selected,
						format: shownFormat,
						actions,
						files: free,
						full,
						onToggleFull: toggleFull
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "esl-main",
						children: [/* @__PURE__ */ jsx(Thumbs, {
							slides: deck.slides,
							current: slide.id,
							resolveAsset,
							onPick: pickSlide,
							onMove: (from, to) => commit((d) => moveSlide(d, from, to))
						}), /* @__PURE__ */ jsxs("div", {
							className: "esl-center",
							children: [/* @__PURE__ */ jsx(SlideCanvas, {
								slide,
								selectedId,
								editingId,
								resolveAsset,
								onSelect: select,
								onEdit: setEditingId,
								onChange: (id, patch) => commit((d) => updateElement(d, sid, id, patch)),
								onFormatted: (id, f) => commit((d) => setFormatted(d, sid, id, f)),
								editorRef,
								onFormatState: setEditFormat,
								onDropFile: (file) => void addPictureFile(file, "element"),
								stageRef: stage,
								transformerRef: transformer
							}), notesOpen && /* @__PURE__ */ jsx(Notes, {
								notes: slide.notes,
								onCommit: (notes) => notes !== slide.notes && commit((d) => updateSlide(d, sid, { notes }))
							}, slide.id)]
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "esl-status",
						children: [
							/* @__PURE__ */ jsxs("span", {
								className: "esl-status-text",
								children: [
									"Слайд ",
									slideIndex + 1,
									" з ",
									deck.slides.length,
									slide.hidden && " · прихований",
									selected && /* @__PURE__ */ jsxs("span", { children: [
										" · ",
										selected.name,
										selected.animation ? ` · анімація «${EFFECT_NAMES[selected.animation.effect]}»${selected.animation.trigger !== void 0 ? " · тригер" : ""}` : "",
										selected.link ? " · посилання" : ""
									] })
								]
							}),
							/* @__PURE__ */ jsx("span", {
								className: "esl-notice",
								role: "status",
								children: notice
							}),
							/* @__PURE__ */ jsxs("button", {
								type: "button",
								className: "esl-status-btn",
								"aria-pressed": notesOpen,
								"data-command": "view.notes",
								onClick: () => setNotesOpen((o) => !o),
								children: [/* @__PURE__ */ jsx(NotebookPen, { "aria-hidden": "true" }), " Нотатки"]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ jsx("input", {
				ref: pictureInput,
				type: "file",
				accept: PICTURE_TYPES.join(","),
				hidden: true,
				"aria-hidden": "true",
				tabIndex: -1,
				onChange: (e) => {
					const file = e.target.files?.[0];
					e.target.value = "";
					if (file) addPictureFile(file, uploadTarget.current);
				}
			}),
			/* @__PURE__ */ jsx("input", {
				ref: deckInput,
				type: "file",
				accept: ".json,application/json",
				hidden: true,
				"aria-hidden": "true",
				tabIndex: -1,
				onChange: (e) => {
					const file = e.target.files?.[0];
					e.target.value = "";
					if (file) openFile(file);
				}
			}),
			showAt !== null && /* @__PURE__ */ jsx(SlideShow, {
				deck,
				startAt: showAt,
				resolveAsset,
				onClose: () => setShowAt(null)
			})
		]
	});
};
/** Speaker notes of a slide, under the slide as in PowerPoint. Saved when the field loses the focus. */
var Notes = ({ notes, onCommit }) => {
	const [value, setValue] = useState(notes);
	const latest = useRef(value);
	latest.current = value;
	useSaveOnLeave(() => onCommit(latest.current));
	return /* @__PURE__ */ jsx("textarea", {
		className: "esl-notes",
		"aria-label": "Нотатки до слайда",
		placeholder: "Нотатки до слайда: що розповісти під час показу",
		value,
		maxLength: LIMITS.notesLength,
		onChange: (e) => setValue(e.target.value),
		onBlur: () => onCommit(value)
	});
};
export { EduSlides, SlideShow, animationSteps, buildPptx, freeScenario, nextScenario, openDeckFile, pictureUrl, saveDeckFile, scenarioById, scenarios, uploadedAssets };
