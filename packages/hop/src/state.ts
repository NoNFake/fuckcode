export * as HopState from "./state.js"

import fs from "fs"
import path from "path"
import { Global } from "@opencode/util/global"

const file = () => path.join(Global.Path.state, "hop-combo.json")

let cache: { mtime: number; value: number } | undefined

export function read(): number {
  try {
    const mtime = fs.statSync(file()).mtimeMs
    if (cache?.mtime === mtime) return cache.value
    const parsed: { index?: unknown } = JSON.parse(fs.readFileSync(file(), "utf-8"))
    const value =
      typeof parsed.index === "number" && Number.isInteger(parsed.index) && parsed.index >= 0
        ? parsed.index
        : 0
    cache = { mtime, value }
    return value
  } catch {
    return 0
  }
}

export function write(index: number): void {
  try {
    fs.mkdirSync(path.dirname(file()), { recursive: true })
    const tmp = `${file()}.tmp`
    fs.writeFileSync(tmp, JSON.stringify({ index }))
    fs.renameSync(tmp, file())
    cache = undefined
  } catch {}
}
