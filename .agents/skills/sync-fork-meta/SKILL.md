---
name: sync-fork-meta
description: >-
  Лог задачи B2 из PLAN.md (ветка sync-fork-meta): синхронизация версии 2.6.7
  между FORK.md, package.json и packages/cli/package.json, исправление пути
  .fuckcode/skills/, удаление скриптов random/sso и обновление repository.url.
---

# sync-fork-meta (B2 из PLAN.md)

## Контекст

- **Дата:** 2026-12-25
- **Ветка:** `sync-fork-meta` (от `fix-ci-triggers`)
- **Задача:** Устранить рассинхрон метаданных форка (`2.0.0` vs `2.0.6` vs `2.6.7`), неверный путь к security-скиллам и мусорные upstream-поля в root `package.json`.

## Что изменено

- `package.json`:
  - `version`: `"2.0.6"` → `"2.6.7"` (совпадает с `packages/cli/package.json`).
  - Удалены скрипты `"random"` и `"sso"`.
  - `repository.url`: `https://github.com/anomalyco/opencode` → `https://github.com/NoNFake/fuckcode`.
- `FORK.md`:
  - Security skill catalog: `.opencode/skills/` → `.fuckcode/skills/`.
  - Версия форка: `2.0.0` → `2.6.7`, пример релиза: `2.0.1` → `2.6.8`.
- `.github/workflows/release.yml`:
  - Пример версии в `workflow_dispatch`: `(e.g. 1.18.30)` → `(e.g. 2.6.7)`.

## Проверка

- `package.json` и `packages/cli/package.json` содержат `"version": "2.6.7"`.
- `release.yml` валиден как YAML, `package.json` валиден как JSON.

## Следующая задача

- **B3 (`prune-ci-workflows`)** — удалить лишние upstream-workflow из `.github/workflows/`, противоречащие `FORK.md`.
