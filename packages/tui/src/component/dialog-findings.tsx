import { Database } from "bun:sqlite"
import { existsSync, readFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import { createMemo } from "solid-js"
import { useDataOptional } from "../context/data"
import { useLocation } from "../context/location"
import { useTheme } from "../context/theme"
import { useDialog } from "../ui/dialog"
import { DialogSelect } from "../ui/dialog-select"

type FindingItem = {
  id: string
  severity: string
  category: string
  description: string
  host?: string
  port?: number
  confidence?: string
  cwe?: string
  cvss_score?: number
  evidence_ref?: string
  source: "evidence" | "knowledge"
  created_at: number
}

const SEVERITY_ORDER: Record<string, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  info: 4,
}

function loadEvidenceFindings(evidenceDir: string): FindingItem[] {
  const dbPath = path.join(evidenceDir, "evidence.db")
  if (!existsSync(dbPath)) return []
  try {
    const db = new Database(dbPath, { readonly: true })
    try {
      const rows = db
        .query(
          "SELECT id, category, severity, description, host, port, confidence, cwe, cvss_score, evidence_ref, created_at FROM findings ORDER BY created_at DESC LIMIT 200",
        )
        .all() as Array<Record<string, unknown>>
      return rows.map((row) => ({
        id: String(row.id ?? ""),
        severity: String(row.severity ?? "info").toLowerCase(),
        category: String(row.category ?? "finding"),
        description: String(row.description ?? ""),
        host: typeof row.host === "string" ? row.host : undefined,
        port: typeof row.port === "number" ? row.port : undefined,
        confidence: typeof row.confidence === "string" ? row.confidence : undefined,
        cwe: typeof row.cwe === "string" ? row.cwe : undefined,
        cvss_score: typeof row.cvss_score === "number" ? row.cvss_score : undefined,
        evidence_ref: typeof row.evidence_ref === "string" ? row.evidence_ref : undefined,
        source: "evidence",
        created_at: typeof row.created_at === "number" ? row.created_at : 0,
      }))
    } finally {
      db.close()
    }
  } catch {
    return []
  }
}

function loadKnowledgeFindings(): FindingItem[] {
  const file = path.join(process.env.OPENCODE_TEST_HOME ?? os.homedir(), ".fuckcode", "knowledge", "global.json")
  if (!existsSync(file)) return []
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as {
      reflections?: Array<{ id?: string; timestamp?: number; target?: string; key_findings?: unknown }>
    }
    const items: FindingItem[] = []
    for (const entry of parsed.reflections ?? []) {
      if (!Array.isArray(entry.key_findings)) continue
      for (const [index, text] of entry.key_findings.entries()) {
        if (typeof text !== "string" || !text.trim()) continue
        items.push({
          id: `${entry.id ?? "ref"}-${index}`,
          severity: "info",
          category: "knowledge",
          description: text,
          host: typeof entry.target === "string" ? entry.target : undefined,
          source: "knowledge",
          created_at: typeof entry.timestamp === "number" ? entry.timestamp : 0,
        })
      }
    }
    return items
  } catch {
    return []
  }
}

export function DialogFindings() {
  const theme = useTheme().surface("dialog")
  const dialog = useDialog()
  const data = useDataOptional()
  const location = useLocation()

  const evidenceDir = createMemo(() => {
    const entries = data?.location.config.list(location.ref) ?? []
    const last = entries.findLast(
      (entry) => entry.type === "document" && Boolean((entry.info as { pentest?: { evidenceDir?: string } }).pentest?.evidenceDir),
    )
    const dir = last?.type === "document" ? (last.info as { pentest?: { evidenceDir?: string } }).pentest?.evidenceDir : undefined
    return dir ?? path.join(process.env.OPENCODE_TEST_HOME ?? os.homedir(), ".fuckcode", "pentest-evidence")
  })

  const findings = createMemo(() => {
    const all = [...loadEvidenceFindings(evidenceDir()), ...loadKnowledgeFindings()]
    return all.toSorted(
      (a, b) =>
        (SEVERITY_ORDER[a.severity] ?? 99) - (SEVERITY_ORDER[b.severity] ?? 99) || b.created_at - a.created_at,
    )
  })

  const severityColor = (severity: string) => {
    if (severity === "critical" || severity === "high") return theme.text.feedback.error.base
    if (severity === "medium") return theme.text.feedback.warning.base
    if (severity === "low") return theme.text.feedback.info.base
    return theme.text.muted
  }

  const options = createMemo(() => {
    const list = findings()
    if (list.length === 0) {
      return [
        {
          value: "__empty__",
          title: "No findings recorded yet",
          description: `Checked ${evidenceDir()}/evidence.db and knowledge/global.json`,
          onSelect: () => dialog.clear(),
        },
      ]
    }
    return list.map((item) => {
      const target = item.host ? `${item.host}${item.port ? `:${item.port}` : ""}` : undefined
      const meta = [
        target,
        item.confidence ? `confidence: ${item.confidence}` : undefined,
        item.cwe,
        item.cvss_score !== undefined ? `CVSS ${item.cvss_score}` : undefined,
        item.evidence_ref ? `evidence: ${item.evidence_ref.slice(0, 12)}` : undefined,
        item.source,
      ]
        .filter(Boolean)
        .join(" · ")
      return {
        value: item.id,
        title: target ? `${item.category} (${target})` : item.category,
        description: item.description.replace(/\s+/g, " ").slice(0, 80),
        footer: <span style={{ fg: severityColor(item.severity) }}>{item.severity.toUpperCase()}</span>,
        detail: () => (
          <box flexDirection="column" gap={0}>
            <text fg={theme.text.base}>{item.description}</text>
            {meta ? <text fg={theme.text.muted}>{meta}</text> : undefined}
          </box>
        ),
        onSelect: () => dialog.clear(),
      }
    })
  })

  return (
    <DialogSelect
      searchInTitle
      titlePlaceholder="Search findings"
      title={`Findings (${findings().length})`}
      options={options()}
      flat={true}
    />
  )
}
