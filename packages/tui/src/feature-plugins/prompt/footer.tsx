import { Plugin } from "@opencode/plugin/tui"
import { createMemo, createSignal, Match, Show, Switch } from "solid-js"
import { contextUsage } from "../../util/session"
import { useTerminalDimensions } from "../../util/terminal-dimensions"
import { stringWidth } from "../../util/string-width"
import { useUsageLimits } from "../../component/usage"
import { goMeters } from "../../util/usage-limits"
import { DialogEco } from "../../component/dialog-eco"
import { DialogVerify } from "../../component/dialog-verify"
import { EcoMetrics } from "@opencode/core/util/eco-metrics"
import { verify } from "../../util/verify"
import { createGoal, GoalStatus } from "./goal"
import { busyCounts, busyTab } from "../../routes/session/composer/tabs"
import { useDataOptional } from "../../context/data"
import { useConfig } from "../../config"

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
})

export function PromptFooter(props: {
  context: Plugin.Context
  sessionID?: string
  mode: "normal" | "shell"
  showDetails: boolean
  hints?: boolean
}) {
  const dimensions = useTerminalDimensions()
  const limits = useUsageLimits()
  const [liveHovered, setLiveHovered] = createSignal(false)
  const counts = createMemo(() =>
    props.sessionID
      ? busyCounts({ data: props.context.data, sessionID: props.sessionID, location: props.context.location })
      : { scripts: 0, images: 0, videos: 0, subagents: 0, shells: 0 },
  )
  const scripts = createMemo(() => label(counts().scripts, "script"))
  const images = createMemo(() => label(counts().images, "image"))
  const videos = createMemo(() => label(counts().videos, "video"))
  const subagents = createMemo(() => label(counts().subagents, "subagent"))
  const shells = createMemo(() => label(counts().shells, "shell"))
  const status = createMemo(() => {
    if (!props.sessionID) return { core: [] as string[], extras: [] as string[] }
    const session = props.context.data.session.get(props.sessionID)
    if (!session) return { core: [] as string[], extras: [] as string[] }
    const usage = contextUsage(
      props.context.data.session.message.list(props.sessionID),
      props.context.data.location.model.list(session.location),
      session.revert?.messageID,
    )
    const totalCost = props.context.data.session.cost(props.sessionID)
    const subagentCost = session.parentID ? 0 : Math.max(0, totalCost - (session.cost ?? 0))
    const go = limits.info()?.go
    const core = [
      usage
        ? `Context ${usage.tokens.toLocaleString()}${usage.percent === undefined ? "" : ` · ${usage.percent}% used`}`
        : undefined,
      totalCost > 0 ? money.format(totalCost) : undefined,
      go ? `OpenCode Go: ${goMeters(go)}` : undefined,
    ].filter((item): item is string => Boolean(item))
    const extras = [
      usage?.cacheHitPercent !== undefined && !usage.coldStart ? `${usage.cacheHitPercent}% cache` : undefined,
      subagentCost > 0 ? `${money.format(subagentCost)} sub` : undefined,
    ].filter((item): item is string => Boolean(item))
    return { core, extras }
  })
  const live = createMemo(() =>
    [scripts(), images(), videos(), subagents(), shells()].filter((item): item is string => Boolean(item)),
  )
  const data = useDataOptional()
  const goal = createGoal(props.context, () => props.sessionID)
  const pentest = createMemo(() => {
    type PentestEntry = { enabled?: boolean; proxy?: string; scope?: { domains?: readonly string[]; cidrs?: readonly string[] } }
    const entries = data?.location.config.list(props.context.location) ?? []
    const last = entries.findLast(
      (entry) => entry.type === "document" && Boolean((entry.info as { pentest?: PentestEntry }).pentest),
    )
    const current = last?.type === "document" ? (last.info as { pentest?: PentestEntry }).pentest : undefined
    const enabled =
      process.env.FUCKCODE_PENTEST === "1" || process.env.FUCKCODE_PENTEST === "true" || current?.enabled === true
    if (!enabled) return
    const targets = [...(current?.scope?.domains ?? []), ...(current?.scope?.cidrs ?? [])]
    return { targets, proxy: Boolean(current?.proxy) }
  })
  const saved = createMemo(() => {
    if (!props.sessionID) return 0
    let total = 0
    for (const message of props.context.data.session.message.list(props.sessionID)) {
      if (message.type !== "assistant") continue
      for (const part of message.content ?? []) total += EcoMetrics.extractTruncationSaved(part)
    }
    return total
  })
  const unverified = createMemo(() => {
    if (!props.sessionID) return 0
    const report = verify({
      messages: props.context.data.session.message.list(props.sessionID),
      partsOf: (message) =>
        message && typeof message === "object" && "content" in message && Array.isArray(message.content)
          ? message.content
          : [],
    })
    return report.unverified.length
  })
  const formatTokens = (value: number) => (value >= 1000 ? `${(value / 1000).toFixed(1)}k` : `${value}`)
  const shortcut = (id: string) => props.context.keymap.shortcuts(id)[0]
  const layout = createMemo(() => {
    const hints = props.hints !== false
    const command = hints ? shortcut("command.palette.show") : undefined
    const items = status()
    if (items.core.length === 0 && items.extras.length === 0)
      return { usage: [] as string[], shortcuts: hints && dimensions().width >= 44 }
    return promptFooterLayout({
      width: Math.max(0, dimensions().width - 8),
      core: items.core,
      extras: items.extras,
      shortcuts: command ? [`${command} commands`] : [],
    })
  })

  return (
    <Switch>
      <Match when={props.mode === "normal"}>
        <Switch>
          <Match when={goal() || live().length > 0 || status().core.length > 0 || status().extras.length > 0}>
            <box flexDirection="row" flexShrink={props.showDetails && layout().usage.length > 0 ? 0 : 1} minWidth={0}>
              <Show when={live().length > 0}>
                <box
                  flexShrink={0}
                  onMouseOver={() => setLiveHovered(true)}
                  onMouseOut={() => setLiveHovered(false)}
                  onMouseUp={() => props.context.keymap.dispatch("session.child.first", busyTab(counts()))}
                >
                  <text
                    fg={liveHovered() ? props.context.theme.text.base : props.context.theme.text.muted}
                    wrapMode="none"
                  >
                    <Show when={shortcut("session.child.first")}>
                      {(value) => <span style={{ fg: props.context.theme.text.base }}>{value()} </span>}
                    </Show>
                    {live().join(" · ")}
                  </text>
                </box>
              </Show>
              <Show when={props.sessionID && goal()}>
                <Show when={live().length > 0}>
                  <text fg={props.context.theme.text.muted} wrapMode="none" flexShrink={0}>
                    {" · "}
                  </text>
                </Show>
                <GoalStatus context={props.context} sessionID={props.sessionID ?? ""} goal={goal} />
              </Show>
              <Show when={props.showDetails && layout().usage.length > 0}>
                <text fg={props.context.theme.text.muted} wrapMode="none" flexShrink={0}>
                  <Show when={live().length > 0 || goal()}> · </Show>
                  {layout().usage.join(" · ")}
                </text>
              </Show>
            </box>
          </Match>
          <Match when={props.showDetails && layout().shortcuts}>
            <text fg={props.context.theme.text.base} flexShrink={0}>
              {shortcut("agent.cycle")} <span style={{ fg: props.context.theme.text.muted }}>agents</span>
            </text>
          </Match>
        </Switch>
        <Show when={props.showDetails && pentest()}>
          {(info) => (
            <text
              fg={
                info().targets.length > 0
                  ? props.context.theme.text.feedback.info.base
                  : props.context.theme.text.feedback.warning.base
              }
              wrapMode="none"
              flexShrink={0}
            >
              🛡 SCOPE: {info().targets.length > 0 ? `${info().targets[0]}${info().targets.length > 1 ? ` (+${info().targets.length - 1})` : ""}` : "empty"}
              {info().proxy ? " · proxy" : ""}
            </text>
          )}
        </Show>
        <Show when={props.showDetails && saved() > 0}>
          <text
            fg={props.context.theme.text.feedback.success.base}
            wrapMode="none"
            flexShrink={0}
            onMouseUp={() => props.context.ui.dialog.show(() => <DialogEco sessionID={props.sessionID} />)}
          >
            ◈ eco (-{formatTokens(saved())})
          </text>
        </Show>
        <Show when={props.showDetails && unverified() > 0}>
          <text
            fg={props.context.theme.text.feedback.warning.base}
            wrapMode="none"
            flexShrink={0}
            onMouseUp={() =>
              props.context.ui.dialog.show(() => (
                <DialogVerify
                  report={verify({
                    messages: props.context.data.session.message.list(props.sessionID ?? ""),
                    partsOf: (message) =>
                      message && typeof message === "object" && "content" in message && Array.isArray(message.content)
                        ? message.content
                        : [],
                  })}
                />
              ))
            }
          >
            ⚠ {unverified()} unverified
          </text>
        </Show>
        <Show when={props.showDetails && layout().shortcuts}>
          <text fg={props.context.theme.text.base} wrapMode="none" flexShrink={0}>
            {shortcut("command.palette.show")} <span style={{ fg: props.context.theme.text.muted }}>commands</span>
          </text>
        </Show>
      </Match>
      <Match when={props.mode === "shell"}>
        <text fg={props.context.theme.text.base} flexShrink={0}>
          esc{" "}
          <span style={{ fg: props.context.theme.text.muted }}>
            {dimensions().width < 44 ? "shell" : "exit shell mode"}
          </span>
        </text>
      </Match>
    </Switch>
  )
}

