---
name: fork-audit-plan
description: >-
  Лог и контекст аудита форка FuckCode (anomalyco/opencode) от 2026-12-25:
  создание PLAN.md на ветке sprint-plan, найденные противоречия/риски и
  обязательный рабочий процесс (ветка перед каждым изменением, запись
  изменений как скилл в .agents/skills).
---

# Fork Audit Plan (лог изменений)

## Что было сделано

- **Дата:** 2026-12-25
- **Ветка:** `sprint-plan` (создана от `fuck-dev` @ `f840a3c07a`)
- **Созданные файлы:**
  - `PLAN.md` — план 1-го спринта (Ставка A: изоляция `pentest` и RE-тесты; Ставка B: границы форка, CI, версии и зачистка мусора).
  - `.agents/skills/fork-audit-plan/SKILL.md` — этот файл с фиксацией контекста, находок и правил работы.
- **Код приложения не изменялся** (read-only аудит + документация плана).

## Обязательный процесс для следующих задач

1. Перед **каждым** изменением создавать отдельную ветку (по `AGENTS.md`: до 3 слов через дефис, без префиксов `feat/`/`fix/` и слэшей).
2. После окончания задачи:
   - обновить статус задачи и таблицу «История изменений по плану» в `PLAN.md`;
   - записать выполненные изменения (что было, зачем, какие файлы затронуты, как проверено) в отдельную папку `.agents/skills/<skill-name>/SKILL.md`.
3. Придерживаться принципа минимальных правок (`/ponytail ultra`: удаление лишнего важнее добавления новых абстракций).

## Зафиксированные факты аудита (snapshot от `f840a3c07a`, актуализировано по `97d9534065`)

> **Примечание:** перечисленные ниже пункты 1-й волны **закрыты** в коммите `97d9534065` (не брать в работу повторно). Актуальный план 2-го этапа см. в `PLAN.md` и `.agents/skills/sprint-two-plan/SKILL.md`.

- [x] **Рассинхрон версий** (`97d9534065`): `FORK.md`, root `package.json`, `packages/cli/package.json` → `2.6.7`.
- [x] **Удаление 11 upstream workflow** (`97d9534065`): `deploy-*`, `bot-*`, `release-*-rs.yml`, `triage-*` удалены.
- [x] **Путь скиллов в `FORK.md`** (`97d9534065`): исправлен на `.fuckcode/skills/`.
- [x] **CI-триггер `pentest-sandbox.yml`** (`97d9534065`): добавлена ветка `fuck-dev`.
- [x] **Мусор и ghost-директории** (`97d9534065`): удалены `salesforce/`, `background-image/`, пустые директории в `packages/`.
- [x] **DNS-фильтр** (`97d9534065`): private/loopback/link-local/metadata/multicast IPv4/IPv6 и exact vs wildcard домены в `packages/core/src/pentest/dns-forwarder.ts`.
- [x] **Sandbox env allowlist и права `0700`/`0600`** (`97d9534065`): `packages/core/src/pentest/sandbox.ts`.
- [x] **Тесты `reverse/binary.ts`** (`97d9534065`): `packages/core/test/reverse-binary.test.ts`.
- [x] **Битая ссылка `check-test.yml` в `turbo.json` и `check-cli-rs.yml`** (задача `C2` на ветке `prune-gh-orphans`).

## Проверка

- `PLAN.md` и `.agents/skills/fork-audit-plan/SKILL.md` созданы на ветке `sprint-plan`.
- Тесты и `bun run check` **не запускались**, так как исполняемый код не менялся.
