import { $ as LIBRARY, A as placeholders, B as safeUrl, C as moveSlide, Ct as listText, D as newShape, E as newPicture, F as setTransitionAll, I as slideTitle, L as updateElement, M as setBackgroundAll, N as setBackgroundImage, O as newSlide, P as setFormatted, R as updateSlide, S as findSlide, St as isElementOf, T as newId, _ as clearElementField, _t as SLIDE_HEIGHT, a as buildDeck, at as FONTS, b as deleteSlide, bt as TRANSITIONS, c as checkGoals, ct as LAYOUT_NAMES, d as addElement, dt as LISTS, et as isAssetId, f as addSlide, ft as PALETTE, g as changeLayout, gt as SHAPE_NAMES, h as backgroundToAll, ht as SHAPES, i as scenarios, it as EFFECT_NAMES, j as reorderElement, k as newTextBox, l as describeGoal, lt as LIMITS, m as applyTheme, mt as SCRIPTS, n as nextScenario, nt as DEFAULT_TEXT_STYLE, o as buildSlide, ot as GROUP_NAMES, p as alignToSlide, pt as RUN_KEYS, r as scenarioById, rt as EFFECTS, s as allMet, st as LAYOUTS, t as freeScenario, tt as libraryPicture, u as nearColor, ut as LINE_SPACINGS, v as cloneElement, vt as SLIDE_WIDTH, w as newDeck, x as duplicateSlide, xt as TRANSITION_NAMES, y as deleteElement, yt as THEMES, z as parseDeck } from "./free-TIZ5s4aO.js";
// src/core/grade.ts
/**
* Grades a handed-in deck on the server. The deck is parsed again from the raw JSON and every goal is checked here,
* so nothing the page claims is trusted.
*/
var grade = (scenario, answer) => {
	const deck = parseDeck(answer);
	if (deck === null) return { status: "invalid" };
	const results = checkGoals(deck, scenario.goals);
	return {
		status: "checked",
		solved: allMet(results),
		results
	};
};
// src/scenarios/types.ts
var TOPIC_NAMES = {
	slides: "Слайди",
	text: "Текст на слайдах",
	pictures: "Малюнки й фігури",
	design: "Оформлення",
	animation: "Анімація й показ"
};
// src/scenarios/solutions.ts
var titleOf = (deck, index) => {
	const t = deck.slides[index]?.elements.find((e) => e.kind === "text" && e.role === "title");
	if (!t) throw new Error(`slide ${index + 1} has no title`);
	return t;
};
var bodyOf = (deck, index) => {
	const t = deck.slides[index]?.elements.find((e) => e.kind === "text" && e.role === "body");
	if (!t) throw new Error(`slide ${index + 1} has no body`);
	return t;
};
var slideId = (deck, index) => deck.slides[index]?.id ?? "";
var solutions = {
	"g3-autumn-slide": (start) => {
		const { deck } = addSlide(start, 0, "titleContent");
		const s = slideId(deck, 1);
		const withTitle = updateElement(deck, s, titleOf(deck, 1).id, { text: "осінь " });
		return updateElement(withTitle, s, bodyOf(withTitle, 1).id, { text: "Падає листя." });
	},
	"g3-seasons-order": (start) => {
		const a = moveSlide(start, 2, 1);
		return moveSlide(a, 4, 2);
	},
	"g3-big-snowman": (start) => {
		const s = slideId(start, 0);
		const pic = start.slides[0]?.elements.find((e) => e.kind === "image");
		if (!pic) throw new Error("no snowman");
		return updateElement(start, s, pic.id, {
			x: 300,
			y: 120,
			width: pic.width * 3,
			height: pic.height * 3
		});
	},
	"g3-photo-album": (start) => {
		let deck = start;
		for (const [i, asset] of [
			"library:museum",
			"library:castle",
			"library:park"
		].entries()) {
			deck = addSlide(deck, i, "blank").deck;
			const s = slideId(deck, i + 1);
			deck = addElement(deck, s, {
				...newPicture(asset),
				y: 60
			});
			deck = addElement(deck, s, {
				...newTextBox("Ми тут були"),
				y: 420
			});
		}
		return deck;
	},
	"g4-sky-background": (start) => setBackgroundAll(start, "#a5dcf7"),
	"g4-fair-title": (start) => {
		const t = titleOf(start, 0);
		return updateElement(start, slideId(start, 0), t.id, { style: {
			...t.style,
			bold: true,
			color: "#dc2626",
			size: 60
		} });
	},
	"g4-fish-animation": (start) => {
		const fish = start.slides[1]?.elements.find((e) => e.kind === "image");
		if (!fish) throw new Error("no fish");
		const animated = updateElement(start, slideId(start, 1), fish.id, { animation: {
			group: "entrance",
			effect: "flyIn",
			start: "click",
			duration: 1
		} });
		return setTransitionAll(animated, {
			effect: "fade",
			duration: 1
		});
	}
};
// src/scenarios/reference.ts
/** The deck a scenario starts with. */
var startDeck = (scenario) => buildDeck(scenario.start);
/** A deck that solves the scenario: the reference answer a teacher sees. `undefined` when the scenario has no solution. */
var referenceDeck = (scenario) => solutions[scenario.id]?.(startDeck(scenario));
export { DEFAULT_TEXT_STYLE, EFFECTS, EFFECT_NAMES, FONTS, GROUP_NAMES, LAYOUTS, LAYOUT_NAMES, LIBRARY, LIMITS, LINE_SPACINGS, LISTS, PALETTE, RUN_KEYS, SCRIPTS, SHAPES, SHAPE_NAMES, SLIDE_HEIGHT, SLIDE_WIDTH, THEMES, TOPIC_NAMES, TRANSITIONS, TRANSITION_NAMES, addElement, addSlide, alignToSlide, allMet, applyTheme, backgroundToAll, buildDeck, buildSlide, changeLayout, checkGoals, clearElementField, cloneElement, deleteElement, deleteSlide, describeGoal, duplicateSlide, findSlide, freeScenario, grade, isAssetId, isElementOf, libraryPicture, listText, moveSlide, nearColor, newDeck, newId, newPicture, newShape, newSlide, newTextBox, nextScenario, parseDeck, placeholders, referenceDeck, reorderElement, safeUrl, scenarioById, scenarios, setBackgroundAll, setBackgroundImage, setFormatted, setTransitionAll, slideTitle, startDeck, updateElement, updateSlide };
