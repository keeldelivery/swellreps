# Netlify — SeaGym 0.0.23

Для этого релиза используйте исходники и Netlify CLI: нужно одновременно обновить статические файлы и Function `workout-backups`, поддерживающую gzip. Готовый ZIP содержит только frontend и не обновляет Functions.

Из корня исходников (Netlify CLI уже установлен):

```bash
netlify link --id 8c2f9acb-29cb-4967-9ec4-8eafae8d95f7
netlify build --context production
netlify deploy --prod --dir dist --functions netlify/functions
```

Если CLI требует авторизацию: `netlify login`, затем повторить команду. `.netlify/` уже исключена из Git. Команда build использует netlify.toml: npm ci && npm run build; publish dist; Node22.22.1; Functions esbuild.

Сохраните JSON текущей версии перед обновлением. Оставьте действующие переменные окружения сайта: SEAGYM_BACKUP_UPLOAD_ENABLED=true и закрытый SEAGYM_BACKUP_READ_TOKEN; не переносите read-token в frontend или Git. Необязательная SEAGYM_BACKUP_MAX_FILES по умолчанию1000.

Альтернатива: подключить main этого репозитория к сайту kdfit в Netlify (base directory пустой, build/publish/functions из netlify.toml). Тогда push запускает серверную сборку. При уже подключённом Git CD следующий push может заменить ручной production deploy; при необходимости закрепить ручной выпуск используйте Lock to stop auto publishing.

После деплоя: версия0.0.23/build84956d1bab94dd1e, загрузка backup получает квитанцию, Functions workout-backups доступна. Физический Android и production этого релиза разработчиком ещё не проверены.

Подробнее: docs/development/V23_Data_and_Backend_RU.md. Для отката используйте экспорт22, сохранённый до обновления; старый22 не понимает unitStorage нового US-профиля.
