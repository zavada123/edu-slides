import { describe, expect, it } from "vitest"
import type { Animation } from "./model.ts"
import { timingXml, transitionXml, withMotion, type MotionItem } from "./pptxMotion.ts"

const item = (spid: number, animation: Animation, delay = 0): MotionItem => ({ spid, animation, delay, hasText: true })
const fadeIn: Animation = { group: "entrance", effect: "fade", start: "click", duration: 1 }

describe("transitionXml", () => {
  it("is empty without a transition", () => {
    expect(transitionXml({ effect: "none", duration: 1 })).toBe("")
  })
  it("keeps the exact duration for PowerPoint and a speed for older programs", () => {
    const xml = transitionXml({ effect: "push", duration: 1.5 })
    expect(xml).toContain('p14:dur="1500"')
    expect(xml).toContain('<mc:Fallback><p:transition spd="slow"><p:push dir="l"/></p:transition></mc:Fallback>')
  })
  it("chooses the speed from the duration", () => {
    expect(transitionXml({ effect: "fade", duration: 0.5 })).toContain('spd="fast"')
    expect(transitionXml({ effect: "fade", duration: 0.75 })).toContain('spd="med"')
  })
})

describe("timingXml", () => {
  it("is empty without animations", () => {
    expect(timingXml([])).toBe("")
  })
  it("writes one click group per click, with PowerPoint presets", () => {
    const xml = timingXml([[item(2, fadeIn)], [item(3, { group: "exit", effect: "flyOut", start: "click", duration: 0.5 })]])
    expect(xml.match(/<p:cond delay="indefinite"\/>/g)).toHaveLength(2)
    expect(xml).toContain('presetID="10" presetClass="entr"')
    expect(xml).toContain('presetID="2" presetClass="exit" presetSubtype="4"')
    expect(xml).toContain('<p:bldP spid="2" grpId="0" animBg="1"/><p:bldP spid="3" grpId="0" animBg="1"/>')
  })
  it("starts «Разом» with the click and «Після» after the previous effect", () => {
    const xml = timingXml([
      [item(2, fadeIn), item(3, { ...fadeIn, start: "with" }), item(4, { ...fadeIn, start: "after" }, 1)]
    ])
    expect(xml).toContain('nodeType="clickEffect"')
    expect(xml).toContain('nodeType="withEffect"')
    expect(xml).toContain('nodeType="afterEffect"')
    expect(xml).toContain('<p:cond delay="1000"/>')
    expect(xml.match(/<p:cond delay="indefinite"\/>/g)).toHaveLength(1)
  })
  it("gives every time node its own id", () => {
    const xml = timingXml([[item(2, fadeIn), item(3, { group: "emphasis", effect: "spin", start: "with", duration: 2 })], [item(4, { group: "exit", effect: "fadeOut", start: "click", duration: 1 })]])
    const ids = [...xml.matchAll(/<p:cTn id="(\d+)"/g)].map((m) => m[1])
    expect(new Set(ids).size).toBe(ids.length)
  })
  it("leaves pictures out of the build list", () => {
    expect(timingXml([[{ ...item(5, fadeIn), hasText: false }]])).not.toContain("bldLst")
  })
})

describe("withMotion", () => {
  it("puts the parts before the end of the slide", () => {
    expect(withMotion("<p:sld><p:clrMapOvr/></p:sld>", "<T/>", "<A/>")).toBe("<p:sld><p:clrMapOvr/><T/><A/></p:sld>")
  })
  it("leaves the slide as it is without parts", () => {
    expect(withMotion("<p:sld></p:sld>", "", "")).toBe("<p:sld></p:sld>")
  })
})