export default Plugin.define({
  id: "opencode.prompt.footer",
  setup(context) {
    context.ui.slot({
      append: "prompt.footer",
      render: (props) => {
        const config = useConfig().data
        return (
          <PromptFooter
            context={context}
            sessionID={props.sessionID}
            mode={props.mode}
            showDetails={props.showDetails}
            hints={config.prompt?.hints}
          />
        )
      },
    })
  },
})

function promptFooterLayout(input: { width: number; core: string[]; extras: string[]; shortcuts: string[] }) {
  const shortcuts = input.shortcuts.join(" · ")
  const available = Math.max(0, input.width - Math.min(28, Math.floor(input.width / 2)))
  // Progressively shed lower-priority extras (subagent breakdown, cache %) before hiding core context & cost.
  const candidates: string[][] = []
  for (let keep = input.extras.length; keep >= 0; keep--) {
    const items = [...input.core, ...input.extras.slice(0, keep)]
    if (items.length > 0) candidates.push(items)
  }
  for (const items of candidates) {
    const text = items.join(" · ")
    if (shortcuts && stringWidth(`${text} · ${shortcuts}`) <= available) {
      return { usage: items, shortcuts: true }
    }
  }
  for (const items of candidates) {
    const text = items.join(" · ")
    if (stringWidth(text) <= available) return { usage: items, shortcuts: false }
  }
  if (shortcuts && stringWidth(shortcuts) <= available) return { usage: [], shortcuts: true }
  return { usage: [], shortcuts: false }
}

function label(count: number, noun: string) {
  return count ? `${count} ${noun}${count === 1 ? "" : "s"}` : undefined
}
