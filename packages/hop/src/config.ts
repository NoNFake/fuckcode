export * as HopConfig from "./config.js"

import fs from "fs"
import path from "path"
import { Option, Schema } from "effect"
import { Global } from "@opencode/util/global"

export const StyleName = Schema.Literals(["caveman", "ponytail"])
export type StyleName = typeof StyleName.Type

export const Level = Schema.Literals(["lite", "full", "ultra"])
export type Level = typeof Level.Type

export const Style = Schema.Struct({ name: StyleName, level: Level })
export type Style = typeof Style.Type

export const FilterName = Schema.Literals(["ansi", "blank-lines", "duplicates"])
export type FilterName = typeof FilterName.Type

export const Info = Schema.Struct({
  style: Schema.optional(
    Schema.Struct({
      reply: Schema.optional(Style),
      code: Schema.optional(Style),
    }),
  ),
  toolOutput: Schema.optional(
    Schema.Struct({
      filters: Schema.optional(Schema.Array(FilterName)),
    }),
  ),
  combo: Schema.optional(
    Schema.Struct({
      active: Schema.optional(Schema.String),
      combos: Schema.optional(Schema.Record(Schema.String, Schema.Array(Schema.String))),
    }),
  ),
})
export type Info = typeof Info.Type

const empty: Info = {}
const file = () => path.join(Global.Path.config, "hop.json")

let cache: { mtime: number; value: Info } | undefined

export function read(): Info {
  try {
    const mtime = fs.statSync(file()).mtimeMs
    if (cache?.mtime === mtime) return cache.value
    const parsed: unknown = JSON.parse(fs.readFileSync(file(), "utf-8"))
    const value = Option.getOrElse(
      Schema.decodeUnknownOption(Info)(parsed),
      () => empty,
    )
    cache = { mtime, value }
    return value
  } catch {
    return empty
  }
}

export function set(current: Info, value: string): Info {
  const [target, ...args] = value.split(":")
  if (target === "reply" || target === "code") {
    if (args.length === 1 && args[0] === "off")
      return { ...current, style: { ...current.style, [target]: undefined } }
    if (args.length !== 2) return current
    const style = parseStyle(args[0], args[1])
    if (style === undefined) return current
    return { ...current, style: { ...current.style, [target]: style } }
  }
  if (target !== "combo" || args.length !== 1) return current
  if (args[0] === "none") return { ...current, combo: { ...current.combo, active: undefined } }
  if (current.combo?.combos?.[args[0]] === undefined) return current
  return { ...current, combo: { ...current.combo, active: args[0] } }
}

function parseStyle(name: string, level: string): Style | undefined {
  return Option.getOrUndefined(Schema.decodeUnknownOption(Style)({ name, level }))
}

export function write(next: Info): void {
  try {
    fs.mkdirSync(path.dirname(file()), { recursive: true })
    const tmp = `${file()}.tmp`
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2) + "\n")
    fs.renameSync(tmp, file())
    cache = undefined
  } catch {}
}
