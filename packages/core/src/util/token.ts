export * as Token from "./token.js"

import type { countTokens as countTokensFn } from "gpt-tokenizer"

let countTokens: typeof countTokensFn
let loaded = false

// Long inputs are counted in chunks: the merge loop is quadratic on long runs of one character, so a 1 MiB log can
// block for minutes. Chunk boundaries cost a fraction of a percent of accuracy, which is fine for an estimate.
const CHUNK = 1024
const isHighSurrogate = (code: number) => code >= 0xd800 && code <= 0xdbff
const isLowSurrogate = (code: number) => code >= 0xdc00 && code <= 0xdfff

export const estimate = (input: string): number => {
  if (!input) return 0
  try {
    if (!loaded) {
      countTokens = require("gpt-tokenizer").countTokens
      loaded = true
    }
    if (input.length <= CHUNK) return countTokens(input)
    let total = 0
    let offset = 0
    while (offset < input.length) {
      let end = Math.min(input.length, offset + CHUNK)
      if (end < input.length && isHighSurrogate(input.charCodeAt(end - 1)) && isLowSurrogate(input.charCodeAt(end))) end++
      total += countTokens(input.slice(offset, end))
      offset = end
    }
    return total
  } catch {
    return Math.max(0, Math.round(input.length / 4))
  }
}
