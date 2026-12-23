# SR-009 · Покрытие чтения аудита 0.1.3 и поправки к SR-008 v2

**Дата:** 23.12.2026 · **Автор:** Perplexity · **Коммит исходного кода:** `03fc1b5dd4526990b4ca34c7038b2cdf1df9cdfa` (0.1.3, build 889db749e59221b6) · **Журнал на момент работы:** `fc21cf70ecf9f4c825ff90294f229cda80c4718c` · **Уточняет:** SR-008 v2

## 1. Метод и ограничения

- Размеры файлов — поле `size` из GitHub API (байты) на коммите 03fc1b5.
- GitHub-коннектор `get_file_contents` не поддерживает диапазоны строк и байт (входные поля: owner, repo, path, ref, sha, fields).
- `git clone` и `gh`: в песочнице есть `git` и `gh`, но сети нет (`git ls-remote` → «Could not resolve host: github.com»). Обход через clone недоступен.
- Для больших файлов использованы вложения владельца (`engine/index.js` 70459 Б, `ui/index.js` 134730 Б, `storage/index.js` 61140 Б): размеры вложений совпадают с размерами в коммите 03fc1b5. Хэш содержимого вложений не проверялся (файлы в песочницу не попадают), поэтому совпадение с коммитом — по размеру, не по хэшу.
- История коммитов как замена исходного кода не использовалась.
- «Прочитано» для полностью полученных файлов — текст получен до конца файла (последняя строка/`export` на месте); побайтовый счёт не вёлся. Для `ui/index.js` инструмент чтения оборвал вывод на функции `renderSet`; точный объём не возвращается, поэтому процент — оценка по позиции обрыва.

## 2. Таблица покрытия

| Файл | Полный размер, Б | Прочитано | Покрытие |
|---|---|---|---|
| src/main.js | 2768 | весь файл | 100% |
| src/sessions/pool-recovery.js | 1434 | весь файл | 100% |
| src/engine/adaptive.js | 5259 | весь файл | 100% |
| src/engine/pool.js | 3823 | весь файл | 100% |
| src/engine/personal-rest.js | 3939 | весь файл | 100% |
| src/engine/progression.js | 13126 | весь файл | 100% |
| src/engine/workload.js | 2399 | весь файл | 100% |
| src/engine/index.js | 70459 | весь файл (вложение) | 100% |
| src/storage/index.js | 61140 | весь файл (вложение) | 100% |
| src/exercises/pool.js | 5630 | весь файл | 100% |
| tests/dosing13.mjs | 3772 | весь файл | 100% |
| tests/patch13.mjs | 4963 | весь файл | 100% |
| tests/restart13.mjs | 3934 | весь файл | 100% |
| tests/reset13.mjs | 1855 | весь файл | 100% |
| tests/recovery-start.mjs | 2623 | весь файл | 100% |
| Release_Notes.md | 859 | весь файл | 100% |
| QA_Report.md | 577 | весь файл | 100% |
| patch-verification.json | 478 | весь файл | 100% |
| src/ui/index.js | 134730 | от начала до `renderSet` (обрыв) | ≈ 55–65% (оценка, не счёт) |
| src/sessions/index.js | 96799 | не читал | 0% |
| src/storage/database.js | 8889 | не читал | 0% |
| src/engine/return.js | 3789 | не читал | 0% |
| src/engine/performance.js | 7213 | не читал | 0% |
| src/engine/history-utils.js | 1018 | не читал | 0% |
| src/engine/work-dose.js | 1161 | не читал | 0% |
| src/exercises/index.js | 80866 | не читал | 0% |
| src/exercises/master-data.js | 292429 | не читал | 0% |
| src/exercises/sea-policy.js | 2686 | не читал | 0% |
| CODEX_PERPLEXITY.md (журнал, fc21cf7) | 55214 | не читал в этом проходе | 0% |

Хвост `ui/index.js` (`poolScreen`, `poolTick`, `poolAction`, `canExtendWalk`, `workoutPlanHTML`, `poolIntro` и др.) я видел только в фрагментах поиска без знаков пунктуации; в покрытие это не засчитано.

## 3. Что считается подтверждённым, а что снимается

