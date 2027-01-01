/**
 * Transitions and animations for the PowerPoint file. pptxgenjs writes neither, so the export adds two parts to the XML
 * of each slide: `<p:transition>` and `<p:timing>` (ECMA-376, part 1, §19.3 and §19.5). The effects use the preset
 * numbers of PowerPoint, so its «Анімація» pane shows them by name and the student can change them there.
 */
import type { Animation, Effect, Transition, TransitionEffect } from "./model.ts"

/** An animated object of a slide: its shape id in the slide XML and its place in the clicks of the show. */
export interface MotionItem {
  readonly spid: number
  readonly animation: Animation
  /** Seconds after the click. */
  readonly delay: number
  /** A text box or a shape (not a picture): PowerPoint lists it in the build list. */
  readonly hasText: boolean
}

const ms = (seconds: number): number => Math.max(1, Math.round(seconds * 1000))

/** The 2007 speed of a transition, for programs that do not read the exact duration. */
const speed = (seconds: number): "fast" | "med" | "slow" => (seconds <= 0.5 ? "fast" : seconds <= 0.75 ? "med" : "slow")

/** The direction of `push` and `wipe` is the way the new slide moves: as in the trainer, from the right and from the left. */
const TRANSITION_XML: Readonly<Record<Exclude<TransitionEffect, "none">, string>> = {
  fade: "<p:fade/>",
  push: '<p:push dir="l"/>',
  wipe: '<p:wipe dir="r"/>',
  zoom: '<p:zoom dir="in"/>'
}

/** `<p:transition>`, with the exact duration for PowerPoint 2010 and later; empty for a slide without a transition. */
export const transitionXml = (t: Transition): string => {
  if (t.effect === "none") return ""
  const effect = TRANSITION_XML[t.effect]
  const spd = speed(t.duration)
  return (
    '<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">' +
    `<mc:Choice xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" Requires="p14"><p:transition spd="${spd}" p14:dur="${ms(t.duration)}">${effect}</p:transition></mc:Choice>` +
    `<mc:Fallback><p:transition spd="${spd}">${effect}</p:transition></mc:Fallback>` +
    "</mc:AlternateContent>"
  )
}

type PresetClass = "entr" | "emph" | "exit"

/** Preset number, class and subtype of PowerPoint for each effect of the trainer. */
const PRESETS: Readonly<Record<Effect, { readonly id: number; readonly cls: PresetClass; readonly subtype: number }>> = {
  appear: { id: 1, cls: "entr", subtype: 0 },
  fade: { id: 10, cls: "entr", subtype: 0 },
  flyIn: { id: 2, cls: "entr", subtype: 4 },
  zoomIn: { id: 53, cls: "entr", subtype: 16 },
  pulse: { id: 6, cls: "emph", subtype: 0 },
  spin: { id: 8, cls: "emph", subtype: 0 },
  disappear: { id: 1, cls: "exit", subtype: 0 },
  fadeOut: { id: 10, cls: "exit", subtype: 0 },
  flyOut: { id: 2, cls: "exit", subtype: 4 }
}

/** Gives the time nodes of one slide their ids, from 2 (1 is the root). */
interface Ids {
  next: () => number
}

const newIds = (): Ids => {
  let n = 1
  return { next: () => ++n }
}

const target = (spid: number): string => `<p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl>`

const visibility = (ids: Ids, spid: number, value: "visible" | "hidden", delay: number): string =>
  `<p:set><p:cBhvr><p:cTn id="${ids.next()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="${delay}"/></p:stCondLst></p:cTn>${target(spid)}` +
  `<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="${value}"/></p:to></p:set>`

const fade = (ids: Ids, spid: number, dir: "in" | "out", dur: number): string =>
  `<p:animEffect transition="${dir}" filter="fade"><p:cBhvr><p:cTn id="${ids.next()}" dur="${dur}"/>${target(spid)}</p:cBhvr></p:animEffect>`

