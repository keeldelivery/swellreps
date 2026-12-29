# Netlify — SwellReps 0.2.1

Перед обновлением сохраните JSON. Внутреннее хранилище0.1.0 изменено; старая страница поверх него не является безопасным откатом.

Предпочтительный путь — GitCD из проверенного исходника: build `npm ci && npm run build`, publish `dist`, Functions `netlify/functions`, Node22 (см.netlify.toml). Push в подключённую main запустит деплой автоматически. Выпуск разрешён владельцем 29.12.2026; результат деплоя фиксируется отдельно.

ZIP содержит только содержимое dist с index.html в корне. Drop ZIP обновляет frontend, но не Functions. Для полного релиза нужен исходник через GitCD или NetlifyCLI.

Существующие READ/UPLOAD-настройки сохранить. Для отдельного права удаления добавлена переменная `SEAGYM_BACKUP_DELETE_TOKEN` (scope Functions), минимум32символа, отличная от READ/UPLOAD. Она не нужна для обычной загрузки; без неё удаление закрыто503. Не помещать токены в frontend/Git/Drive. После изменения environment требуется redeploy.

Подробнее: docs/development/V1_Data_and_Backend_RU.md. Физический Android и production нового релиза пока не проверены.
