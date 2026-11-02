# SeaGym 0.0.13

Готовая статическая офлайн-PWA. Для Cloudflare Pages Direct Upload используйте SeaGym_v0.0.13_Cloudflare.zip (index.html в корне). SeaGym_v0.0.13_Netlify.zip содержит те же файлы. Исходники и тесты — в Source_QA.zip. Для Android Vivaldi content:// предназначен отдельный SeaGym_v0.0.13.html.

Перед переносом на новый домен экспортируйте JSON backup на старом сайте. На новом импортируйте, проверьте историю и текущую тренировку. Локальные данные между адресами автоматически не переносятся. Старый сайт и релизы оставьте для отката.

Команды: npm ci; npm run build; npm test; npm run build:standalone; npm run test:standalone. Требуются Node 22+ и Python 3 с lxml. Во время работы приложения внешние библиотеки, облачная база и интернет для генератора не нужны.

См. Release_Notes.md, QA_Report.md, Android_Test_Checklist.md и Hosting_Guide.md. Сохранены core/engine/exercises/sessions/storage/ui/tests. Это продолжение исходного кода, а не переписывание с нуля.
