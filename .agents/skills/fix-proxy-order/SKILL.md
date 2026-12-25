---
name: fix-proxy-order
description: >-
  Лог задачи S1 из PLAN.md (ветка fix-proxy-order): запрет переопределения
  proxy-переменных через extraEnv в buildSandboxEnv (packages/core/src/pentest/sandbox.ts)
  и обновление pentest-sandbox-env.test.ts.
---

# Fix Proxy Order (лог изменений)

## Что было сделано

- **Дата:** 2026-12-25
- **Ветка:** `fix-proxy-order` (создана от `prune-gh-orphans`)
- **Задача:** `S1` из `PLAN.md`
- **Зачем:** в `buildSandboxEnv` оператор `...extraEnv` стоял после обнуления `http_proxy`, `https_proxy`, `HTTP_PROXY`, `HTTPS_PROXY`, `ALL_PROXY` и `no_proxy: "*"`, поэтому вызывающий код мог случайно вернуть прокси-переменные в песочницу.
- **Проверенные вызывающие:** `shell-tool.ts` передаёт только `PENTEST_SESSION_*`, `recon.ts` передаёт `undefined` — легитимных передач `http_proxy` в кодовой базе нет.

## Затронутые файлы

- `packages/core/src/pentest/sandbox.ts` — `...extraEnv` перенесён выше жёсткого обнуления proxy-переменных.
- `packages/core/test/pentest-sandbox-env.test.ts` — тест изменён под новый контракт (`CUSTOM_TOOL_VAR` сохраняется, `http_proxy` / `HTTP_PROXY` обнуляются, `no_proxy` остаётся `"*"`).
- `PLAN.md` — статус `S1` обновлён на `done`, добавлена запись в таблицу истории.
- `.agents/skills/fix-proxy-order/SKILL.md` — этот лог.

## Проверка

- `bun test test/pentest-sandbox-env.test.ts` из `packages/core/`.
