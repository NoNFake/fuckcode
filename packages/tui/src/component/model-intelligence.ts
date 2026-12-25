import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import { createSignal } from "solid-js"

// Artificial Analysis Intelligence Index v5.0.
// Built-in snapshot (2026-11-01) acts as baseline fallback for offline mode and models that rotate
// out of the live chart; fresh scores are fetched from the public page and cached locally for 24h.
const AA_INDEX_URL = "https://artificialanalysis.ai/evaluations/artificial-analysis-intelligence-index"
const CACHE_TTL_MS = 24 * 60 * 60 * 1000
const FETCH_TIMEOUT_MS = 10_000
const DEFAULT_CACHE_PATH = path.join(
  process.env.XDG_CACHE_HOME || path.join(os.homedir(), ".cache"),
  "opencode",
  "aa-intelligence.json",
)

const snapshot: Record<string, number> = {
  "Gemini 4 Carbon": 59.4,
  "Claude Opus 5.5": 58.4,
  "GPT-6 Astra": 56.9,
  "GPT-6.1 Sol": 54.5,
  "Claude Sonnet 5.5": 54.2,
  "GPT-6.1 Terra": 51.0,
  "Gemini 4 Argon": 50.4,
  "Claude Fable 5.1": 49.7,
  "Muse Wonder Full": 49.7,
  "Kimi K3.1 Pro": 46.0,
  "Muse Wonder": 43.3,
  "Claude Haiku 5.5": 36.2,
  "Grok 4.7": 35.0,
  "Qwen3.8 Max (0902)": 33.6,
  "DeepSeek V4.1 Flash 1017": 32.5,
  "GLM-5.3": 31.7,
  "Gemini 3.8 Flash": 30.5,
  "MiMo-V2.6-Pro": 29.9,
  "Ling 3.1 Flash 1019": 29.5,
  "MiniMax-M3.1-Flash": 28.9,
  "Step 5 Preview": 28.5,
  "GLM-5.3-Flash": 27.8,
  "GPT-6 Luna": 27.8,
  "MiMo-V2.6-Flash": 26.7,
  "Mistral Large 4": 26.0,
  "Muse Spark Open": 24.7,
  "DeepSeek V4 Pro 0813": 23.1,
  "Qwen3.8 27B": 20.1,
  "MiniMax-M3": 18.7,
  "K2 Horizon 375B A23B": 17.8,
  "Beam 1.0": 17.7,
  "Nemotron 3.5 Super VL": 13.6,
  "Inkling Small": 12.9,
  Inkling: 12.5,
  "Nemotron 3 Ultra 550B A55B": 11.8,
  "Gemini 3.5 Flash-Lite": 11.7,
  "Muse Glimmer": 6.3,
  "Command A+": 6.2,
  "Nemotron 3.5 Lightning": 5.5,
  "Granite 4.2 3B": 4.7,
  "Mistral Small 4": 4.3,
  "NVIDIA Nemotron 3 Nano 4B": 1.8,
}

// Catalog names and ids differ in case, punctuation, provider prefixes ("z-ai/glm-5.3"),
// or trailing release dates ("Qwen3.8 Max" vs "Qwen3.8 Max (0902)"), while "+" is a distinct tier.
const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9+]/g, "")
const stripDate = (value: string) =>
  normalize(value.replace(/[-_\s(]*(?:free|preview|latest|\b\d{4}(?:\d{4})?\b)[)]*/gi, ""))

const scores = new Map<string, number>()
const [scoresVersion, setScoresVersion] = createSignal(0)
let cacheUpdatedAt = 0
let refreshAttempted = false
let refreshInFlight: Promise<boolean> | undefined

function registerScores(entries: Record<string, number>) {
  for (const [name, score] of Object.entries(entries)) {
    if (typeof score !== "number" || !Number.isFinite(score)) continue
    scores.set(normalize(name), score)
    scores.set(stripDate(name), score)
  }
}

registerScores(snapshot)
loadCachedScores()

export function intelligenceScore(model: { readonly id: string; readonly name: string }) {
  scoresVersion()
  if (!refreshAttempted && process.env.NODE_ENV !== "test" && Date.now() - cacheUpdatedAt >= CACHE_TTL_MS) {
    refreshAttempted = true
    void refreshIntelligenceScores()
  }
  const tail = model.id.split("/").pop() ?? model.id
  return (
    scores.get(normalize(model.name)) ??
    scores.get(normalize(model.id)) ??
    scores.get(normalize(tail)) ??
    scores.get(stripDate(model.name)) ??
    scores.get(stripDate(tail))
  )
}

/**
 * The index runs to ~65: 40+ is frontier (green), 25-39 is mid-tier (orange), and <25 is low-tier (red).
 */
