import { expect, test } from "bun:test"
import { advance, member, parseRef } from "./combo.js"

test("parseRef splits at the first slash", () => {
  expect(parseRef("anthropic/claude-sonnet")).toEqual({ providerID: "anthropic", id: "claude-sonnet" })
  expect(parseRef("openrouter/vendor/model")).toEqual({ providerID: "openrouter", id: "vendor/model" })
})

test("parseRef rejects missing and empty parts", () => {
  expect(parseRef("")).toBeUndefined()
  expect(parseRef("model")).toBeUndefined()
  expect(parseRef("/model")).toBeUndefined()
  expect(parseRef("provider/")).toBeUndefined()
})

test("member wraps around and handles an empty list", () => {
  const list = ["a", "b", "c"]
  expect(member(list, 0)).toBe("a")
  expect(member(list, 3)).toBe("a")
  expect(member(list, 4)).toBe("b")
  expect(member([], 0)).toBeUndefined()
})

test("advance wraps and handles zero length", () => {
  expect(advance(0, 3)).toBe(1)
  expect(advance(2, 3)).toBe(0)
  expect(advance(0, 0)).toBe(0)
})
