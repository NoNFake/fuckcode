---
name: fix-aa-scores
description: >-
  Лог фикса обновления баллов Artificial Analysis (ветка fix-aa-scores):
  живое получение initialModels с публичной страницы artificialanalysis.ai
  с 24h дисковым кэшем и сохранением встроенного snapshot как fallback.
---

# Fix AA Scores (лог изменений)

## Что было сделано

- **Дата:** 2026-12-25
- **Ветка:** `fix-aa-scores` (создана от `fuck-dev` @ `a6a77d3448`)
- **Причина бага:** `packages/tui/src/component/model-intelligence.ts` использовал только статический snapshot от `2026-11-01` без обновления с `artificialanalysis.ai`, поэтому старые баллы не менялись, а у новых моделей (`Claude Opus 5.6`, `Gemini 4 Neon`, `GPT-6.3 Astra` и др.) баллов не было.

## Решение

- Встроенный `snapshot` сохранён как базовый fallback (для офлайн-режима и моделей, выпавших из live-чарта).
- Добавлен `parseIntelligenceHtml(html)`: извлекает массив `initialModels` из Next.js `__next_f.push([1,"..."])`, берёт `release.name` (или `name`), округляет балл до 1 знака и сохраняет максимальный балл на модель.
- Добавлен `refreshIntelligenceScores()`: скачивает страницу с таймаутом 10s, дедуплицирует параллельные запросы, **мержит** свежие баллы поверх fallback (live переопределяет старые значения) и кэширует в `$XDG_CACHE_HOME/opencode/aa-intelligence.json` (TTL 24h).
- На первом вызове `intelligenceScore()` (вне `NODE_ENV=test`) при устаревшем/отсутствующем кэше запускается фоновое обновление без блокировки TUI.

## Затронутые файлы

- `packages/tui/src/component/model-intelligence.ts`
- `packages/tui/test/model-intelligence.test.ts`
- `.agents/skills/fix-aa-scores/SKILL.md`

## Проверка

- `cd packages/tui && bun test test/model-intelligence.test.ts` → `4 pass, 0 fail, 14 expect() calls`.
- Live smoke test через `refreshIntelligenceScores({ force: true, cachePath: "/tmp/aa-smoke-test.json" })`:
  - `refresh ok: true`
  - `Claude Opus 5.6`: `65.2` (новая)
  - `Gemini 4 Neon`: `59.4` (новая)
  - `Gemini 4 Carbon`: `55.3` (обновилась с `59.4`)
  - `Claude Opus 5.5`: `58.4` (fallback сохранён)
