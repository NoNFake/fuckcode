---
name: check-skills-gen
description: >-
  Лог задачи D1 из PLAN.md (ветка check-skills-gen): добавление флага --check
  в packages/cli/script/generate-embedded-skills.ts и шага проверки дрейфа
  skills.gen.ts в .github/workflows/check.yml.
---

# Check Skills Gen (лог изменений)

## Что было сделано

- **Дата:** 2026-12-25
- **Ветка:** `check-skills-gen` (создана от `align-fork-docs`)
- **Задача:** `D1` из `PLAN.md`
- **Зачем:** `packages/core/src/pentest/skills.gen.ts` (170 KB) генерируется из `.fuckcode/skills/`, но раньше не было режима `--check` и CI-проверки расхождения.

## Затронутые файлы

- `packages/cli/script/generate-embedded-skills.ts` — добавлен флаг `--check` (сравнивает результат генерации с текущим `skills.gen.ts`, при расхождении выходит с кодом `1`).
- `.github/workflows/check.yml` — добавлен шаг `Check embedded skills`.
- `PLAN.md` — статус `D1` обновлён на `done`, добавлена запись в таблицу истории.
- `.agents/skills/check-skills-gen/SKILL.md` — этот лог.

## Найденный реальный дрейф (устранён)

- Первый запуск `bun packages/cli/script/generate-embedded-skills.ts --check` **упал с кодом `1`**: 32 из 32 путей совпадали, но `.fuckcode/skills/ai/offensive-ai-security/SKILL.md` на диске (перезаписан в `d40297e8e2` с jailbreak-строками и без `Rules of Engagement` / `Remediation`) отличался от `packages/core/src/pentest/skills.gen.ts` (сгенерированного из `a41c140ed1`).
- Восстановлена чистая версия `.fuckcode/skills/ai/offensive-ai-security/SKILL.md` из `a41c140ed1`.

## Проверка

- `bun packages/cli/script/generate-embedded-skills.ts --check` → `embedded skills up to date (32)` (exit code `0`).
- YAML-проверка `.github/workflows/check.yml` → `OK`.
