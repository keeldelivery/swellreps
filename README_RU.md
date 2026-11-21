# SeaGym / SwellReps0.0.17

Офлайн-приложение тренировок для моряков. Исходники модульные; готовая сборка Netlify в releases/0.0.17/. Текущий build:e4a427c2c246a368. Предыдущая0.0.16 сохранена в историиGit и локально для отката.

Сборка: `npm run build`. Проверки: `npm test`, отдельно `node tests/language-packs.test.mjs`. Node22+; тесты используютPython3/lxml. Новые зависимости/облачныйbackend не добавлены. Используется существующий обезличенныйfixture; личный backup для запуска тестов не нужен.

Схема4,347Master/406runtimeIDs. Аналитикаestimated собирает наблюдения, но не блокирует прогрессию. Настройки вахт: Profile → Edit Profile → Performance & watchkeeping (optional). Новые упражнения и переводы отложены.

QA_Report.md, Release_Notes.md, Android_Checklist_RU.md — результаты, изменения и проверкаAndroid. ФизическийAndroid покаNOTRUN; симуляции не доказывают работу звука с выключенным экраном. Перед обновлением сайта экспортируйтеJSON; сохраняйте прежний адрес для доступа кlocalStorage.
