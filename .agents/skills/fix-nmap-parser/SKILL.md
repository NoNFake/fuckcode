---
name: fix-nmap-parser
description: >-
  Лог фикса сборки релиза v2.6.7 (ветка fix-nmap-parser): замена
  необъявленной зависимости htmlparser2 в packages/core/src/pentest/parsers/nmap.ts
  на минимальный встроенный XML-сканер без внешних зависимостей.
---

# Fix Nmap Parser (лог изменений)

## Что случилось

- Повторный прогон `release.yml` на `v2.6.7` (run `51807333983`) прошёл `--skip-web-ui`, но упал на `building cli-linux-arm64`:
  `error: Could not resolve: "htmlparser2". at packages/core/src/pentest/parsers/nmap.ts:1:24`.
- `htmlparser2` лежал только в локальном `packages/core/node_modules/`, но отсутствовал в `packages/core/package.json` и `bun.lock`.
- Скан всех импортов в `packages/core/src/{pentest,reverse}/` показал, что это **единственная** необъявленная зависимость.

## Решение (`/ponytail ultra`)

- Вместо добавления новой зависимости и правки `bun.lock` заменил `import { Parser } from "htmlparser2"` в `packages/core/src/pentest/parsers/nmap.ts` на встроенный `scanXml` + `parseXmlAttributes` + `decodeXmlEntities`.
- Поддерживаются: самозакрывающиеся теги `<tag .../>`, закрывающие `</tag>`, атрибуты в двойных/одинарных кавычках, XML-сущности (`&amp;`, `&lt;`, `&gt;`, `&quot;`, `&apos;`, `&#...;`, `&#x...;`), комментарии, `<?xml ...?>`, `<!DOCTYPE ...>` и `CDATA`.

## Проверка

- `bun test test/pentest-scan-import.test.ts` из `packages/core/`.
- Smoke-проверка `parseNmapXml` на XML с host, status, address, hostname, osmatch, port, service, script (`CVE-2024-1234`, `&amp;`).
