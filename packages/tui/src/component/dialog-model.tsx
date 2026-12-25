import type { ModelInfo } from "@opencode/client"
import { useRenderer } from "@opentui/solid"
import { createMemo, createSignal, onCleanup, onMount, Show } from "solid-js"
import { applyEdits, modify } from "jsonc-parser"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { Global } from "@opencode/util/global"
import { useLocal } from "../context/local"
import { DialogSelect } from "../ui/dialog-select"
import { DIALOG_LIST_INSET, useDialog } from "../ui/dialog"
import { DialogPrompt } from "../ui/dialog-prompt"
import { DialogIntegration } from "./dialog-integration"
import { DialogVariant } from "./dialog-variant"
import * as fuzzysort from "fuzzysort"
import { useConnected } from "./use-connected"
import { useData } from "../context/data"
import { modelPreferenceKey } from "../model-preference"
import { useLocation } from "../context/location"
import { useNewDesigns } from "../config"
import { useToast } from "../ui/toast"
import { DialogFreeModels } from "./dialog-model-free"
import {
  FavoriteMarker,
  ModelDetail,
  isFreeModel,
  modelPrice,
  prioritizeFavorites,
  sortModelOptions,
} from "./model-options"
import { Spinner } from "./spinner"
import { DialogUsage, useUsageLimits } from "./usage"
import { formatDollars, usageLevel } from "../util/usage-limits"
import { intelligenceLevel, intelligenceScore } from "./model-intelligence"
import { useTheme } from "../context/theme"

const signInDefaults = new Map([["google-ai-plan", { modelID: "gemini-helium", variant: "high" }]])

const SORT_MODES = ["all", "top", "cheapest"] as const
type SortMode = (typeof SORT_MODES)[number]
const SORT_LABELS: Record<SortMode, string> = {
  all: "All",
  top: "Top AA",
  cheapest: "Cheapest",
}

const CONFIG_NAMES = ["opencode.json", "opencode.jsonc", "fuckcode.json", "fuckcode.jsonc"]

export function configFile() {
  for (const name of CONFIG_NAMES) {
    const file = path.join(Global.Path.config, name)
    if (existsSync(file)) return file
  }
  return path.join(Global.Path.config, "fuckcode.jsonc")
}

function saveLlamacppURL(url: string) {
  const file = configFile()
  mkdirSync(path.dirname(file), { recursive: true })
  const text = existsSync(file) ? readFileSync(file, "utf8") : "{}\n"
  const updated = applyEdits(
    text,
    modify(text, ["providers", "llamacpp", "settings", "baseURL"], url, {
      formattingOptions: { tabSize: 2, insertSpaces: true },
    }),
  )
  writeFileSync(file, updated.endsWith("\n") ? updated : `${updated}\n`)
}

/** After a sign-in: selects the provider's recommended model, or lists the models the integration just connected. */
export function openAfterSignIn(
  local: ReturnType<typeof useLocal>,
  dialog: ReturnType<typeof useDialog>,
  integrationID?: string,
) {
  const preset = integrationID ? signInDefaults.get(integrationID) : undefined
  const model = integrationID && preset ? { providerID: integrationID, modelID: preset.modelID } : undefined
  if (!preset || !model || !local.model.available(model)) {
    dialog.replace(() => <DialogModel integrationID={integrationID} />)
    return
  }
  local.model.set(model, { recent: true })
  if (local.model.variant.list().includes(preset.variant)) local.model.variant.set(preset.variant)
  dialog.clear()
}

export function DialogModel(props: { integrationID?: string }) {
  const local = useLocal()
  const dialog = useDialog()
  const newDesigns = useNewDesigns()
  const connected = useConnected()

  function select(providerID: string, modelID: string) {
    local.model.set({ providerID, modelID }, { recent: true })
    const list = local.model.variant.list()
    const cur = local.model.variant.current()
    if (cur && list.includes(cur)) {
      dialog.clear()
      return
    }
    if (list.length > 0) {
      dialog.replace(() => <DialogVariant />)
      return
    }
    dialog.clear()
  }

  function connect() {
    dialog.replace(() => (
      <DialogIntegration onConnected={(integrationID) => openAfterSignIn(local, dialog, integrationID)} />
    ))
  }

  return (
    <Show
      when={newDesigns() && !connected() && !props.integrationID}
      fallback={<DialogConnectedModels integrationID={props.integrationID} onSelect={select} onConnect={connect} />}
    >
      <DialogFreeModels onSelect={select} onConnect={connect} />
    </Show>
  )
}

