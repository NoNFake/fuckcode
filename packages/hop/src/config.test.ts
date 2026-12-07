import { expect, test } from "bun:test"
import { HopConfig } from "./config.js"

test("set toggles reply on and off", () => {
  const on = HopConfig.set({}, "reply:ponytail:full")
  expect(on).toEqual({ style: { reply: { name: "ponytail", level: "full" } } })
  expect(HopConfig.set(on, "reply:off")).toEqual({ style: { reply: undefined } })
})

test("set toggles code independently of reply", () => {
  const current: HopConfig.Info = {
    style: { reply: { name: "caveman", level: "full" } },
    toolOutput: { filters: ["ansi"] },
  }
  const next = HopConfig.set(current, "code:caveman:ultra")
  expect(next.style?.reply).toEqual({ name: "caveman", level: "full" })
  expect(next.style?.code).toEqual({ name: "caveman", level: "ultra" })
  expect(next.toolOutput).toEqual({ filters: ["ansi"] })
})

test("set ignores unknown style names, levels and tags", () => {
  const current: HopConfig.Info = { style: { code: { name: "caveman", level: "lite" } } }
  expect(HopConfig.set(current, "code:dragon:full")).toBe(current)
  expect(HopConfig.set(current, "code:caveman:max")).toBe(current)
  expect(HopConfig.set(current, "reply:caveman")).toBe(current)
  expect(HopConfig.set(current, "style:caveman:full")).toBe(current)
  expect(HopConfig.set(current, "")).toBe(current)
})

test("set activates only a defined combo", () => {
  const current: HopConfig.Info = { combo: { active: "a", combos: { a: ["p/m"], b: ["q/n"] } } }
  expect(HopConfig.set(current, "combo:b").combo?.active).toBe("b")
  expect(HopConfig.set(current, "combo:missing")).toBe(current)
})

test("set removes the active combo with combo:none", () => {
  const current: HopConfig.Info = { combo: { active: "a", combos: { a: ["p/m"] } } }
  const next = HopConfig.set(current, "combo:none")
  expect(next.combo?.active).toBeUndefined()
  expect(next.combo?.combos).toEqual({ a: ["p/m"] })
})

test("set does not mutate the input", () => {
  const current: HopConfig.Info = { style: { reply: { name: "caveman", level: "full" } } }
  const next = HopConfig.set(current, "reply:off")
  expect(current.style?.reply).toEqual({ name: "caveman", level: "full" })
  expect(next).not.toBe(current)
})