const anim = (ids: Ids, spid: number, attr: string, from: string, to: string, dur: number): string =>
  `<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base"><p:cTn id="${ids.next()}" dur="${dur}" fill="hold"/>${target(spid)}` +
  `<p:attrNameLst><p:attrName>${attr}</p:attrName></p:attrNameLst></p:cBhvr>` +
  `<p:tavLst><p:tav tm="0"><p:val><p:strVal val="${from}"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="${to}"/></p:val></p:tav></p:tavLst></p:anim>`

/** Below the slide: where «Виліт» starts and ends, as in the trainer. */
const BELOW = "1+#ppt_h/2"

/** The behaviours of one effect. */
const behaviours = (ids: Ids, spid: number, effect: Effect, dur: number): string => {
  switch (effect) {
    case "appear":
      return visibility(ids, spid, "visible", 0)
    case "fade":
      return visibility(ids, spid, "visible", 0) + fade(ids, spid, "in", dur)
    case "flyIn":
      return visibility(ids, spid, "visible", 0) + anim(ids, spid, "ppt_x", "#ppt_x", "#ppt_x", dur) + anim(ids, spid, "ppt_y", BELOW, "#ppt_y", dur)
    case "zoomIn":
      return visibility(ids, spid, "visible", 0) + anim(ids, spid, "ppt_w", "0", "#ppt_w", dur) + anim(ids, spid, "ppt_h", "0", "#ppt_h", dur) + fade(ids, spid, "in", dur)
    case "pulse":
      return `<p:animScale><p:cBhvr><p:cTn id="${ids.next()}" dur="${Math.max(1, Math.round(dur / 2))}" autoRev="1" fill="hold"/>${target(spid)}</p:cBhvr><p:by x="112000" y="112000"/></p:animScale>`
    case "spin":
      return `<p:animRot by="21600000"><p:cBhvr><p:cTn id="${ids.next()}" dur="${dur}" fill="hold"/>${target(spid)}<p:attrNameLst><p:attrName>r</p:attrName></p:attrNameLst></p:cBhvr></p:animRot>`
    case "disappear":
      return visibility(ids, spid, "hidden", 0)
    case "fadeOut":
      return fade(ids, spid, "out", dur) + visibility(ids, spid, "hidden", Math.max(0, dur - 1))
    case "flyOut":
      return anim(ids, spid, "ppt_x", "#ppt_x", "#ppt_x", dur) + anim(ids, spid, "ppt_y", "#ppt_y", BELOW, dur) + visibility(ids, spid, "hidden", Math.max(0, dur - 1))
  }
}

type NodeType = "clickEffect" | "withEffect" | "afterEffect"

const effectXml = (ids: Ids, item: MotionItem, nodeType: NodeType): string => {
  const p = PRESETS[item.animation.effect]
  const id = ids.next()
  const dur = ms(item.animation.duration)
  return (
    `<p:par><p:cTn id="${id}" presetID="${p.id}" presetClass="${p.cls}" presetSubtype="${p.subtype}" fill="hold" grpId="0" nodeType="${nodeType}">` +
    `<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>${behaviours(ids, item.spid, item.animation.effect, dur)}</p:childTnLst></p:cTn></p:par>`
  )
}

/** A par that starts `delay` ms after its parent and holds its children. */
const par = (ids: Ids, delay: number | "indefinite", children: string): string =>
  `<p:par><p:cTn id="${ids.next()}" fill="hold"><p:stCondLst><p:cond delay="${delay}"/></p:stCondLst><p:childTnLst>${children}</p:childTnLst></p:cTn></p:par>`