function DialogConnectedModels(props: {
  // Lists only the models of this integration's providers, such as OpenCode's workspace and OpenCode Go.
  integrationID?: string
  onSelect: (providerID: string, modelID: string) => void
  onConnect: () => void
}) {
  const local = useLocal()
  const newDesigns = useNewDesigns()
  const theme = useTheme().surface("dialog")
  const data = useData()
  const toast = useToast()
  const location = useLocation()
  const dialog = useDialog()
  const limits = useUsageLimits()
  // Spend moves with every request, so the picker shows fresh limits.
  onMount(() => limits.load(true))
  const usage = (model: ModelInfo) => {
    const value = limits.usage(model)
    if (value) {
      const level = usageLevel(value, model)
      return { text: `${formatDollars(value.left)} left`, danger: level === "out" || level === "reached" }
    }
    if (limits.unlimited(model)) return { text: "No limit" }
    return undefined
  }
  const [query, setQuery] = createSignal("")
  const [sortMode, setSortMode] = createSignal<SortMode>("all")
  // Under new designs, favoriting does not reorder the list until the dialog is reopened.
  const favoritesAtOpen = [...local.model.favorite()]
  const favoritePriority = new Set(favoritesAtOpen.map(modelPreferenceKey))
  const isFavorite = (value: { providerID: string; modelID: string } | undefined) =>
    value !== undefined &&
    local.model.favorite().some((item) => item.providerID === value.providerID && item.modelID === value.modelID)
  // Right-hand slot: the favorite marker under new designs, then price and the Artificial Analysis
  // index colored by tier (green >= 40, orange 25-39, red < 25).
  const trailing = (model: ModelInfo, favorite: boolean) => {
    const score = intelligenceScore(model)
    const price = modelPrice(model)
    const level = score === undefined ? undefined : intelligenceLevel(score)
    const scoreColor =
      level === "high"
        ? theme.text.feedback.success.base
        : level === "medium"
          ? theme.text.feedback.warning.base
          : level === "low"
            ? theme.text.feedback.error.base
            : undefined
    if (price === "" && score === undefined) return newDesigns() && favorite ? <FavoriteMarker /> : undefined
    const content = (
      <>
        {price === "" ? undefined : <span style={{ fg: theme.text.muted }}>{price}</span>}
        {price !== "" && score !== undefined ? <span style={{ fg: theme.text.muted }}> · </span> : undefined}
        {score === undefined ? undefined : <span style={{ fg: scoreColor }}>AA {score}</span>}
      </>
    )
    return newDesigns() && favorite ? (
      <>
        <FavoriteMarker /> {content}
      </>
    ) : (
      content
    )
  }
  // OpenCode's own free models get their own group at the end of the list instead of joining "OpenCode".
  const freeGroup = (model: ModelInfo) =>
    newDesigns() && !integrationID() && model.providerID === "opencode" && isFreeModel(model)

  const connected = useConnected()
  const providers = createMemo(
    () => new Map((data.location.provider.list(location.ref) ?? []).map((item) => [item.id, item])),
  )
  const models = createMemo(() => data.location.model.list(location.ref) ?? [])

  // Right after a sign-in, some providers are still discovering their models, such as a LiteLLM proxy's deployments,
  // so an empty list says it is loading for a while before saying it is empty. A gateway such as LiteLLM adds its
  // provider only once it has discovered them, so an integration still without one by then, such as a web search
  // key, lists every model instead.
  const renderer = useRenderer()
  const [discovering, setDiscovering] = createSignal(props.integrationID !== undefined)
  const [integrationID, setIntegrationID] = createSignal(props.integrationID)
  if (props.integrationID) {
    const id = props.integrationID
    const timer = renderer.clock.setTimeout(() => {
      setDiscovering(false)
      if (![...providers().values()].some((provider) => provider.integrationID === id || provider.id === id))
        setIntegrationID(undefined)
    }, 10_000)
    onCleanup(() => renderer.clock.clearTimeout(timer))
  }

  const showExtra = createMemo(() => connected() && !integrationID())

  // Built apart from the query so that typing reuses the same options and the list keeps its rows instead of
  // rebuilding one per model on every key.
  const modelOptions = createMemo(() =>
    sortModelOptions(
      models()
        .filter((model) => model.status !== "deprecated")
        .filter(
          (model) =>
            !integrationID() ||
            model.providerID === integrationID() ||
            providers().get(model.providerID)?.integrationID === integrationID(),
        )
        .map((model) => {
          const provider = providers().get(model.providerID)
          const value = { providerID: model.providerID, modelID: model.id }
          const favorite = isFavorite(value)
          return {
            value,
            providerID: model.providerID,
            providerName: provider?.name ?? model.providerID,
            title: model.name,
            releaseDate: model.time.released,
            description: newDesigns() ? undefined : favorite ? "(Favorite)" : undefined,
            category: connected() ? (freeGroup(model) ? "Free" : (provider?.name ?? model.providerID)) : undefined,
            footer: trailing(model, favorite),
            // Search results name the provider inline. The trailing slot keeps the favorite marker instead of
            // falling back to the provider name.
            searchDescription: newDesigns() ? (provider?.name ?? model.providerID) : undefined,
            searchFooter: newDesigns() ? (trailing(model, favorite) ?? "") : undefined,
            free: isFreeModel(model),
            score: intelligenceScore(model),
            cost: isFreeModel(model)
              ? 0
              : model.cost?.[0]
                ? model.cost[0].input + model.cost[0].output
                : undefined,
            detail: () => <ModelDetail model={model} usage={usage(model)} />,
            onSelect() {
              props.onSelect(model.providerID, model.id)
            },
          }
        }),
      connected(),
    ),
  )

  const options = createMemo(() => {
    const needle = query().trim()
    const showSections = showExtra()
    const favorites = connected() ? (newDesigns() ? favoritesAtOpen : local.model.favorite()) : []
    const recents = local.model.recent()

    function toOptions(items: typeof favorites, category: string) {
      if (!showSections) return []
      return items.flatMap((item) => {
        const model = models().find((model) => model.providerID === item.providerID && model.id === item.modelID)
        if (!model) return []
        const provider = providers().get(model.providerID)
        return [
          {
            key: item,
            value: { providerID: model.providerID, modelID: model.id },
            title: model.name,
            releaseDate: model.time.released,
            description: provider?.name ?? model.providerID,
            category,
            footer: trailing(model, isFavorite(item)),
            detail: () => <ModelDetail model={model} usage={usage(model)} />,
            onSelect: () => {
              props.onSelect(model.providerID, model.id)
            },
          },
        ]
      })
    }

    const favoriteOptions = toOptions(favorites, "Favorites")
    const recentOptions = toOptions(
      recents.filter(
        (item) => !favorites.some((fav) => fav.providerID === item.providerID && fav.modelID === item.modelID),
      ),
      "Recent",
    )

    const listed = modelOptions().filter((option) => {
      if (!showSections) return true
      if (
        favorites.some((item) => item.providerID === option.value.providerID && item.modelID === option.value.modelID)
      )
        return false
      if (recents.some((item) => item.providerID === option.value.providerID && item.modelID === option.value.modelID))
        return false
      return true
    })

    const llamacppOptions =
      !integrationID() || integrationID() === "llamacpp"
        ? [
            {
              value: { providerID: "llamacpp", modelID: "__configure_url__" },
              title: "Set llama.cpp Server URL...",
              releaseDate: "9999",
              description: `(current: ${providers().get("llamacpp")?.settings?.baseURL ?? "http://127.0.0.1:8080/v1"})`,
              category: connected() ? (providers().get("llamacpp")?.name ?? "llama.cpp Local") : undefined,
              onSelect() {
                dialog.replace(() => (
                  <DialogPrompt
                    title="llama.cpp Server URL"
                    placeholder="http://127.0.0.1:8080"
                    onConfirm={(value) => {
                      const raw = value?.trim() || "http://127.0.0.1:8080"
                      const prefixed = raw.startsWith("http") ? raw : `http://${raw}`
                      const normalized = prefixed.replace(/\/+$/, "")
                      const withV1 = normalized.endsWith("/v1") ? normalized : `${normalized}/v1`
                      saveLlamacppURL(withV1)
                      toast.show({ message: `llama.cpp URL saved: ${withV1}`, variant: "info" })
                      dialog.clear()
                    }}
                  />
                ))
              },
            },
          ]
        : []

    const mode = sortMode()
    const rank = (items: ReturnType<typeof modelOptions>) =>
      items.toSorted((a, b) =>
        mode === "top"
          ? (b.score ?? -1) - (a.score ?? -1)
          : (a.cost ?? Number.POSITIVE_INFINITY) - (b.cost ?? Number.POSITIVE_INFINITY) ||
            (b.score ?? -1) - (a.score ?? -1),
      )

    if (needle) {
      const matched = fuzzysort.go(needle, modelOptions(), { keys: ["title", "category"] }).map((item) => item.obj)
      const results =
        mode === "all" ? prioritizeFavorites(sortModelOptions(matched, false), favoritePriority) : rank(matched)
      const llamacppMatches = llamacppOptions.filter((option) =>
        option.title.toLowerCase().includes(needle.toLowerCase()),
      )
      return [...results, ...llamacppMatches]
    }

    if (mode !== "all") {
      return rank(modelOptions()).map((option) => ({
        ...option,
        category: SORT_LABELS[mode],
        description: option.providerName,
      }))
    }

    if (!connected()) return prioritizeFavorites(listed, favoritePriority)

    return [
      ...favoriteOptions,
      ...recentOptions,
      ...listed.filter((option) => option.category !== "Free"),
      ...listed.filter((option) => option.category === "Free"),
      ...llamacppOptions,
    ]
  })

  const title = createMemo(
    () =>
      (integrationID() &&
        data.location.integration.list(location.ref)?.find((item) => item.id === integrationID())?.name) ||
      "Select model",
  )

  return (
    <DialogSelect<ReturnType<typeof options>[number]["value"]>
      searchInTitle
      titlePlaceholder="Search models"
      options={options()}
      actions={[
        {
          command: "model.dialog.provider",
          title: newDesigns()
            ? connected()
              ? "connect integration"
              : "view all integrations"
            : connected()
              ? "Connect an integration"
              : "View all integrations",
          selection: "none",
          onTrigger: props.onConnect,
        },
        {
          command: "model.dialog.usage",
          title: newDesigns() ? "usage" : "Usage",
          selection: "none",
          hidden: !limits.info(),
          onTrigger: () => dialog.replace(() => <DialogUsage />),
        },
        {
          command: "model.dialog.favorite",
          title: newDesigns() ? (option) => (isFavorite(option?.value) ? "unfavorite" : "favorite") : "Favorite",
          onTrigger: (option) => {
            local.model.toggleFavorite(option.value as { providerID: string; modelID: string })
          },
        },
        {
          command: "model.dialog.sort",
          title: () => `sort: ${SORT_LABELS[sortMode()]}`,
          selection: "none",
          onTrigger: () => setSortMode((current) => SORT_MODES[(SORT_MODES.indexOf(current) + 1) % SORT_MODES.length]!),
        },
      ]}
      onFilter={setQuery}
      emptyView={
        discovering() ? (
          <box paddingLeft={DIALOG_LIST_INSET} paddingRight={DIALOG_LIST_INSET}>
            <Spinner>Loading models…</Spinner>
          </box>
        ) : undefined
      }
      flat={true}
      skipFilter={true}
      title={title()}
      current={local.model.current()}
    />
  )
}
