---
name: test-reverse-binary
description: >-
  Лог задачи A3 из PLAN.md (ветка test-reverse-binary): smoke-тесты
  reverse.allowedDirs и запрета перезаписи оригинала в reverse/binary.ts.
---

# test-reverse-binary (A3 из PLAN.md)

## Контекст

- **Дата:** 2026-12-25
- **Ветка:** `test-reverse-binary` (от `fix-sandbox-env`)
- **Задача:** Закрыть нулевое тестовое покрытие `packages/core/src/reverse/` минимальными тестами на ключевые инварианты безопасности из `FORK.md`.

## Что изменено

- `packages/core/src/reverse/binary.ts`: экспортирована `patchFile` (изменение в 1 слово, без дублирования логики в тестах).
- `packages/core/test/reverse-binary.test.ts`: добавлены 3 теста:
  1. `ReverseConfig.pathAllowed` разрешает файлы/подкаталоги внутри `allowedDirs`, отклоняет пути вне каталога и prefix-коллизии (`/tmp/re-allowed-evil/...`).
  2. `patchFile` отказывается перезаписывать исходный файл, пишет патченную копию в `workDir` и оставляет оригинал неизменным.
  3. `patchFile` отклоняет патч при `allowPatch: false` и при попытке записать `output` вне `allowedDirs`.

## Проверка

```sh
cd packages/core && bun test test/reverse-binary.test.ts
```

Результат: **3 pass, 0 fail** (10 `expect()`).

## Статус Ставки A

Все задачи Ставки A (`A1`, `A2`, `A3`) выполнены. Следующая задача по плану: **B1 (`fix-ci-triggers`)** — включить `fuck-dev` в `.github/workflows/pentest-sandbox.yml` и убрать битую ссылку `.github/workflows/check-test.yml` из `turbo.json`.
