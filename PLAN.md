# PLAN.md — План 2-го этапа (от `HEAD` `97d9534065`)

База: ветка `prune-dead-files` (`97d9534065`), где уже закрыты задачи 1-й волны (DNS IPv4/IPv6 фильтр, allowlist env в `sandbox.ts`, `0700`/`0600` на `dns-forwarder.ts`, `fuck-dev` в `pentest-sandbox.yml`, версия `2.6.7`, удаление 11 upstream-workflow, удаление `salesforce/` и `background-image/`, тесты `reverse/binary.ts`).

Ниже — **только реально оставшиеся** проблемы на текущем `HEAD`.

## Обязательный процесс

1. Перед **каждой** задачей создавать отдельную ветку от актуальной базы (по `AGENTS.md`: до 3 слов через дефис, без префиксов `feat/`/`fix/` и слэшей).
2. После окончания задачи:
   - обновить статус и таблицу «История изменений по плану» в этом файле;
   - записать выполненные изменения (что было, зачем, какие файлы затронуты, как проверено) в отдельную папку `.agents/skills/<skill-name>/SKILL.md`.
3. Принцип `/ponytail ultra`: удаление лишнего важнее добавления новых абстракций, минимальный diff.

---

## Ставка 1: Достоверные гейты CI на `fuck-dev`

- **Гипотеза:** если включить `fuck-dev` в `check.yml` и убрать мёртвые upstream-хвосты в `.github/` и `turbo.json`, регрессии типов/линта и битые ссылки будут ловиться до мержа и релиза.
- **Метрика успеха:** зелёный прогон `check.yml` + `pentest-sandbox.yml` на PR в `fuck-dev`; `0` упоминаний `check-test.yml` и `bot-nix-hashes` в `.github/` и `turbo.json`.

| ID | Ветка | Задача | Файлы | Статус |
| --- | --- | --- | --- | --- |
| C1 | `ci-fuck-dev` | Добавить `fuck-dev` в `branches` триггеров `.github/workflows/check.yml` (при необходимости — решить судьбу `check-ai-rs.yml`, `check-cli-rs.yml`, `check-desktop.yml`, `check-process-daemon.yml`). | `.github/workflows/check.yml` | done |
| C2 | `prune-gh-orphans` | Удалить `check-bot-scope.yml`, `.github/nix-hashes/`, `.github/catalog-refresh/`; убрать битые упоминания `check-test.yml`. (`.github/release/` оставлен: используется `_build-desktop.yml`, `_build-engines.yml`, `services/site/test/deploy-targets.test.ts`.) | `.github/workflows/check-bot-scope.yml`, `.github/nix-hashes/`, `.github/catalog-refresh/`, `turbo.json`, `.github/workflows/check-cli-rs.yml` | done |

---

## Ставка 2: Закрытие противоречий безопасности и контракта форка

- **Гипотеза:** если зафиксировать порядок переопределения proxy-переменных в `buildSandboxEnv` и выровнять `SECURITY.md`, `FORK.md`, `README`, `install` и `AGENTS.md`, исчезнут риски обхода proxy-очистки и противоречий в релизном/security-контракте.
- **Метрика успеха:** `extraEnv` не может вернуть `HTTP_PROXY`/`no_proxy` в песочнице; в `SECURITY.md` нет `anomalyco/opencode` и `security@anoma.ly`; правило про `install` не противоречит `README`.

| ID | Ветка | Задача | Файлы | Статус |
| --- | --- | --- | --- | --- |
| S1 | `fix-proxy-order` | В `buildSandboxEnv` перенести `...extraEnv` **до** жёсткого обнуления `http_proxy`, `https_proxy`, `HTTP_PROXY`, `HTTPS_PROXY`, `ALL_PROXY`, `no_proxy` и обновить тест. | `packages/core/src/pentest/sandbox.ts`, `packages/core/test/pentest-sandbox-env.test.ts` | done |
| S2 | `align-fork-docs` | Обновить `SECURITY.md` (контакты `NoNFake/fuckcode` + краткий authorized-use disclaimer), синхронизировать URL установщика между `FORK.md`, `README` и `install`/`install.ps1`, указать ветку форка `fuck-dev` в `AGENTS.md`. | `SECURITY.md`, `FORK.md`, `README`, `install`, `install.ps1`, `AGENTS.md` | done |

