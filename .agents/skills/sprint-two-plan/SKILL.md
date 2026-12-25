---
name: sprint-two-plan
description: >-
  Лог создания PLAN.md (ветка sprint-two-plan от prune-dead-files @ 97d9534065):
  актуализированный план на основе аудита по HEAD с учётом скиллов
  Byndyusoft/sociotech-ai-skills и принципа /ponytail ultra.
---

# Sprint Two Plan (лог изменений)

## Что было сделано

- **Дата:** 2026-12-25
- **Ветка:** `sprint-two-plan` (создана от `prune-dead-files` @ `97d9534065`)
- **Созданные файлы:**
  - `PLAN.md` — план 2-го этапа (Ставка 1: гейты CI на `fuck-dev` и удаление `.github/`-хвостов; Ставка 2: порядок `extraEnv`/proxy в `sandbox.ts` и выравнивание `SECURITY.md`/`FORK.md`/`README`/`install`/`AGENTS.md`; Ставка 3: check-шаг для `skills.gen.ts` и актуализация `fork-audit-plan`).
  - `.agents/skills/sprint-two-plan/SKILL.md` — этот файл с фиксацией контекста и правил.
- **Код приложения не изменялся** (только документация плана).

## Проверенные факты на `HEAD` (`97d9534065`)

- **Уже закрыто до этой ветки** (не включать повторно в задачи): синхронизация версии `2.6.7`, удаление 11 upstream-workflow, удаление `salesforce/` и `background-image/`, фильтр private/loopback/metadata IPv4/IPv6 в `dns-forwarder.ts`, allowlist env и права `0700`/`0600` в `sandbox.ts`, `fuck-dev` в `pentest-sandbox.yml`, тесты `packages/core/test/reverse-binary.test.ts`.
- **Реально осталось:**
  - `check.yml` и остальные `check-*.yml` триггерятся только на `dev`, не на `fuck-dev`.
  - Остались `check-bot-scope.yml`, `.github/nix-hashes/`, `.github/catalog-refresh/`, `.github/release/`; битые ссылки на `check-test.yml` в `turbo.json` и `check-cli-rs.yml`.
  - `buildSandboxEnv` в `packages/core/src/pentest/sandbox.ts` разворачивает `...extraEnv` после обнуления proxy-переменных.
  - `SECURITY.md` ведёт на `anomalyco/opencode` и `security@anoma.ly`.
  - `README` и `install` используют `/fuck-dev/install`, тогда как `FORK.md` запрещает загрузку установщика с ветки; `AGENTS.md` указывает `dev` вместо `fuck-dev`.
  - Нет автоматической проверки дрейфа `packages/core/src/pentest/skills.gen.ts` относительно `.fuckcode/skills/`.

## Обязательный процесс для задач из `PLAN.md`

1. Перед каждой задачей создавать отдельную ветку (≤3 слов через дефис, без префиксов `feat/`/`fix/`).
2. После выполнения обновлять статус и таблицу «История изменений по плану» в `PLAN.md`.
3. Фиксировать изменения отдельной папкой `.agents/skills/<skill-name>/SKILL.md`.

## Проверка

- Ветка `sprint-two-plan` создана от `prune-dead-files` (`97d9534065`).
- Тесты и `bun run check` не запускались, так как исполняемый код не изменялся.
