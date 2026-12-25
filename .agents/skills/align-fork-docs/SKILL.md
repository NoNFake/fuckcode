---
name: align-fork-docs
description: >-
  Лог задачи S2 из PLAN.md (ветка align-fork-docs): выравнивание SECURITY.md,
  README, install, FORK.md и AGENTS.md под единый контракт форка NoNFake/fuckcode
  (релизный тег v2.6.7, ветка fuck-dev, свои каналы security advisory).
---

# Align Fork Docs (лог изменений)

## Что было сделано

- **Дата:** 2026-12-25
- **Ветка:** `align-fork-docs` (создана от `fix-proxy-order`)
- **Задача:** `S2` из `PLAN.md`
- **Зачем:** устранить три расхождения между документацией и правилами форка:
  1. `SECURITY.md` отправлял репорты в `anomalyco/opencode` и на `security@anoma.ly`, не содержал authorized-use notice и секции про `reverse`.
  2. `README` и `install` давали примеры с веткой `/fuck-dev/install`, противореча инварианту `FORK.md` (*«never from a branch»*).
  3. `AGENTS.md` называл дефолтной веткой `dev` вместо `fuck-dev`.

## Затронутые файлы

- `SECURITY.md` — добавлены секции `Authorized Use` и `Reverse Engineering`, ссылка для репортов переведена на `https://github.com/NoNFake/fuckcode/security/advisories/new`, убрана эскалация на `security@anoma.ly`.
- `README` — URL установщиков переведены с `fuck-dev` на релизный тег `v2.6.7`.
- `install` — примеры `usage()` переведены с `fuck-dev` на `v2.6.7`.
- `FORK.md` — уточнена формулировка про отказ от загрузки установщика с веток (`dev` / `fuck-dev`).
- `AGENTS.md` — указана ветка по умолчанию форка `fuck-dev` (при сохранении пометки про upstream `dev`).
- `PLAN.md` — статус `S2` обновлён на `done`, добавлена запись в таблицу истории.
- `.agents/skills/align-fork-docs/SKILL.md` — этот лог.

## Что намеренно не трогали

- `install.ps1` не менялся: он уже качает бинарник с GitHub Releases по тегу (`latest/download` или `download/v<version>`), а не с ветки.

## Проверка

- `git grep -n "security@anoma\.ly\|fuck-dev/install" SECURITY.md README install FORK.md AGENTS.md` → `0` совпадений.
- `bash -n install` для проверки синтаксиса скрипта.
