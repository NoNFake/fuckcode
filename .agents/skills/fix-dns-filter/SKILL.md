---
name: fix-dns-filter
description: >-
  Лог задачи A1 из PLAN.md (ветка fix-dns-filter): фильтрация
  private/loopback/link-local/metadata/multicast IPv4 и IPv6 в DNS-форвардере
  песочницы и строгое разделение exact vs wildcard доменов.
---

# fix-dns-filter (A1 из PLAN.md)

## Контекст

- **Дата:** 2026-12-25
- **Ветка:** `fix-dns-filter` (от `sprint-plan` / `fuck-dev`)
- **Задача:** Закрыть риск DNS rebinding / SSRF в `pentest` sandbox и баг, при котором точный домен `example.com` разрешал произвольные поддомены.

## Что изменено

- `packages/core/src/pentest/dns-forwarder.ts`:
  - Добавлены `isAllowedIpv4()` и `isAllowedResolvedIp()`.
  - В `extractAddresses()` отбрасываются non-global адреса до вызова `addAllowed()` (`nft add element`):
    - IPv4: `0.0.0.0/8`, `10.0.0.0/8`, `127.0.0.0/8`, `169.254.0.0/16` (metadata), `172.16.0.0/12`, `192.168.0.0/16`, `224.0.0.0/4` и выше (`>= 224`).
    - IPv6: `::`, `::1`, `fc00::/7`, `fe80::/10`, `ff00::/8`, а также IPv4-mapped `::ffff:0:0/96` (проверяется встроенный IPv4).
  - В `isDomainAllowed()` разделены режимы:
    - `example.com` — только точное совпадение `example.com` (trailing dot нормализуется).
    - `*.example.com` — сам `example.com` и поддомены `*.example.com`.
- `packages/core/test/pentest-dns-forwarder.test.ts`:
  - Добавлен тест фильтрации non-global IPv4/IPv6 (включая `169.254.169.254`, `127.0.0.1`, `10.0.0.1`, `172.16.0.1`, `192.168.1.1`, `0.0.0.0`, `224.0.0.1`, `::1`, `fc00::1`, `fe80::1`, `::ffff:169.254.169.254`) при сохранении публичных адресов.
  - Добавлены тесты exact vs wildcard матчинга доменов.

## Проверка

```sh
cd packages/core && bun test test/pentest-dns-forwarder.test.ts
```

Результат: **6 pass, 0 fail** (13 `expect()`).

## Ограничение / что дальше

- Это закрывает **DNS-путь** (`dns-forwarder.ts`), но не меняет `scope.cidrs`, заданные пользователем явно.
- Полный `pentest-sandbox-e2e.ts` локально не запускался (нужны `nftables` и `sudo`/unshare).
- Следующая задача по плану: **A2 (`fix-sandbox-env`)** — allowlist переменных окружения и явная обработка `proc.once("error")` в `packages/core/src/pentest/sandbox.ts`.
