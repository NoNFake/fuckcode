import type { FilterName } from "./config.js"

// CSI sequences, OSC strings and bare two-byte escapes.
const ANSI = /\x1b(?:\[[0-?]*[ -/]*[@-~]|\][^\x07\x1b]*(?:\x07|\x1b\\)|[@-Z\\-_])/g

export function ansi(text: string): string {
  return text.replace(ANSI, "")
}

const eol = (text: string) => (text.includes("\r\n") ? "\r\n" : "\n")
const blank = (line: string) => line.trim() === ""

export function blankLines(text: string): string {
  const out: string[] = []
  let blanks = 0
  for (const line of text.split(/\r?\n/)) {
    if (!blank(line)) {
      blanks = 0
      out.push(line)
      continue
    }
    blanks++
    if (blanks === 1) out.push(line)
  }
  return out.join(eol(text))
}

export function duplicates(text: string): string {
  const runs: Array<{ line: string; count: number }> = []
  for (const line of text.split(/\r?\n/)) {
    const last = runs.at(-1)
    if (last && last.line === line) last.count++
    else runs.push({ line, count: 1 })
  }
  return runs
    .map((run) => (run.count > 1 && !blank(run.line) ? `${run.line} [x ${run.count}]` : run.line))
    .join(eol(text))
}

const applied: Record<FilterName, (text: string) => string> = {
  ansi,
  "blank-lines": blankLines,
  duplicates,
}

export function apply(text: string, filters: readonly FilterName[]): string {
  return filters.reduce((result, filter) => applied[filter](result), text)
}
