import { applyEdits, modify, parse } from "jsonc-parser"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { isIP } from "node:net"
import path from "node:path"
import { createMemo, createSignal, onMount, Show } from "solid-js"
import { useDataOptional } from "../context/data"
import { useLocation } from "../context/location"
import { useTheme } from "../context/theme"
import { useDialog } from "../ui/dialog"
import { DialogPrompt } from "../ui/dialog-prompt"
import { DialogSelect } from "../ui/dialog-select"
import { useToast } from "../ui/toast"
import { configFile } from "./dialog-model"

type PentestDraft = { enabled?: boolean; sandbox?: boolean; proxy?: string; domains: string[]; cidrs: string[] }

function readPentestFile(): PentestDraft {
  const file = configFile()
  if (!existsSync(file)) return { enabled: false, sandbox: true, domains: [], cidrs: [] }
  const parsed = parse(readFileSync(file, "utf8")) as
    | { pentest?: { enabled?: boolean; sandbox?: boolean; proxy?: string; scope?: { domains?: string[]; cidrs?: string[] } } }
    | undefined
  return {
    enabled: parsed?.pentest?.enabled === true,
    sandbox: parsed?.pentest?.sandbox !== false,
    proxy: parsed?.pentest?.proxy,
    domains: [...(parsed?.pentest?.scope?.domains ?? [])],
    cidrs: [...(parsed?.pentest?.scope?.cidrs ?? [])],
  }
}

function updatePentestConfig(patch: (draft: PentestDraft) => void) {
  const file = configFile()
  mkdirSync(path.dirname(file), { recursive: true })
  const text = existsSync(file) ? readFileSync(file, "utf8") : "{}\n"
  const state = readPentestFile()
  patch(state)

  let updated = text
  const fmt = { formattingOptions: { tabSize: 2, insertSpaces: true } }
  updated = applyEdits(updated, modify(updated, ["pentest", "enabled"], Boolean(state.enabled), fmt))
  updated = applyEdits(updated, modify(updated, ["pentest", "sandbox"], state.sandbox !== false, fmt))
  updated = applyEdits(updated, modify(updated, ["pentest", "scope", "domains"], state.domains, fmt))
  updated = applyEdits(updated, modify(updated, ["pentest", "scope", "cidrs"], state.cidrs, fmt))
  if (state.proxy !== undefined) {
    updated = applyEdits(updated, modify(updated, ["pentest", "proxy"], state.proxy || undefined, fmt))
  }
  writeFileSync(file, updated.endsWith("\n") ? updated : `${updated}\n`)
}

function normalizeTarget(raw: string) {
  const trimmed = raw.trim()
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      return new URL(trimmed).hostname
    } catch {
      return trimmed
    }
  }
  return trimmed
}

function isCidrOrIp(value: string) {
  return isIP(value.split("/")[0] ?? "") > 0
}

