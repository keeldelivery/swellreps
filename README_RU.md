# SeaGym / SwellReps 0.0.18

Модульное офлайн-приложение тренировок для моряков. Build `a0fce852e31f9576`. Готовый пакет сайта: [SeaGym_v0.0.18_Netlify.zip](releases/0.0.18/SeaGym_v0.0.18_Netlify.zip). Старый пакет0.0.17 удалён из текущей папки releases; исходники и артефакт доступны в истории Git, локальная rollback-копия сохранена.

Русский интерфейс и инструкции406ID; Cabin/Bridge+disabledPool, исправления actualtime/сторон/дорожки, явный TempoSquat, история5+Ещё/exportсверху, график веса и карта недавней мышечной нагрузки. Каталог347Master/406runtimeIDs, schemaVersion4. Никаких новых cloud-зависимостей.

## Сборка и проверки

Node22+, Python3/lxml для сохранённого DOM-harness. Npm-зависимостей нет; установка пакетов не требуется.

```sh
npm run build
npm test
node tests/language-packs.test.mjs
npm run preview
```

Сборка вdist; ZIP для Netlify содержит index.html в корне. Проверены231/231регрессионныхгрупп+3/3языковыхbuildпроверки. Source/QA архив дополнительно распакован и проверен отдельно. Это production native модули с симуляциями DOM/time/storage/audio/PWA; реальный IAB проверен частично. **Физический Android NOT RUN.** В частности, звук при погашенном экране ещё не подтверждён.

[Изменения](Release_Notes.md), [QA](QA_Report.md), [Android-чеклист](Android_Checklist_RU.md), [аудит реализации](docs/audits/v0.0.18-implementation-audit.md), [доказательства](docs/evidence/v0.0.18-release-verification.json). Скриншоты относятся к явно указанным промежуточным build; см.browser-qa.json.

GitHub-публикация не означает Netlify-деплой. Перед обновлением экспортируйте JSON, сохраняйте прежний адрес сайта для доступа к localStorage. Идентификаторы, исходные backup и пользовательские заметки не переводятся и не переписываются. Estimated timing не блокирует прогрессию; карта не измеряет боль/готовность.
