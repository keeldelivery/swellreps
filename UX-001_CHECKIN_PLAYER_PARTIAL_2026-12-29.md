# UX-001 — Предварительный UI/UX-аудит (частичный)

Дата: 2026-12-29
Версия: SwellReps 0.2.0, main 22e1c93c8b7b940fdf6f4d46491d24206b66f9da (проверено перед записью; build не проверялся)
Роль: аудитор UI/UX по исходному коду. Код не менялся. Решения за Codex и владельцем.
Нумерация UX-NNN независима от SR-NNN. На момент записи в review-log файлов UX-* не было; это первый.

## Что прочитано и что НЕ прочитано

- Прочитано: примерно 25 КБ из 115 272 Б src/ui/index.js (~22%), от начала файла до начала renderExerciseDetail (ответ коннектора GitHub обрезан, получено искажённо/не целиком). Попытка получить файл через raw.githubusercontent не удалась.
- В прочитанную часть вошли: импорты, topbar, bottomNav, renderOnboarding, bindOnboarding, go, render, choiceField, energyChip, renderCheckin, renderGymProfile, renderPlayer, начало renderExerciseDetail.
- НЕ прочитано: остальные ~78% index.js (renderSet, exerciseClock, renderRestModal, renderSummary, renderHistory, renderProfile, renderAddExercise, renderReplacementSheet, bindEvents и обработчики log-set, finish-session, skip-exercise, exit-player, confirm-gym, discard-session и др.).
- НЕ прочитано: format.js, presentation.js, inventory.js, pool.js, body-metrics.js, muscle-map.js, server-export.js, refresh.js, CSS, core/i18n.js.
- Запусков ([ЗАПУСК]) нет. Размеры целей нажатия, контраст, поведение при качке не оценивались.
- Критический путь «чекин → старт → подход (с таймером и без) → отдых → завершение → история» НЕ пройден; число нажатий не посчитано. Карта экранов частичная.

## Частичная карта

- Маршруты (render): checkin, gymProfile, player, exerciseDetail, summary, history, profile.
- Нижняя навигация: Check-in, History, Profile; скрыта на player, exerciseDetail, summary, gymProfile.
- Поток входа: онбординг → finish-onboarding → gymProfile → confirm-gym (обработчик не читан) → чекин → generate-workout → плеер.
- Модалки: storageConflict, addDialog, replacementDialog, restModal, inventoryEditor, serverExport.

## Находки (по убыванию серьёзности)

### UX-001-01 — средняя — [КОД]
Место: index.js, render(). Нижняя навигация не inert под модалкой storageConflict.
Пользователь: под диалогом конфликта хранилища нижние кнопки остаются нажимаемыми.
Проблема: main и .topbar получают inert при любой модалке, .bottomnav только при serverExportOpen.
Вариант: ставить inert на bottomnav по modalActive.

### UX-001-02 — средняя — [КОД] + [ГИПОТЕЗА]
Место: renderPlayer (ветка !flatSequence(s).length) и renderCheckin.
Пользователь: «No suitable exercises for these conditions.» и кнопка Back без подсказки, что менять. В чекине при state.session кнопка генерации отключена, «Discard unfinished workout» спрятана в details «Workout options».
Проблема: если пустая сессия остаётся в state.session, выйти можно только через скрытую кнопку. Создаётся ли такая сессия — не проверено.
Вариант: в пустом состоянии объяснить причину и дать «Изменить условия» и «Отменить».

### UX-001-03 — средняя — [КОД]
Место: renderPlayer, data-action=exit-player.
Пользователь: кнопка «✕» с aria-label «Save and leave workout».
Проблема: символ ✕ читается как «закрыть/отменить», подпись говорит «сохранить».
Вариант: текстовая подпись («Выйти») или другая иконка.

### UX-001-04 — средняя — [КОД]
Место: renderPlayer, .exercise-actions.
Пользователь: «⇄» (замена) и иконка «пропустить» стоят рядом, без видимого текста.
Проблема: при качке риск нажать не ту. Есть ли подтверждение/undo у skip-exercise — не проверено (обработчик не читан).
Вариант: видимые подписи, разнести кнопки, undo или подтверждение для пропуска.

