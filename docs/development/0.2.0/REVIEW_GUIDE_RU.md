# SwellReps 0.2.0 · независимая проверка

Проверяемый локальный код: `0e3b0d96ab31751738e65a62a23f0688b50f21ca`. Исходный main: `51f1115f166cc30b65973085e4d1da2e564fe17c` (0.1.6). Локальная история начинается со snapshot, а не с ancestry main. При публикации применять только проверенные изменения к дереву main; отсутствующие локально удалённые файлы не удалять. Финальный статус проверок — QA_Report.md.

## Карта ответственности

| Модуль | Ответственность / основные входы |
|---|---|
| core/model.js | Состояние и нормализация профиля/оборудования; initializeState получает reader и ключи явно |
| core/index.js, bootstrap.js, initialization.json | Порядок первоначальной настройки; один manifest для native и VM |
| engine/index.js | generateWorkout, сборка и окончательная обработка плана |
| engine/rules.js | Допуск, оборудование, восстановление, роли мышц; assessExercise/recoveryAssessment |
| engine/prescription.js | Назначение дозы/веса/отдыха; makeExtraPlan/finalPrescription |
| engine/timing.js | predictedDuration, refreshPrediction, updateDurationStatus; модель прогноза |
| engine/duration.js | fitDuration/trimOptionalVolume; оценка кандидата после окончательной обработки |
| engine/progression.js | Подтверждённый рабочий уровень, назначение и осторожный перенос базы после poor |
| engine/personal-rest.js, workload.js | Сопоставимый фактический отдых; описательные окна 7/14/28 дней |
| sessions/model.js, records.js | Обход блоков, статус, IDs, нормализация и чтение фактической истории |
| sessions/timing.js | Измеренные сегменты/таймеры; не модель прогнозируемой длительности |
| sessions/index.js | Команды тренировки и переходы состояния |
| storage/validation.js | Копирование, проверка и миграция JSON; не запись в хранилище |
| storage/repository.js, database.js | Snapshot, атомарная запись, конфликт, восстановление и миграция |
| storage/export.js, history.js, server-export.js | Выгрузка, удаление/undo, существующий серверный протокол |
| ui/index.js | Сборка экранов, связывание действий, render |
| ui/pool.js, inventory.js, presentation.js, format.js | Отдельные экраны/контролы и представление данных |
| ui/refresh.js | Один синхронный callback перерисовки, зарегистрированный main до восстановления |
| pwa/client.js, worker.js | Установка, ожидание обновления, offline shell |

Полный список экспортов, импортов, строк и байтов: architecture-after.json. Старые входы index.js сохраняют публичные экспорты для совместимости; внутренние импорты направлены к владельцам функций. Это не отдельный DI-фреймворк.

## Поток данных

main → writer lock → регистрация renderer → bootstrap → durable storage/recovery → таймеры → render. Действие пользователя меняет state через команду; persistAll возвращает синхронный результат записи; requestRender вызывает существующий renderer. План: допуск и восстановление → кандидаты/доза → подбор длительности с finalization → окончательный прогноз. Обучение читает только сохранённую фактическую историю, не текст чата и не файлы тестов.

Статический граф: 43 → 62 JS-модуля, 131 → 249 направленных связей, одна группа из 15 взаимозависимых модулей → 0 циклов. Число связей выросло из-за более точных импортов. Это разделение ответственности, не обещание уменьшения общего объёма кода. Generated language-registry включён в размеры. engine/index: 73 453 → около 26 КБ; ui/index: 141 134 → около 115 КБ; sessions/index: 98 502 → около 78 КБ. Точные числа в JSON, искусственного лимита размера нет.

## Покрытие ревью на указанном SHA