/** One click: the effects that start at the same moment share a par, as PowerPoint writes them. */
const clickXml = (ids: Ids, step: ReadonlyArray<MotionItem>, start: 0 | "indefinite"): string => {
  const outer = ids.next()
  const groups: Array<{ readonly delay: number; readonly items: MotionItem[] }> = []
  for (const item of step) {
    const last = groups[groups.length - 1]
    const delay = item.delay === 0 ? 0 : ms(item.delay)
    if (last && last.delay === delay) last.items.push(item)
    else groups.push({ delay, items: [item] })
  }
  const inner = groups
    .map((g, gi) =>
      par(
        ids,
        g.delay,
        g.items.map((item, i) => effectXml(ids, item, gi === 0 && i === 0 ? "clickEffect" : item.animation.start === "after" ? "afterEffect" : "withEffect")).join("")
      )
    )
    .join("")
  return `<p:par><p:cTn id="${outer}" fill="hold"><p:stCondLst><p:cond delay="${start}"/></p:stCondLst><p:childTnLst>${inner}</p:childTnLst></p:cTn></p:par>`
}

/** The effects of one trigger object: PowerPoint plays them on a click on that shape (an interactive sequence). */
export interface TriggerMotion {
  readonly spid: number
  readonly steps: ReadonlyArray<ReadonlyArray<MotionItem>>
}

const onClickOf = (spid: number): string => `<p:cond evt="onClick" delay="0">${target(spid)}</p:cond>`

/** `<p:seq>` of a trigger: the first group starts with the click on the shape, each next click on it plays the next group. */
const interactiveXml = (ids: Ids, trigger: TriggerMotion): string => {
  const id = ids.next()
  const groups = trigger.steps.map((s, i) => clickXml(ids, s, i === 0 ? 0 : "indefinite")).join("")
  return (
    `<p:seq concurrent="1" nextAc="seek"><p:cTn id="${id}" restart="whenNotActive" fill="hold" evtFilter="cancelBubble" nodeType="interactiveSeq">` +
    `<p:stCondLst>${onClickOf(trigger.spid)}</p:stCondLst><p:endSync evt="end" delay="0"><p:rtn val="all"/></p:endSync>` +
    `<p:childTnLst>${groups}</p:childTnLst></p:cTn><p:nextCondLst>${onClickOf(trigger.spid)}</p:nextCondLst></p:seq>`
  )
}

/** `<p:timing>` for the clicks of one slide and its triggers; empty for a slide without animations. */
export const timingXml = (steps: ReadonlyArray<ReadonlyArray<MotionItem>>, triggers: ReadonlyArray<TriggerMotion> = []): string => {
  const clicks = steps.filter((s) => s.length > 0)
  const interactive = triggers
    .map((t) => ({ ...t, steps: t.steps.filter((s) => s.length > 0) }))
    .filter((t) => t.steps.length > 0)
  if (clicks.length === 0 && interactive.length === 0) return ""
  const ids = newIds()
  const main =
    clicks.length === 0
      ? ""
      : `<p:seq concurrent="1" nextAc="seek"><p:cTn id="${ids.next()}" dur="indefinite" nodeType="mainSeq"><p:childTnLst>${clicks.map((s) => clickXml(ids, s, "indefinite")).join("")}</p:childTnLst></p:cTn>` +
        '<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>' +
        '<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>'
  const seqs = main + interactive.map((t) => interactiveXml(ids, t)).join("")
  const all = [...clicks.flat(), ...interactive.flatMap((t) => t.steps.flat())]
  const built = [...new Set(all.filter((i) => i.hasText).map((i) => i.spid))]
  const bldLst = built.length === 0 ? "" : `<p:bldLst>${built.map((spid) => `<p:bldP spid="${spid}" grpId="0" animBg="1"/>`).join("")}</p:bldLst>`
  return (
    '<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>' +
    `${seqs}</p:childTnLst></p:cTn></p:par></p:tnLst>${bldLst}</p:timing>`
  )
}

const SLIDE_END = "</p:sld>"

/** Puts the transition and the timing at the end of a slide's XML, where the schema wants them (after `p:clrMapOvr`). */
export const withMotion = (slideXml: string, transition: string, timing: string): string => {
  const at = slideXml.lastIndexOf(SLIDE_END)
  if (at < 0 || transition + timing === "") return slideXml
  return slideXml.slice(0, at) + transition + timing + slideXml.slice(at)
}
