import { expect, test } from "bun:test"
import { active, prompts } from "./styles.js"

test("active returns nothing for the default config", () => {
  expect(active({})).toEqual([])
  expect(active({ style: {} })).toEqual([])
  expect(active({ toolOutput: {} })).toEqual([])
})

test("active returns reply before code", () => {
  expect(
    active({
      style: {
        reply: { name: "caveman", level: "full" },
        code: { name: "ponytail", level: "ultra" },
      },
    }),
  ).toEqual([prompts.caveman.full, prompts.ponytail.ultra])
})

test("active returns a single configured style", () => {
  expect(active({ style: { code: { name: "caveman", level: "lite" } } })).toEqual([prompts.caveman.lite])
})
