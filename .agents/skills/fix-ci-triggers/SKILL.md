---
name: fix-ci-triggers
description: >-
  Лог задачи B1 из PLAN.md (ветка fix-ci-triggers): включение ветки fuck-dev в
  триггерах pentest-sandbox.yml и удаление битой ссылки check-test.yml из
  turbo.json.
---

# fix-ci-triggers (B1 из PLAN.md)

## Контекст

- **Дата:** 2026-12-25
- **Ветка:** `fix-ci-triggers` (от `test-reverse-binary`)
- **Задача:** Обеспечить автоматический запуск security E2E теста изоляции на рабочей ветке форка (`fuck-dev`) и убрать несуществующий файл из `globalDependencies` в `turbo.json`.

## Что изменено

- `.github/workflows/pentest-sandbox.yml`:
  - `on.push.branches`: `[dev]` → `[dev, fuck-dev]`
  - `on.pull_request.branches`: `[dev]` → `[dev, fuck-dev]`
- `turbo.json`:
  - Удалена строка `".github/workflows/check-test.yml"` из `globalDependencies` (файла нет в `.github/workflows/`).

## Проверка

- `python3 -c` / `yaml` check или `git diff` на оба файла.

## Следующая задача

- **B2 (`sync-fork-meta`)** — выровнять версию в `FORK.md`, `package.json`, `packages/cli/package.json`, исправить путь к скиллам в `FORK.md` (`.fuckcode/skills/`), убрать `"random"` и `"sso"`, обновить `repository.url` и пример версии в `release.yml`.