| Область | Что проверено | Граница утверждения |
|---|---|---|
| duration/timing и finalizeGeneratedPlan | Чтение изменённой логики; 768 сценариев и native/VM parity | Не калибровка по новым реальным тренировкам |
| progression | Частичный/full poor, восстановление базы, вес, вариант, море, боль, повторный спад, давность, 7/14/21 день | Консервативная политика приложения, не физиологически доказанный порог |
| Новые rules/prescription/records/timing/model | Механический перенос тел; 144 эквивалентных плана; публичный API | Не независимый полный семантический аудит всех прежних функций |
| storage | Перенос + cross-version schema4 roundtrip, существующие fault/atomic tests | Реальный аппаратный сбой и Android не проверены |
| rest/balance | Существующие фильтры, базовый fallback, отсутствие обучения без работы; тяга при наличии/отсутствии оснащения; 14/28 дни | После кардио не введён универсальный новый порог; интенсивность не выведена из времени |
| RU/UK/EN | Подготовленные пакеты, ключи/подстановки, dynamic poor reason, controls | Полная независимая семантическая проверка каждого поля и визуальная приёмка остаются открытыми |
| PWA/UI | Native startup/update guards, scope/id, тема и DOM | Не выдавать Node DOM за браузер или устройство |

## Индекс проверок

- `npm run build`: production ES modules, hashes, generated registry/bootstrap, VM adapter.
- `npm test`: актуальный список в tests/run-current.cjs; отчёт tests/results/QA_results.json. Количество групп не равно количеству assertions; часть старых suite не пишет числовой отчёт.
- `tests/duration20.cjs`: 768 комбинаций истории, оборудования, readiness, seeds 0–7, 45/60 и target/strict.
- `tests/progression20.cjs`: 14 сценариев рабочего уровня и возврата.
- `tests/integration20.test.mjs`: 16 native/VM планов, RU/UK/EN, API 0.1.6 шести модулей, отсутствие циклов, PWA identity.
- `tests/balance20.cjs`: 5 групп, в том числе 16 планов доступности тяги, фактические окна и отдых без данных.
- `node tests/compatibility20.cjs /path/to/built-0.1.6`: два направления schema4, actualSets/ID/equipment и reload. Предыдущую версию сначала собрать в отдельной папке.
- `node tests/architecture-baseline.cjs --report`: изменения относительно неизменяемого 0.1.6 baseline; это отчёт, не тест полной эквивалентности после исправления SR-019.
- `node tests/architecture-baseline.cjs` без флага: предназначен для механического этапа 229b3d8, после алгоритмических исправлений ожидает различия. Не переписывать fixture ради PASS.
- `node scripts/architecture-report.mjs`: полный граф, интерфейсы и размеры.
- `node tests/browser.mjs`: отдельный настоящий браузер; PLAYWRIGHT_MODULE/PLAYWRIGHT_EXECUTABLE при необходимости. Пользовательский browser profile не используется.

Изменённые ожидания: patch15 повторяет сниженное назначение после частичного poor вместо снижения до единственного результата; v13-1 ожидает новое имя SwellReps_* при прежнем JSON-протоколе. Первый общий прогон обнаружил пропавшие re-export; они восстановлены, добавлена API-регрессия. Все неудачные запуски отражены в NEXT_RELEASE_RU.md.

## Совместимость бренда

`app: SeaGym`, schema4, seagym_* storage/IndexedDB/lock/cache keys и X-SeaGym-* HTTP headers сохранены для обновления и отката. ID упражнений SG/sg не переименованы. Исторические названия источников упражнений, фикстур и отчётов сохранены как происхождение данных. Старые ENV-параметры принимаются как aliases, новые имеют SWELLREPS_* префикс. Пиктограмма PWA — судно без букв, менять её для переименования не требуется. Исторический standalone generator отключён: прошлые HTML не перезаписываются.

## Локальная проверка и будущий выпуск

Node 22.22.1: `npm ci`, `npm run build`, `npm test`, `npm run preview`. Открыть адрес preview, проверить RU/UK/EN, светлую/тёмную/системную тему, 320–430 px, ±5 с и бассейн. Затем backup → обновление с 0.1.6 на том же origin → активная сессия → offline reload → rollback с сохранённой копией. Проверить отдельно Wake Lock, звук/фон, смену системной темы, влажный экран и реальные два клиента.

Зависимости не добавлены; @netlify/blobs остаётся 11.1.11. Netlify build использует `npm ci && npm run build`, publish=dist и функции из того же source. Статический ZIP не обновляет Functions. Не делать merge/main/production без отдельного указания владельца. При фактическом новом MINOR выполнить RELEASE_CHECKLIST, обновить Drive по прежним IDs и проверить readback/checksums; пока это кандидат, штатная синхронизация Drive не выполнена.