### UX-001-05 — средняя — [КОД]
Место: renderCheckin (Generate при pool и сильном волнении), renderPlayer (add-set при 20 подходах; replace-exercise при 0 оставшихся подходов).
Пользователь: серая кнопка без объяснения. Есть ли пояснение в poolOptionsHTML — не читан.
Вариант: короткая строка-причина под кнопкой.

### UX-001-06 — средняя — [КОД]
Место: начало render(): если state.notice начинается с «Unfinished workout discarded.», он обнуляется до вывода.
Пользователь: возможно, не видит подтверждения сброса. Где уведомление ставится — не проверено.
Вариант: очищать после показа, а не до.

### UX-001-07 — средняя — [КОД] + [ГИПОТЕЗА]
Место: renderGymProfile.
Пользователь: две кнопки — «Save weight catalogue» и «Save & Continue →».
Проблема: сохраняет ли «Save & Continue» несохранённый черновик весов (скрытые db-weights, bar-weights, plates), видно только из confirm-gym (не читан). Если нет — правка весов теряется без предупреждения.
Вариант: сохранять черновик при продолжении или предупреждать.

### UX-001-08 — низкая–средняя — [КОД]
Место: renderCheckin, details#readiness-options.
Пользователь: переключатель «Session type» (Cabin Core) спрятан в свёрнутом «Workout options & readiness» вместе с Soreness, Duration preference, Recent rest.
Проблема: выбор меняет доступные зоны и длительности на основном экране, но неочевиден.
Вариант: вынести переключатель или показывать выбранное в заголовке блока.

### UX-001-09 — низкая — [КОД]
Место: renderCheckin. «Duration» (минуты) и «Duration preference» («Target (approx.)» / «Strict limit») звучат почти одинаково.
Вариант: переименовать второе, например «Режим лимита».

### UX-001-10 — низкая — [КОД]
Место: renderCheckin vs renderGymProfile. «Deck» и «Deck (at sea)»; «Cabin/Bridge» маппится на cabin, bridge приводится к cabin.
Вариант: единые подписи.

### UX-001-11 — низкая–средняя — [КОД]
Место: render(), bindOnboarding, чипы чекина.
Проблема: каждый клик по чипу пересобирает app.innerHTML; фокус восстанавливается только по id, у чипов id нет. Для клавиатуры и скринридера фокус сбрасывается после каждого выбора.
Вариант: восстанавливать фокус по data-chip-value внутри группы.

### UX-001-12 — низкая — [КОД] + [ГИПОТЕЗА]
Место: renderOnboarding, renderCheckin, renderGymProfile, renderPlayer.
Проблема: многие тексты и aria-label заданы в разметке только по-английски («Pain today», «Add Set», «Log set N», «Finish workout», «Open profile and settings», «Close», «Replace Exercise», «Skip Exercise», «Export JSON now»). Покрывает ли localizeUI/translateText атрибуты aria-label и title — не проверено (core/i18n.js не читан). Экраны ошибок через poolCopy имеют EN/UK/RU.
Вариант: проверить покрытие перевода.

### UX-001-13 — низкая — [КОД]
Место: render(), экран «Reset interrupted» использует нативный confirm().
Проблема: стиль отличается от остальных подтверждений.
Вариант: диалог приложения.

## Для техаудитора

1. Известный пункт «Pain today» (SR-024) подтверждён чтением renderCheckin: поле выводится только при c.painToday, включить его на самом экране нельзя.
2. Поля «ограничения по здоровью» в прочитанном тексте нет, хотя healthRestrictionPresent импортируется из engine/rules.js. Где пользователь задаёт ограничение?

## Известные пункты, не проверенные в этом отчёте

- Сброс зоны на deck и моря на calm после сохранения.
- Остаточное «Plan exceeds the preferred duration…» в истории (SR-025).
- Идентификаторы target-N / actual-N в renderSet (SR-023, SR-024).

## Следующий шаг

Получить остальные ~78% src/ui/index.js (или запуск от владельца), затем дописать карту, критический путь с числом нажатий и выпустить UX-002.
