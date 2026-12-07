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