---

## Ставка 3: Автопроверка дрейфа `skills.gen.ts` и актуальность логов

- **Гипотеза:** если проверять актуальность `skills.gen.ts` автоматически и не оставлять устаревшие утверждения в `.agents/skills/`, агентные сессии перестанут тратить время на уже закрытые проблемы.
- **Метрика успеха:** CI ловит расхождение между `.fuckcode/skills/` и `packages/core/src/pentest/skills.gen.ts`; в `.agents/skills/fork-audit-plan/SKILL.md` отмечено, что пункты 1-й волны закрыты в `97d9534065`.

| ID | Ветка | Задача | Файлы | Статус |
| --- | --- | --- | --- | --- |
| D1 | `check-skills-gen` | Добавить `--check` в `packages/cli/script/generate-embedded-skills.ts` и шаг проверки в `.github/workflows/check.yml`. | `packages/cli/script/generate-embedded-skills.ts`, `.github/workflows/check.yml` | done |
| D2 | `sync-audit-log` | Актуализировать `.agents/skills/fork-audit-plan/SKILL.md` (пометить пункты, уже закрытые в `97d9534065`, как snapshot/closed). | `.agents/skills/fork-audit-plan/SKILL.md` | done |

---

## Отложено (не делать до появления реальной проблемы)

- Переписывание `search_bytes` на потоковый/chunked-поиск — делать только если реально упрётесь в лимит памяти на бинарниках >256 MB.
- Ревизия 14 локальных `patches/*.patch` — делать по факту конфликта очередного `bun run sync`.
- Удаление/заморозка `services/*` — сначала решить, планируется ли деплой каких-либо upstream-сервисов.
- Разворачивание сжатого IPv6 в `isAllowedResolvedIp` (`dns-forwarder.ts`) — сейчас поведение fail-closed; расширять только если понадобится прямой пропуск сжатых публичных IPv6.

---

## История изменений по плану

| Дата | Ветка | ID | Что сделано | Скилл-лог |
| --- | --- | --- | --- | --- |
| 2026-12-25 | `sprint-two-plan` | — | Создан `PLAN.md` с актуальным планом по `HEAD` `97d9534065` (Ставки 1–3) | `.agents/skills/sprint-two-plan/SKILL.md` |
| 2026-12-25 | `ci-fuck-dev` | C1 | Добавлена ветка `fuck-dev` в триггеры `push` и `pull_request` в `.github/workflows/check.yml` | `.agents/skills/ci-fuck-dev/SKILL.md` |
| 2026-12-25 | `prune-gh-orphans` | C2 | Удалены `check-bot-scope.yml`, `.github/nix-hashes/`, `.github/catalog-refresh/`; вычищены ссылки на `check-test.yml` в `turbo.json` и `check-cli-rs.yml` | `.agents/skills/prune-gh-orphans/SKILL.md` |
| 2026-12-25 | `fix-proxy-order` | S1 | В `buildSandboxEnv` `...extraEnv` перенесён до обнуления proxy-переменных; обновлён `pentest-sandbox-env.test.ts` | `.agents/skills/fix-proxy-order/SKILL.md` |
| 2026-12-25 | `align-fork-docs` | S2 | Выровнены `SECURITY.md`, `README`, `install`, `FORK.md` и `AGENTS.md` под контракт форка (`NoNFake/fuckcode`, `v2.6.7`, `fuck-dev`) | `.agents/skills/align-fork-docs/SKILL.md` |
| 2026-12-25 | `check-skills-gen` | D1 | Добавлен флаг `--check` в `generate-embedded-skills.ts` и шаг проверки в `check.yml`; восстановлен `ai/offensive-ai-security/SKILL.md` из `a41c140ed1` (`--check` зелёный) | `.agents/skills/check-skills-gen/SKILL.md` |
| 2026-12-25 | `sync-audit-log` | D2 | В `.agents/skills/fork-audit-plan/SKILL.md` отмечены пункты 1-й волны, закрытые в `97d9534065` и `C2` | `.agents/skills/sync-audit-log/SKILL.md` |
