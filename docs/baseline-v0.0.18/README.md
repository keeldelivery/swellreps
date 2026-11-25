# SeaGym 0.0.18

Текущий локальный кандидат. Build `a0fce852e31f9576`. Офлайн PWA, модульные core/engine/exercises/sessions/storage/ui/tests; конечный Netlify пакет — обычные локальные файлы. Не standalone HTML.

Node22+, Python3 с lxml для сохранённого DOM-harness. Npm-зависимостей нет; `npm install` не нужен.

```sh
npm run build
npm test
node tests/language-packs.test.mjs
npm run preview
```

Результат в dist. Для Netlify ZIP должен содержать index.html прямо в корне. Не загружайте Source_QA.zip как сайт.

Пути workspace: ../SeaGym_v0.0.18_Netlify.zip и ../SeaGym_v0.0.18_Source_QA.zip. Предыдущая версия сохранена в ../seagym-web-v0.0.17 и её ZIP.

См. Release_Notes.md, QA_Report.md, Android_Checklist_RU.md, docs/audits/v0.0.18-implementation-audit.md. Переводы src/locales/ru.json автоматически встраиваются при сборке; новая локаль — дополнительный JSON того же формата. content/localization хранит воспроизводимые редакторские материалы. Перевод не подменяет IDs, inventory, actuals или JSON schema4. Русские технические надписи относятся к отображению; ключи export JSON остаются совместимыми.

Нет автоматического cloud backup, нового опросника боли, новых assets/train упражнений или публикации на GitHub/Netlify в этой задаче.
