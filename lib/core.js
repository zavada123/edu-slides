import { $ as SHAPES, A as placeholders, B as LIBRARY, C as moveSlide, D as newShape, E as newPicture, F as slideTitle, G as EFFECT_NAMES, H as libraryPicture, I as updateElement, J as LAYOUTS, K as FONTS, L as updateSlide, M as setBackgroundAll, N as setBackgroundImage, O as newSlide, P as setTransitionAll, Q as PALETTE, R as parseDeck, S as findSlide, T as newId, U as DEFAULT_TEXT_STYLE, V as isAssetId, W as EFFECTS, X as LIMITS, Y as LAYOUT_NAMES, Z as LISTS, _ as clearElementField, a as buildDeck, at as TRANSITION_NAMES, b as deleteSlide, c as checkGoals, d as addElement, et as SHAPE_NAMES, f as addSlide, g as changeLayout, h as backgroundToAll, i as scenarios, it as TRANSITIONS, j as reorderElement, k as newTextBox, l as describeGoal, m as applyTheme, n as nextScenario, nt as SLIDE_WIDTH, o as buildSlide, ot as isElementOf, p as alignToSlide, q as GROUP_NAMES, r as scenarioById, rt as THEMES, s as allMet, st as listText, t as freeScenario, tt as SLIDE_HEIGHT, u as nearColor, v as cloneElement, w as newDeck, x as duplicateSlide, y as deleteElement, z as safeUrl } from "./free-BnoGVpd2.js";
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
export { DEFAULT_TEXT_STYLE, EFFECTS, EFFECT_NAMES, FONTS, GROUP_NAMES, LAYOUTS, LAYOUT_NAMES, LIBRARY, LIMITS, LISTS, PALETTE, SHAPES, SHAPE_NAMES, SLIDE_HEIGHT, SLIDE_WIDTH, THEMES, TOPIC_NAMES, TRANSITIONS, TRANSITION_NAMES, addElement, addSlide, alignToSlide, allMet, applyTheme, backgroundToAll, buildDeck, buildSlide, changeLayout, checkGoals, clearElementField, cloneElement, deleteElement, deleteSlide, describeGoal, duplicateSlide, findSlide, freeScenario, grade, isAssetId, isElementOf, libraryPicture, listText, moveSlide, nearColor, newDeck, newId, newPicture, newShape, newSlide, newTextBox, nextScenario, parseDeck, placeholders, referenceDeck, reorderElement, safeUrl, scenarioById, scenarios, setBackgroundAll, setBackgroundImage, setTransitionAll, slideTitle, startDeck, updateElement, updateSlide };