export function DialogScope() {
  const theme = useTheme().surface("dialog")
  const dialog = useDialog()
  const data = useDataOptional()
  const location = useLocation()
  const toast = useToast()

  onMount(() => {
    dialog.setSize("large")
  })

  const [version, setVersion] = createSignal(0)

  const current = createMemo(() => {
    version()
    return readPentestFile()
  })

  async function save(patch: (draft: PentestDraft) => void, message: string) {
    updatePentestConfig(patch)
    setVersion((value) => value + 1)
    await data?.location.config.sync(location.ref)
    toast.show({ message, variant: "info" })
  }

  const options = createMemo(() => {
    const info = current()
    const items = [
      {
        value: "add",
        title: "+ Add target (domain or CIDR/IP)",
        description: "Enable sandbox and add target",
        onSelect: () => {
          dialog.replace(() => (
            <DialogPrompt
              title="Add scope target"
              placeholder="example.com or 10.10.0.0/16"
              onConfirm={(raw) => {
                const target = normalizeTarget(raw ?? "")
                if (!target) {
                  dialog.replace(() => <DialogScope />)
                  return
                }
                void save((draft) => {
                  draft.enabled = true
                  if (isCidrOrIp(target)) {
                    const normalized = target.includes("/") || target.includes(":") ? target : `${target}/32`
                    if (!draft.cidrs.includes(normalized)) draft.cidrs.push(normalized)
                  } else if (!draft.domains.includes(target)) {
                    draft.domains.push(target)
                  }
                }, `Added ${target} to pentest scope`).then(() => dialog.replace(() => <DialogScope />))
              }}
            />
          ))
        },
      },
      {
        value: "toggle",
        title: info.enabled ? "Disable pentest tools" : "Enable pentest tools",
        description: info.enabled ? "Currently ON" : "Currently OFF",
        onSelect: () => {
          const next = !info.enabled
          void save((draft) => {
            draft.enabled = next
          }, `Pentest tools ${next ? "enabled" : "disabled"}`)
        },
      },
      {
        value: "sandbox",
        title: info.sandbox ? "Disable nft network sandbox (run direct)" : "Enable nft network sandbox",
        description: info.sandbox ? "Currently ON (pasta/unshare + nft)" : "Currently OFF (direct shell, scope pre-check only)",
        onSelect: () => {
          const next = !info.sandbox
          void save((draft) => {
            draft.sandbox = next
          }, `Network sandbox ${next ? "enabled" : "disabled"}`)
        },
      },
      {
        value: "proxy",
        title: "Set HTTP/Burp proxy",
        description: info.proxy ? `Current: ${info.proxy}` : "Not set (e.g. http://127.0.0.1:8080)",
        onSelect: () => {
          dialog.replace(() => (
            <DialogPrompt
              title="Pentest HTTP Proxy (Burp / Caido)"
              placeholder="http://127.0.0.1:8080 (empty to clear)"
              onConfirm={(raw) => {
                const value = raw?.trim() ?? ""
                void save((draft) => {
                  draft.proxy = value
                }, value ? `Proxy set: ${value}` : "Proxy cleared").then(() => dialog.replace(() => <DialogScope />))
              }}
            />
          ))
        },
      },
      {
        value: "clear",
        title: "Clear all scope targets",
        description: `${info.domains.length} domain(s), ${info.cidrs.length} CIDR(s)`,
        onSelect: () => {
          void save((draft) => {
            draft.domains = []
            draft.cidrs = []
          }, "Cleared pentest scope")
        },
      },
      ...[...info.domains, ...info.cidrs].map((target) => ({
        value: `remove:${target}`,
        title: `Remove: ${target}`,
        description: isCidrOrIp(target) ? "CIDR / IP" : "Domain",
        onSelect: () => {
          void save((draft) => {
            draft.domains = draft.domains.filter((item) => item !== target)
            draft.cidrs = draft.cidrs.filter((item) => item !== target)
          }, `Removed ${target}`)
        },
      })),
    ]
    return items
  })

  return (
    <box flexDirection="column" gap={1}>
      <box paddingLeft={2} paddingRight={2} flexDirection="column" gap={0}>
        <text fg={theme.text.base}>
          <b>Pentest Scope &amp; Sandbox</b>
        </text>
        <text fg={theme.text.muted}>
          Restricts outbound traffic to allowed domains and IPs/CIDRs via an nft deny-by-default sandbox.
        </text>
        <text fg={current().enabled ? theme.text.feedback.success.base : theme.text.feedback.warning.base}>
          Status: {current().enabled ? "ON (sandbox active)" : "OFF"}
          {current().proxy ? ` · Proxy: ${current().proxy}` : ""}
        </text>
        <Show when={current().domains.length > 0 || current().cidrs.length > 0}>
          <text fg={theme.text.muted}>
            Targets: {[...current().domains, ...current().cidrs].join(", ")}
          </text>
        </Show>
      </box>
      <DialogSelect title="Manage scope" options={options()} flat={true} />
    </box>
  )
}
