import { SystemPart } from "@opencode/ai/effect"
import { Model } from "@opencode/core/model"
import { TokenSavingState } from "@opencode/core/token-saving-state"
import { define } from "@opencode/plugin/effect/plugin"
import type { Context } from "@opencode/plugin/effect/plugin"
import { Effect } from "effect"
import { HopCombo } from "./combo.js"
import { HopConfig } from "./config.js"
import { apply } from "./filter.js"
import { HopState } from "./state.js"
import { active } from "./styles.js"

const shell = new Set(["shell", "bash", "pentest_shell"])
const all: HopConfig.FilterName[] = ["ansi", "blank-lines", "duplicates"]

// ModelDomain only exposes list/default, so validity is checked against that list.
function candidates(
  refs: readonly string[] | undefined,
  models: ReadonlyArray<{ providerID: string; modelID: string }>,
): string[] {
  return (refs ?? []).filter((ref) => {
    const parsed = HopCombo.parseRef(ref)
    return parsed !== undefined && models.some((m) => m.providerID === parsed.providerID && m.modelID === parsed.id)
  })
}

export default define({
  id: "fuckcode.hop",
  effect: Effect.fn(function* (ctx: Context) {
    yield* ctx.session.hook("context", (event) =>
      Effect.sync(() => {
        for (const text of active(HopConfig.read())) event.system.push(SystemPart.make(text))
      }),
    )

    yield* ctx.session.hook("prompt", (event) =>
      Effect.suspend(() => {
        const name = HopConfig.read().combo?.active
        if (!name) return Effect.void
        const refs = HopConfig.read().combo?.combos?.[name]
        if (!refs?.length) return Effect.void
        return ctx.model.list().pipe(
          Effect.flatMap(({ data }) => {
            const list = candidates(refs, data)
            if (list.length === 0) return Effect.void
            return ctx.session.get({ sessionID: event.sessionID }).pipe(
              Effect.flatMap((session) => {
                if (session.parentID !== undefined) return Effect.void
                const index = HopState.read()
                const attempt = (remaining: number, offset: number): Effect.Effect<void> => {
                  if (remaining === 0) return Effect.void
                  const ref = HopCombo.member(list, index + offset)
                  if (ref === undefined) return Effect.void
                  const parsed = Model.parse(ref)
                  return ctx.session
                    .switchModel({
                      sessionID: event.sessionID,
                      model: Model.Ref.make({ providerID: parsed.providerID, id: parsed.modelID }),
                    })
                    .pipe(
                      Effect.andThen(
                        Effect.sync(() => HopState.write(HopCombo.advance(index + offset, list.length))),
                      ),
                      Effect.catchCause(() => attempt(remaining - 1, offset + 1)),
                    )
                }
                return attempt(list.length, 0)
              }),
            )
          }),
          Effect.catchCause(() => Effect.void),
        )
      }),
    )

    yield* ctx.session.hook("retry", (event) => {
      if (!event.decision.retry) return Effect.void
      return Effect.suspend(() => {
        const name = HopConfig.read().combo?.active
        if (!name) return Effect.void
        const refs = HopConfig.read().combo?.combos?.[name]
        if (!refs?.length) return Effect.void
        return ctx.model.list().pipe(
          Effect.flatMap(({ data }) => {
            const list = candidates(refs, data)
            if (list.length === 0) return Effect.void
            // shortcut: retry does not re-resolve the model, so the current attempt stays on the failing model and only the next prompt moves on.
            return Effect.sync(() => HopState.write(HopCombo.advance(HopState.read(), list.length)))
          }),
          Effect.catchCause(() => Effect.void),
        )
      })
    })

    yield* ctx.tool.hook("execute.after", (event) => {
      if (event.status !== "completed") return Effect.void
      if (!shell.has(event.tool)) return Effect.void
      if (!TokenSavingState.enabled()) return Effect.void
      const filters = HopConfig.read().toolOutput?.filters ?? all
      // shortcut: filtering runs after tool-output truncation, so it compresses the already-bounded preview.
      return Effect.sync(() => {
        const content = event.result.content
        if (content === undefined) return
        if (typeof content === "string") {
          event.result = { ...event.result, content: apply(content, filters) }
          return
        }
        if (!content.some((part) => part.type === "text")) return
        event.result = {
          ...event.result,
          content: content.map((part) =>
            part.type === "text" ? { ...part, text: apply(part.text, filters) } : part,
          ),
        }
      })
    })
  }),
})