export function intelligenceLevel(score: number): "high" | "medium" | "low" {
  if (score >= 40) return "high"
  if (score >= 25) return "medium"
  return "low"
}

export function parseIntelligenceHtml(html: string): Record<string, number> {
  const result: Record<string, number> = {}
  const chunkPattern = /__next_f\.push\(\[1,"((?:\\.|[^"\\])*)"\]\)/g
  let match: RegExpExecArray | null
  while ((match = chunkPattern.exec(html)) !== null) {
    if (!match[1].includes("initialModels")) continue
    const decoded = decodeJsonString(match[1])
    if (!decoded) continue
    const models = extractJsonArray(decoded, '"initialModels":')
    if (!models) continue
    for (const item of models) {
      if (!item || typeof item !== "object") continue
      const entry = item as {
        name?: unknown
        intelligenceIndex?: unknown
        score?: unknown
        release?: { name?: unknown }
      }
      const rawScore =
        typeof entry.intelligenceIndex === "number"
          ? entry.intelligenceIndex
          : typeof entry.score === "number"
            ? entry.score
            : undefined
      if (rawScore === undefined || !Number.isFinite(rawScore)) continue
      const name =
        typeof entry.release?.name === "string" && entry.release.name
          ? entry.release.name
          : typeof entry.name === "string"
            ? entry.name
            : ""
      if (!name) continue
      const rounded = Math.round(rawScore * 10) / 10
      if (result[name] === undefined || rounded > result[name]) {
        result[name] = rounded
      }
    }
    if (Object.keys(result).length > 0) return result
  }
  return result
}

export async function refreshIntelligenceScores(opts?: {
  force?: boolean
  cachePath?: string
  url?: string
}): Promise<boolean> {
  if (!opts?.force && Date.now() - cacheUpdatedAt < CACHE_TTL_MS) return true
  if (refreshInFlight) return refreshInFlight
  const cachePath = opts?.cachePath ?? DEFAULT_CACHE_PATH
  const url = opts?.url ?? AA_INDEX_URL
  refreshInFlight = (async () => {
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": "opencode-tui" },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      })
      if (!response.ok) return false
      const parsed = parseIntelligenceHtml(await response.text())
      if (Object.keys(parsed).length === 0) return false
      registerScores(parsed)
      cacheUpdatedAt = Date.now()
      saveCachedScores(cachePath, parsed, cacheUpdatedAt)
      setScoresVersion((v) => v + 1)
      return true
    } catch {
      return false
    } finally {
      refreshInFlight = undefined
    }
  })()
  return refreshInFlight
}

function loadCachedScores(cachePath = DEFAULT_CACHE_PATH) {
  try {
    if (!existsSync(cachePath)) return
    const parsed = JSON.parse(readFileSync(cachePath, "utf-8")) as {
      updatedAt?: unknown
      scores?: unknown
    }
    if (typeof parsed.updatedAt !== "number" || !parsed.scores || typeof parsed.scores !== "object") return
    registerScores(parsed.scores as Record<string, number>)
    cacheUpdatedAt = parsed.updatedAt
  } catch {
    // Ignore corrupt cache; fallback snapshot stays active and the next refresh will overwrite it.
  }
}

function saveCachedScores(cachePath: string, entries: Record<string, number>, updatedAt: number) {
  try {
    mkdirSync(path.dirname(cachePath), { recursive: true })
    writeFileSync(cachePath, JSON.stringify({ updatedAt, scores: entries }))
  } catch {
    // Cache persistence is best-effort; in-memory scores are already updated.
  }
}

function decodeJsonString(raw: string): string | undefined {
  try {
    return JSON.parse(`"${raw}"`) as string
  } catch {
    return undefined
  }
}

function extractJsonArray(text: string, marker: string): unknown[] | undefined {
  const markerIndex = text.indexOf(marker)
  if (markerIndex === -1) return undefined
  const start = text.indexOf("[", markerIndex + marker.length)
  if (start === -1) return undefined
  let depth = 0
  let inString = false
  let escaped = false
  for (let i = start; i < text.length; i++) {
    const ch = text[i]
    if (escaped) {
      escaped = false
      continue
    }
    if (ch === "\\" && inString) {
      escaped = true
      continue
    }
    if (ch === '"') {
      inString = !inString
      continue
    }
    if (inString) continue
    if (ch === "[") depth++
    if (ch === "]") {
      depth--
      if (depth === 0) {
        try {
          const parsed = JSON.parse(text.slice(start, i + 1))
          return Array.isArray(parsed) ? parsed : undefined
        } catch {
          return undefined
        }
      }
    }
  }
  return undefined
}
