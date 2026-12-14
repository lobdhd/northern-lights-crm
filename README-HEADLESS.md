# Northern Lights: авторизация ADMIN на сервере без X Server

Это дополнение к уже установленным Playwright-тестам. Оно не меняет код frontend/backend.

## Запуск

На сервере, в корне frontend-проекта:

```bash
cd /www/wwwroot/northern-lights-crm
curl -I http://127.0.0.1:4002/login
node scripts/e2e-login.mjs
```

Ввести пароль администратора и после появления сообщения о MFA — текущий 6-значный код Google Authenticator. Введённые символы не отображаются.

При успехе скрипт создаст `tests/e2e/.auth/admin.json` (в ней находится действующая HttpOnly-cookie; не публикуйте файл), затем можно запустить:

```bash
npx playwright test --project=admin
```

Отчёт: `npx playwright show-report`, либо передайте HTML-отчёт на ноутбук. `--headed` на SSH-сервере без X Server не используйте.

В случае ошибки подключения проверьте, что frontend Vite работает на `127.0.0.1:4002` и его прокси `/api` направлен в backend на `127.0.0.1:4001`.

При необходимости укажите иной URL:

```bash
E2E_BASE_URL=http://127.0.0.1:4002 node scripts/e2e-login.mjs
```

Не запускайте `admin-write` на рабочей базе данных.
