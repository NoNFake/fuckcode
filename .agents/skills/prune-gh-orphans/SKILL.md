---
name: prune-gh-orphans
description: >-
  Лог задачи C2 из PLAN.md (ветка prune-gh-orphans): удаление мёртвых
  upstream-артефактов .github/workflows/check-bot-scope.yml, .github/nix-hashes/,
  .github/catalog-refresh/ и зачистка ссылок на удалённый check-test.yml.
---

# Prune GH Orphans (лог изменений)

## Что было сделано

- **Дата:** 2026-12-25
- **Ветка:** `prune-gh-orphans` (создана от `ci-fuck-dev`)
- **Задача:** `C2` из `PLAN.md`
- **Зачем:** после удаления 11 upstream-workflow в `.github/` остались осиротевшие `check-bot-scope.yml`, `.github/nix-hashes/`, `.github/catalog-refresh/`, а в `turbo.json` и `check-cli-rs.yml` — битые упоминания `check-test.yml`.

## Затронутые файлы

- **Удалены:**
  - `.github/workflows/check-bot-scope.yml`
  - `.github/nix-hashes/`
  - `.github/catalog-refresh/`
- **Обновлены (удалены ссылки на `check-test.yml`):**
  - `turbo.json`
  - `.github/workflows/check-cli-rs.yml`
- **Логи:** `PLAN.md`, `.agents/skills/prune-gh-orphans/SKILL.md`.

## Что намеренно оставили

- `.github/release/` **не удаляли**, так как перед удалением `git grep` показал живых вызывающих: `.github/workflows/_build-desktop.yml`, `.github/workflows/_build-engines.yml` и `services/site/test/deploy-targets.test.ts`.
- Комментарий в `nix/desktop.nix` про `bot-nix-hashes.yml` не трогали (вне `.github/` и `turbo.json`).

## Проверка

- `git grep -n "check-test\.yml" .github/ turbo.json` → `0` совпадений.
- `git grep -nE "nix-hashes|catalog-refresh|check-bot-scope" .github/ turbo.json` → `0` совпадений.
- YAML-проверка `.github/workflows/check-cli-rs.yml` через `python3 -c "import yaml; ..."`.
