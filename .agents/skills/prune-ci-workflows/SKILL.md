---
name: prune-ci-workflows
description: >-
  Лог задачи B3 из PLAN.md (ветка prune-ci-workflows): удаление 11 лишних
  upstream-workflow (deploy-*, bot-*, release-*-rs.yml, triage-*) из
  .github/workflows/ в соответствии с правилом FORK.md.
---

# prune-ci-workflows (B3 из PLAN.md)

## Контекст

- **Дата:** 2026-12-25
- **Ветка:** `prune-ci-workflows` (от `sync-fork-meta`)
- **Задача:** Убрать из `.github/workflows/` upstream deploy/bot/triage/release workflow, которые противоречили `FORK.md`.

## Что удалено (`git rm`)

- `deploy-files.yml`, `deploy-site.yml`, `deploy-update.yml`
- `bot-nix-hashes.yml`, `bot-catalog-refresh.yml`
- `release-ai-rs.yml`, `release-cli-rs.yml`, `release-process-daemon.yml`
- `triage-close-linked.yml`, `triage-contributor.yml`, `triage-slop.yml`

## Что оставлено

- `check.yml`, `release.yml`, `pentest-sandbox.yml`
- `check-ai-rs.yml`, `check-bot-scope.yml`, `check-cli-rs.yml`, `check-desktop.yml`, `check-docs.yml`, `check-process-daemon.yml`
- `_build-desktop.yml`, `_build-engines.yml`

## Замечание на потом

- `check.yml` сейчас слушает только `[dev]` и использует runner `blacksmith-4vcpu-ubuntu-2404` — при переходе на GitHub Actions форка стоит проверить runner и ветки.

## Следующая задача

- **B4 (`prune-dead-files`)** — локально удалить ghost-директории (`packages/opencode`, `enterprise`, `lab`, `llm`, `slack`, `stories`, `storybook`, `web`) и решить судьбу `.fuckcode/node_modules`, `.fuckcode/package-lock.json`, `salesforce/`, `background-image/`.
