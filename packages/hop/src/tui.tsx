import { Plugin } from "@opencode/plugin/tui"
import { HopConfig } from "./config.js"

export default Plugin.define({
  id: "fuckcode.hop.tui",
  setup(context) {
    context.ui.slot({
      append: "app",
      render() {
        context.keymap.layer(() => ({
          mode: "global",
          commands: [
            {
              id: "hop.settings",
              title: "Hop settings",
              slash: { name: "hop" },
              run: () => settings(context),
            },
          ],
        }))
        return null
      },
    })
  },
})

async function settings(context: Plugin.Context) {
  for (;;) {
    const current = HopConfig.read()
    const value = await context.ui.dialog.select({
      title: "Hop settings",
      options: [...styles(current, "reply"), ...styles(current, "code"), ...combos(current)],
    })
    if (value === undefined) return
    try {
      HopConfig.write(HopConfig.set(current, value))
      context.ui.toast.show({ message: "Saved", variant: "success" })
    } catch (cause) {
      context.ui.toast.show({ message: `Could not save hop.json: ${String(cause)}`, variant: "error" })
    }
  }
}

function styles(current: HopConfig.Info, target: "reply" | "code") {
  const label = target === "reply" ? "Reply" : "Code"
  const active = current.style?.[target]
  return [
    {
      title: `${label}: off`,
      value: `${target}:off`,
      category: `${label} style`,
      description: active === undefined ? "current" : undefined,
    },
    ...HopConfig.StyleName.literals.flatMap((name) =>
      HopConfig.Level.literals.map((level) => ({
        title: `${label}: ${name} (${level})`,
        value: `${target}:${name}:${level}`,
        category: `${label} style`,
        description: active?.name === name && active.level === level ? "current" : undefined,
      })),
    ),
  ]
}

function combos(current: HopConfig.Info) {
  const active = current.combo?.active
  return [
    {
      title: "Combo: none",
      value: "combo:none",
      category: "Combo",
      description: active === undefined ? "current" : undefined,
    },
    ...Object.keys(current.combo?.combos ?? {}).map((name) => ({
      title: `Combo: ${name}`,
      value: `combo:${name}`,
      category: "Combo",
      description: active === name ? "current" : undefined,
    })),
  ]
}
