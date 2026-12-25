---
name: fix-release-build
description: >-
  Лог фикса сборки релиза v2.6.7 (ветка fix-release-build): проброс флага
  --skip-web-ui из script/build.ts в packages/cli/script/build.ts, вызов из
  .github/workflows/release.yml и автоматическая подстановка секции из
  CHANGELOG.md в тело GitHub-релиза.
---

# Fix Release Build (лог изменений)

## Что случилось

- Workflow `release.yml` на теге `v2.6.7` (run `51799980500`) упал за 1m45s на шаге `Build all platforms`:
  `Rune Web bundle not found at .../packages/desktop/target/web. Build packages/desktop/apps/web ..., set OPENCODE_WEB_DIR, or pass --skip-web-ui for a headless build.`
- После синка с upstream `2.6.7` скрипт `packages/cli/script/build.ts` требует либо собранный Rune Web bundle, либо `--skip-web-ui`.

## Решение

- `script/build.ts` — добавлен проброс `--skip-web-ui` в `packages/cli/script/build.ts`.
- `.github/workflows/release.yml` — вызов изменён на `bun run build:all -- --skip-web-ui`, а шаг `Publish release` автоматически берёт описание из секции `## [<version>]` в `CHANGELOG.md` (с fallback на `--generate-notes`).
- `.agents/skills/fix-release-build/SKILL.md` — этот лог.

## Проверка

- YAML-проверка `.github/workflows/release.yml`.
- Тест `awk` извлечения секции `2.6.7` из `CHANGELOG.md`.
- Перестановка тега `v2.6.7` на исправленный коммит и перезапуск `release.yml`.
