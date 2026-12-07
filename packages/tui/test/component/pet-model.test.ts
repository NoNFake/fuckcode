import { describe, expect, test } from "bun:test"
import { BUILTIN_IDS } from "../../src/feature-plugins/pet/pet-builtins"
import { activity, displayState, dominantColor, lastActivity, parsePet, resolvePet, resolveState, screen } from "../../src/feature-plugins/pet/pet-model"

const idle = { runningTool: false, streamingText: false, streamingReasoning: false, toolError: false }
const pending = { permissions: 0, forms: 0 }

describe("pet state", () => {
  test("pending work and errors alert, idle wins over activity", () => {
    expect(resolveState("running", idle, { permissions: 1, forms: 0 })).toBe("alert")
    expect(resolveState("running", idle, { permissions: 0, forms: 1 })).toBe("alert")
    expect(resolveState("running", { ...idle, toolError: true }, pending)).toBe("alert")
    expect(resolveState("idle", { ...idle, runningTool: true }, pending)).toBe("idle")
  })

  test("busy maps a running tool or streaming text to code, reasoning to think", () => {
    expect(resolveState("running", { ...idle, runningTool: true }, pending)).toBe("code")
    expect(resolveState("running", { ...idle, streamingText: true }, pending)).toBe("code")
    expect(resolveState("running", { ...idle, streamingReasoning: true }, pending)).toBe("think")
    expect(resolveState("running", idle, pending)).toBe("think")
  })

  test("activity only reads the current turn", () => {
    const assistant = (
      content: { type: string; text?: string; time?: { completed?: number }; state?: { status?: string } }[],
      time: Record<string, number> = {},
    ) => ({ type: "assistant", time, content })
    const messages = [
      assistant([{ type: "tool", state: { status: "error" } }]),
      { type: "user", content: [] },
      assistant([{ type: "tool", state: { status: "running" } }, { type: "text", text: "hi" }]),
    ]
    expect(activity(messages)).toEqual({ ...idle, runningTool: true, streamingText: true })
  })

  test("sleep follows a long idle, coffee follows long work", () => {
    expect(displayState("idle", { now: 100_000, idleSince: 0, coffeeUntil: 0 })).toBe("sleep")
    expect(displayState("idle", { now: 100_000, idleSince: 90_000, coffeeUntil: 0 })).toBe("idle")
    expect(displayState("idle", { now: 100_000, idleSince: 100_000, coffeeUntil: 101_000 })).toBe("coffee")
    expect(displayState("think", { now: 100_000, idleSince: 0, coffeeUntil: 0 })).toBe("think")
  })

  test("last activity uses the newest message timestamp", () => {
    expect(lastActivity([{ type: "assistant", time: { created: 10, completed: 20 } }])).toBe(20)
    expect(lastActivity([{ type: "user", time: { created: 30 } }])).toBe(30)
    expect(lastActivity([])).toBeUndefined()
  })

  test("dominant color picks the most used palette character", () => {
    expect(dominantColor(["bb.w", "bbbw"])).toBe("b")
    expect(dominantColor(["...."])).toBeUndefined()
  })
})

describe("pet frames", () => {
  const palette = { a: "#ff0000", b: "#00ff00" }

  test("rejects uneven rows and unknown palette characters", () => {
    expect(parsePet({ palette, states: { idle: [["aa", "bb", "aa"]] } })).toBeUndefined()
    expect(parsePet({ palette, states: { idle: [["aa", "bx"]] } })).toBeUndefined()
  })

  test("falls back to idle frames for missing states", () => {
    const pet = parsePet({ palette, states: { idle: [["aa", "bb"]] } })
    expect(pet?.states.think).toEqual(pet?.states.idle)
    expect(pet?.states.alert).toEqual(pet?.states.idle)
  })

  test("merges two pixel rows into one half-block row", () => {
    const rows = screen(["ab", "ba"], palette)
    expect(rows).toEqual([
      [
        { ch: "▀", fg: "#ff0000", bg: "#00ff00" },
        { ch: "▀", fg: "#00ff00", bg: "#ff0000" },
      ],
    ])
    expect(screen(["a.", "."], palette)[0]).toEqual([{ ch: "▀", fg: "#ff0000" }])
    expect(screen([".", "a"], palette)[0]).toEqual([{ ch: "▄", fg: "#ff0000" }])
  })

  test("every builtin parses and the unknown name still yields a pet", () => {
    for (const id of BUILTIN_IDS) {
      const pet = resolvePet(id, undefined)
      expect(pet?.states.idle.length).toBeGreaterThan(0)
      expect(pet?.states.sleep.length).toBeGreaterThan(0)
      expect(pet?.states.coffee.length).toBeGreaterThan(0)
    }
    expect(resolvePet("missing", undefined)?.states.idle.length).toBeGreaterThan(0)
  })
})
