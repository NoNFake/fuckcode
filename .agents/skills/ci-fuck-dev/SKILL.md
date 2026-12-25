---
name: ci-fuck-dev
description: >-
  Лог задачи C1 из PLAN.md (ветка ci-fuck-dev): включение ветки fuck-dev в
  триггерах push и pull_request в .github/workflows/check.yml.
---

# CI Fuck-Dev (лог изменений)

## Что было сделано

- **Дата:** 2026-12-25
- **Ветка:** `ci-fuck-dev` (создана от `sprint-two-plan` / `97d9534065`)
- **Задача:** `C1` из `PLAN.md`
- **Зачем:** рабочая ветка форка — `fuck-dev`, но `.github/workflows/check.yml` (`lint` + `typecheck:tsc` + `lint:changed`) запускался только на `dev`.

## Затронутые файлы

- `.github/workflows/check.yml` — `branches: [dev]` заменено на `branches: [dev, fuck-dev]` для `push` и `pull_request` (2 строки).
- `PLAN.md` — статус `C1` обновлён на `done`, добавлена запись в «История изменений по плану».
- `.agents/skills/ci-fuck-dev/SKILL.md` — этот лог.

## Что намеренно не трогали (`/ponytail ultra`)

- `concurrency.group` в `check.yml` не меняли: для `fuck-dev` ветка попадает в общий `format('{0}-{1}', github.workflow, github.event.pull_request.number || github.ref)` с `cancel-in-progress: true`, что для PR и push в форк нормально.
- Остальные `check-*.yml` (`check-ai-rs`, `check-cli-rs`, `check-desktop`, `check-process-daemon`) не меняли — сначала нужно решить, нужны ли они на `fuck-dev`.

## Проверка

- Валидация YAML-синтаксиса `.github/workflows/check.yml` через `python3 -c "import yaml; ..."`.
- `git diff .github/workflows/check.yml` подтверждает минимальный diff (2 строки).
