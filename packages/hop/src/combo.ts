export * as HopCombo from "./combo.js"

/** Splits a `providerID/modelID` reference at the first `/`; model IDs may contain more. */
export function parseRef(text: string): { providerID: string; id: string } | undefined {
  const slash = text.indexOf("/")
  if (slash <= 0 || slash === text.length - 1) return undefined
  return { providerID: text.slice(0, slash), id: text.slice(slash + 1) }
}

export function member(list: readonly string[], index: number): string | undefined {
  if (list.length === 0) return undefined
  return list[index % list.length]
}

export function advance(index: number, length: number): number {
  if (length === 0) return 0
  return (index + 1) % length
}
