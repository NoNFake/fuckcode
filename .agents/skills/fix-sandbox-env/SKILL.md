---
name: fix-sandbox-env
description: >-
  Лог задачи A2 из PLAN.md (ветка fix-sandbox-env): allowlist переменных
  окружения вместо ...process.env, строгие права 0700/0600 на материализуемый
  dns-forwarder.ts и проброс ошибок spawn в pentest/sandbox.ts.
---

# fix-sandbox-env (A2 из PLAN.md)

## Контекст

- **Дата:** 2026-12-25
- **Ветка:** `fix-sandbox-env` (от `fix-dns-filter`)
- **Задача:** Убрать утечку секретов хоста (`process.env`) в pentest-команды, ужесточить права на временный файл `dns-forwarder.ts` и перестать молча глотать ошибки `proc.once("error")`.

## Что изменено

- `packages/core/src/pentest/sandbox.ts`:
  - Добавлена `buildSandboxEnv(hostEnv, extraEnv)` с минимальным allowlist (`PATH`, `HOME`, `USER`, `LOGNAME`, `SHELL`, `TERM`, `LANG`, `LC_ALL`, `TMPDIR`, `XDG_CACHE_HOME`, `XDG_CONFIG_HOME`, `XDG_DATA_HOME`), сбросом proxy-переменных и наложением явных `extraEnv`.
  - В `spawn()` вместо `...process.env` используется `buildSandboxEnv(process.env, env)`.
  - В `ensureDnsForwarder()` директория создаётся с `mode: 0o700`, файл `dns-forwarder.ts` — с `mode: 0o600` (и `chmodSync(0o600)` если уже существует).
  - В `proc.once("error", (err) => ...)` ошибка сохраняется в `spawnError`, добавляется в конец `stderr` и выставляет `exitCode` в `127`.
- `packages/core/test/pentest-sandbox-env.test.ts`:
  - Добавлены 2 теста: отбрасывание секретов хоста (`OPENAI_API_KEY`, `GH_TOKEN`, `AWS_SECRET_ACCESS_KEY`) и сохранение явных overrides вызывающего кода.

## Проверка

```sh
cd packages/core && bun test test/pentest-*.test.ts
```

Результат: **33 pass, 0 fail** (9 файлов, 100 `expect()`).

## Следующая задача

- **A3 (`test-reverse-binary`)** — smoke-тесты для `packages/core/src/reverse/binary.ts` (`allowedDirs` и запрет перезаписи оригинала при патче).