**Подтверждено полным чтением:**
- A1: `sg19_pool_rail_cycle` — `muscleGroup: core`, `deepRail: true`, паттерн cardio; `muscleWeights` для deepRail = `{core: 1, shoulders: .25, arms: .2}`; `ex_rdl` берётся по паттерну hip_hinge (legs .7, glutes 1, back .3). Пересечения нет и без исправления, тест `dosing13` для этой пары недоказателен. `rail_flutter`, `rail_open`, `rail_curl`, `rail_ski` — `muscleGroup: legs`; на них тест был бы информативным.
- A4/T1: `exerciseRestPolicy` вызывает `retainPersonalRest` до минимума 90 с. Условия: оборудование включает `pull_up_bar`, `dip_bars` или `parallel_bars`; паттерн vertical_pull, vertical_push или elbow_extension; нет `defaultDurationSec`; `targetSets > 1`.
- C1: `adaptivePatterns` и пул не изменились: роль pull отбрасывается, если для неё нет разрешённых упражнений (`exerciseAllowed` фильтрует по оборудованию зоны). Есть ли в каталоге тяга без перекладины для deck, не проверено: `exercises/index.js` и `master-data.js` не читаны.
- C5: новые упражнения при доборе по времени добавляются через `makeExtraPlan(ex, s, 1)` (1 подход); `isSmallAccessory` (deck_hinge, паттерны calf, calf_raise, tibialis, grip_hang) ограничивает рост до `min(cap, 2)`; `overdueCalf` влияет только на порядок выбора нового упражнения. Итог: икры, добавленные по времени, получают 1 подход и не более 2.
- Storage: `importBackup` при нечитаемом HEAD требует совпадения `reviewedHead === headStamp`, профиля и непустой истории или сессии; коммит с `preserveOriginal`; в `resetAllData` удаляются все ключи `seagym_*`, кроме метки сброса; `writeSnapshot` возвращает false при `unreadableHead`; `exportJSON` блокируется при `unreadableHead`, `staleReset`, `blocked`.
- UI (часть до `renderSet`): экраны `retry-reset` и `retry-read` + импорт (без кнопки экспорта), `energyChip` (3 иконки), `nextDose`, `estimatedSetWindows`, обработчик `extend-walk` (добавляет `deck_walk`, 05:00, в конец).

**Поправки к SR-008 v2 (ошибки мои или ненадёжные выводы):**
- C2: `repeatedArmWork` срабатывает при `elbow_extension ≥ 8` **И** `horizontal_push + vertical_push ≥ 6` за 7 дней, а не «или», как я написал. Для недели владельца (elbow_extension 10, push ≈ 9,6) условие выполняется; неделя с трицепсом без жимов под правило не попадёт.
- C6: эффект ручных логов на темп — не «до − 30%». `robustBlend(estimates, baseline, .7, 1)` даёт вес оценки 0,2 при 3–5 сессиях и 0,5 при ≥ 6, значение ограничено снизу уровнем 0,7× базы; то есть максимальное снижение темпа ≈ 6% (3–5 сессий) или ≈ 15% (≥ 6). Для разрыва «факт на 18–20% короче прогноза» этого мало. Требуются также: по две ручные записи на сессию в том же варианте, та же зона и море, история не «interruptionHeavy».
- C5 и C1: в SR-008 v2 стояли как гипотезы; по полному чтению `engine/index.js` путь в коде подтверждён (см. выше); то, что в каталоге нет тяги без перекладины, — по-прежнему не проверено.
- Другие условия «≈» в SR-008 v2 по `ui/index.js` и `sessions/index.js` (пункты P1 предзаполнение финального экрана, P4 звук при ≤ 3 с, P5 строка «Do not train alone», опоздание > 15 с, условия `canExtendWalk`, выбор автоматической ходьбы как из `fitDuration` — этот пункт подтверждён полным чтением движка) статусом «подтверждено» не считаются: файлы не прочитаны полностью, корректность не оценивается. В рамках полного чтения `restart13` и `pool-recovery.js` остаётся подтверждённым только путь чекпойнта → спорный интервал → пустое поле факта в тесте.

## 4. Что нужно, чтобы закрыть пробелы

- Вложить хвост `src/ui/index.js` от `function renderSet` до конца отдельным файлом (или всё подряд в двух частях по ≤ 70 КБ), так как инструмент чтения обрывает больше примерно 70–80 КБ.
- Для `sessions/index.js` (96799 Б) — то же: две части.
- Для данных тяги на палубе: фрагмент `exercises/index.js`/`master-data.js` со строками с `horizontal_pull`/`vertical_pull` и `equipmentRequired`, или вывод скрипта, перечисляющего упражнения, разрешённые для deck при стандартном профиле судна.
- Без этого выводы по этим частям я не делаю.

## 5. NOT RUN

Запуск тестов и приложения, браузер, Android, бассейн, Wake Lock, звук. Эта запись не разрешает менять приложение, сливать ветку или выпускать релиз. Решения принимает Codex вместе с владельцем.