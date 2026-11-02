# SeaGym 0.0.13 — QA

Дата: 2026-11-02. Release fingerprint: `639b98bfbee041ff`.

Полный прогон: **289/289 PASS**.

| Набор | Результат | Среда |
|---|---:|---|
| legacy/regression-tests.cjs | 26/26 | Node VM with simulated DOM/time/storage |
| legacy/engine-tests.cjs | 27/27 | Node VM with controlled time; synthetic history only |
| legacy/retained-onboard-tests.cjs | 34/34 | Node VM + lxml DOM/event simulation, controlled clock, original onboard export retained separately; no real browser or hardware |
| legacy/retained-release-tests.cjs | 35/35 | Node VM + actual DOM handlers parsed with lxml; controlled clock; not a rendering browser or Android device |
| legacy/stability-tests.cjs | 37/37 | Node VM and lxml DOM/event simulation; controlled clock and mock audio. Not a rendering browser or physical Android. |
| legacy/audit-tests.cjs | 16/16 | Node VM + lxml DOM handlers; isolated storage, quota/conflict injection; no physical browser |
| legacy/v11-tests.cjs | 19/19 | Node VM + lxml simulated DOM and mock audio; not physical Android |
| v12-tests.cjs | 31/31 | Node VM, simulated DOM/time/storage; not browser or physical Android |
| v13-tests.cjs | 23/23 | Node VM / simulated DOM, clocks and storage; not Android or browser rendering |
| web-flows.cjs | 12/12 | Node VM / lxml simulated DOM and clocks; not physical Android |
| native-modules.test.mjs | 7/7 | Actual compiled production native ES module graph and PWA client imported by Node, simulated DOM/registration/storage; not a browser |
| pwa.test.mjs | 22/22 | Service worker production code in Node VM with real Request/Response, simulated CacheStorage and clients; not a browser |

Полный набор подтверждён двумя этапами на неизменном release639b98bfbee041ff: после полного прогона повторно запущены два набора с исправленными ожиданиями и фиксированным seed (engine/retained-release). Изначальные результаты сохранены как QA_before_targeted_reruns.json и *before-targeted.log. См. execution-note.json. Все старые наборы сохранены. Изменены ожидания, которые прямо противоречат новым требованиям: свободное подтверждение отсутствующего инвентаря, отсутствие текущих условий Deck, автоматический Review после последнего Log. Теперь проверяются явное изменение условий и отказ без изменения плана/оборудования. Последовательности Log→Add→Log→Finish→Save и восстановление по-прежнему проверяют конкретные журналы и таймеры.

Матрица замен продолжает проверять все исходные упражнения × зоны × состояния моря × причины. Шаблон сессии одинаковых исходных условий генерируется один раз для каждого контекста, затем копируется; отдельная матрица 864 сочетаний сохраняет проверку самого генератора. Это исключает повторную генерацию одного контекста для каждого источника, не убирая комбинации замен.

Новые проверки v13: единая применимость и отказ прямого обхода, Equipment текущей зоны, явные/устаревшие условия, отсутствие возврата вчерашних разрешений, поддерживаемое движение при Moderate/Rough с опорой, конец плана без Review, редактирование завершённого подхода, продолжение и однократный Save, различия целей и бюджет 81 сочетания целей/зон/энергии/длительности, освоенный рабочий уровень, сохранение/воспроизводимость seed, клавиатурные вкладки и контраст вторичного текста.

Standalone smoke PASS: inline-скрипт из итогового HTML запущен в Node VM. Проверены старт из подходящего Cabin-контекста, плеер,396 записей,schema4,идентификатор сборки и валидация snapshot. Это не Android content://.

Четыре реальных локальных backup проверены для чтения без изменения существующих полей History. Это не импорт в живой профиль и не физический UI round-trip. См. tests/results/user-backup-validation.json.

Production/source audit PASS: локальный нативный граф модулей, детерминированная сборка, отсутствие runtime CDN,396 уникальных ID и все347 записей Master Library, первые100 старых записей упражнений сохранены по полям данных. Исходные HTML/ZIP0.0.12 и0.0.12.1 проверены по прежним SHA256 и сохранены.

Браузерный прогон заблокирован до загрузки приложения: preview server listen EPERM127.0.0.1:4173. Выполнено0 browser checks; физический Android не проверен. Внешний вид, реальный звук, TalkBack, блокировка телефона, установка PWA и Vivaldi content:// требуют Android_Test_Checklist.md. Результаты симуляций не выдаются за физические тесты.

Границы выпуска: без облачной синхронизации/ребрендинга; дубликаты названий не объединены, исторические ID сохранены; шаблонная техника части новых упражнений остаётся задачей. Автоматическое составление плана не является физиологически валидированной моделью тренера. Публикация на Cloudflare/Netlify не выполнялась.

Полный Source_QA ZIP содержит исходники, сборку, тесты и доказательства. Папки docs/baseline-* содержат предыдущие материалы, которые не служат результатами текущего запуска.
