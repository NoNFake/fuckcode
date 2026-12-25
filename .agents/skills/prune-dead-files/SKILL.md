---
name: prune-dead-files
description: >-
  Лог задачи B4 из PLAN.md (ветка prune-dead-files): удаление 8 пустых
  ghost-директорий в packages/, локального npm-мусора в .fuckcode/ и
  отслеживаемых salesforce/ и background-image/.
---

# prune-dead-files (B4 из PLAN.md)

## Контекст

- **Дата:** 2026-12-25
- **Ветка:** `prune-dead-files` (от `prune-ci-workflows`)
- **Задача:** Освободить диск и убрать из репозитория мёртвые остатки upstream и второй пакетный менеджер внутри `.fuckcode/`.

## Что удалено

- Локально (`rm -rf`, проверено через `git ls-files` — 0 tracked файлов):
  - `packages/opencode`, `packages/enterprise`, `packages/lab`, `packages/llm`, `packages/slack`, `packages/stories`, `packages/storybook`, `packages/web`
  - `.fuckcode/node_modules`, `.fuckcode/package.json`, `.fuckcode/package-lock.json` (каталог `.fuckcode/skills/` полностью сохранён)
- Из git (`git rm -r`):
  - `salesforce/` (метаданные Salesforce CRM для OpenCode Console)
  - `background-image/` (`background.jpg`, `background.json`)

## Проверка

- `ls -la .fuckcode/` содержит только `.gitignore` и `skills/`.
- Итог 1-го спринта: все задачи `A1`–`A3` и `B1`–`B4` отмечены `done` в `PLAN.md`.
