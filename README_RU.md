# SeaGym 0.0.15

Готовая PWA для существующего сайта Netlify. Для публикации используйте SeaGym_v0.0.15_Netlify.zip: index.html находится в корне архива. Код из src менять для загрузки не нужно.

Работа с исходниками полностью локальная, Node22+, внешних зависимостей нет. Установка npm-пакетов не требуется:

```sh
npm run build
npm test
npm run preview
```

Открыть http://127.0.0.1:4173 после preview. Build создаёт dist и локальный адаптер .qa для исторических тестов; адаптер не развёртывается на сайте.

Release_Notes.md — изменения и границы контента. QA_Report.md — измеренные проверки. Android_Test_Checklist.md — отдельные непроведённые физические проверки.

src/engine, src/exercises, src/sessions, src/storage, src/ui, src/core сохранены модульными. Переводы интерфейса src/core/i18n.js; английские инструкции src/exercises/instructions.en.js. Исходный исследовательский пакет content/exercises сохранён как база0.0.14: его отчёты о неизменном приложении относятся к моменту подготовки текстов, а не к выпуску0.0.15. Приложение применяет отдельную новую политику per-side. Данные истории не пересчитываются.

Язык выбирается при первом запуске и в Профиле. Инструкции упражнений пока английские. Предпочтение языка хранится локально отдельно от JSON тренировок; на другом устройстве его можно выбрать заново.

Предыдущие версии и архивы не удалены. GitHub и Netlify не обновлялись автоматически. Старые tests/run-all.cjs сохранены для археологии регрессий; они включают отменённые требования старых выпусков. Актуальный запуск — npm test.


GitHub review copy: the new private fixture is replaced with a labelled anonymized six-session derivative; see tests/PRIVATE_FIXTURES.md. Source/build inputs are identical to the local release; only the new fixture path/descriptions differ. Repository tests rerun separately.
