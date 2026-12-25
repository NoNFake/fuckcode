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

## Зафиксированные факты аудита (чтобы не перепроверять с нуля)

- **Рассинхрон версий:** `FORK.md` (`2.0.0`) ≠ root `package.json` (`2.0.6`) ≠ `packages/cli/package.json` (`2.6.7`).
- **Противоречие по workflow:** `FORK.md` требует удалить upstream `deploy-*` / `bot-nix-hashes` / `release-*` workflow, но они всё ещё лежат в `.github/workflows/`.
- **Противоречие по скиллам:** `FORK.md` указывает `.opencode/skills/` для security-скиллов, фактически они лежат в `.fuckcode/skills/` (32 скилла, вшиты в `packages/core/src/pentest/skills.gen.ts`).
- **CI-пробел:** `.github/workflows/pentest-sandbox.yml` триггерится только на `dev`, а рабочая ветка форка — `fuck-dev`.
- **Битая ссылка:** `turbo.json` ссылается на несуществующий `.github/workflows/check-test.yml`.
- **Чужие метаданные и мусор:** `salesforce/` и `background-image/` отслеживаются в git; `.fuckcode/node_modules` (~63 MB) + `package-lock.json` — второй пакетный менеджер; пустые ghost-директории `packages/opencode` (~205 MB), `enterprise`, `lab`, `llm`, `slack`, `stories`, `storybook`, `web`.
- **Риски безопасности:**
  - `packages/core/src/pentest/dns-forwarder.ts` — нет фильтрации private/loopback/metadata IP перед `nft add element`; exact domain match (`example.com`) ведёт себя как wildcard.
  - `packages/core/src/pentest/sandbox.ts` — в `spawn()` прокидывается весь `...process.env`; `proc.once("error")` молча глотает ошибки запуска; `ensureDnsForwarder()` пишет скрипт в предсказуемый путь `Global.Path.cache/pentest/dns-forwarder.ts`.
  - Нет тестов для `packages/core/src/reverse/binary.ts`.

## Проверка

- `PLAN.md` и `.agents/skills/fork-audit-plan/SKILL.md` созданы на ветке `sprint-plan`.
- Тесты и `bun run check` **не запускались**, так как исполняемый код не менялся.
