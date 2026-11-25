# QA0.0.19 —24ноября2026

Build `105f06866cf5c2e7`. **263/263 current regression groups PASS**. Полныймашиночитаемыйотчётtests/results/QA_results.json;все15suite-процессовзавершилисьуспешно. Новыеv19native19/19,serverhandler13/13. СинтаксисобоихсерверныхмодулейпроверенNode. Reproduciblebuild/модульныйграф/manifest/offlineshell/sourceauditвключеныврегресс.

## Среды и ограничения

- Nativeproduction-модулиссимулированнымиDOM,часами,localStorage,audio/network/PWA. Проверки263—НЕ263тренировки иНЕфизическиеAndroidтесты.
- ОбработчикNetlify:настоящиеRequest/Response/crypto,подставноеobjectstore. Провереныauthразделениеwrite/read,401/403/413/415/503,потоковыйлимит,байтоваясохранность,immutableповторы,previewизоляция. SDKзафиксированlock-файлом;реальнаяплатформа/секреты/Functionsdeployне проверялись.
- РеальныйIABChromium,синтетическийпрофильнаизолированномlocalhost:320/390px,EN→RU,профиль,22pxгалки,52pxтаймер/кнопкинаоднойлинии,планбассейна,picker/footer,логподхода→rest→finish→перезапуск→History,удаление+Undo,обновлениеwaitingPWAссохранениемистории,карта,добровольныйexportmodal,ShiftTab/Escape/возвратфокуса. Финальный105fскриптподтверждёнвDOM;Closeпереведён;подложкане активнавмодалке. Этоцелеваяручнаяпроверка,неполнаяматрицавсехэкранов/языков. Evidence:docs/evidence/v0.0.19-browser-qa.json, screenshots/v19/.
- Промежуточнаянеупакованная81cee12сборкаимеланевернуюpooldurationFit,чтоувиделиреальнымreload. Исправленодофинала;nativevalidationиточноеbrowserreloadна4e+прошли. ИсториявладельцавбраузереНЕиспользовалась.
- ФизическийAndroid/Vivaldi,screenoffaudio,реальныйбассейн,качка,реальныетестеры,живойNetlifyserver—**NOT RUN**.

## Сохранность

347masterrows,старые406IDсохранены,7новыхpoolID,413unique. master-data.js/catalog.jsнеизменныот0.0.18. Защищённыепервые100legacyзаписей/sourceauditпройдены. Schema4сoptionaldeletedWorkoutIds. Тестывалидируютстарыеbackups,не меняяоригиналы,а такжеводныесессии/таймеры. Удалённыезаписине возвращаютсяизстарыхjournals;полный/частичныйstoragefailureоткатываетизменение;активнаясессияне удаляетсячерезhistorymenu.

Историческиетестыадаптированытолькоподновуюверсию,разрешённыйPoolидобавочныйcount413;drypickerостаётся406. Старыеоригинальныетестысохраненывsource0.0.18,обоснование—docs/evidence/v0.0.19-test-adaptations.json. Новыебизнес-проверкидобавлены,а не замененыподсчётомCSSправил.

## Воспроизведение

Node22+: `npm run build` → `npm test`. Дляэтихкомандне нуженинтернетилиnpmci. ДляреальногоFunctionsdeployнуженnpmciсерверногоSDK. ПредварительнозаписанныйQAне заменяетповторныйпрогонсвоеймашине.

NetlifyZIP42статическихфайла,index.htmlвкорне,CRC/SHAпроверены. SourceQAсодержитмодульныеисходники,серверныйкод,lock,тесты/evidence. Прежние0.0.18ZIP/sourceсохранены. РазвёртываниеGitHub/Netlifyне выполнено;памятьвыпускаимеетотдельнуюквитанциюDrive.
