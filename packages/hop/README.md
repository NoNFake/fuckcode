# hop

Fork-local plugin for reply styles, model combos and tool-output filtering.

Config lives at `~/.config/fuckcode/hop.json`. Every section is optional; a missing or invalid file is ignored.

```json
{
  "style": {
    "reply": { "name": "caveman", "level": "full" },
    "code": { "name": "ponytail", "level": "ultra" }
  },
  "combo": {
    "active": "daily",
    "combos": {
      "daily": ["anthropic/claude-sonnet", "openai/gpt-5", "openrouter/vendor/model"]
    }
  },
  "toolOutput": {
    "filters": ["ansi", "blank-lines", "duplicates"]
  }
}
```

- `style` injects a system prompt. `name` is `caveman` or `ponytail`, `level` is `lite`, `full` or `ultra`. `reply` applies to the answer, `code` to implementation work.
- `combo` rotates the session model once per prompt through `combos[name]`. A model ref is `providerID/modelID`, split at the first `/`; entries whose provider or model is unknown are skipped. The rotation index lives in the state directory (`hop-combo.json`). Subagent sessions keep their own model and do not rotate.
- `toolOutput` compresses shell tool results when token saving is on. `filters` defaults to all three.

Known limits: rotation happens per prompt, so a change applies to the next prompt rather than the running one. There is no instant fallback: if a model fails, the current attempt stays on it and the next prompt moves on.

## /settings

The toggles live in the built-in `/settings` dialog under the **Hop** category: reply style and level, code style and level, and the active combo. Choosing a value writes `~/.config/fuckcode/hop.json` immediately. The level entries apply only while the matching style is on, and `off` or `none` clears that field.

The dialog rewrites the file from the fields shown, so hand-added keys that hop does not know are dropped, and unknown or invalid files fall back to empty defaults before the first write. Keep the file hand-edited for anything outside the dialog and reopen it after using `/settings`.
