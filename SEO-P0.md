# Learn Word · запуск SEO и аналитики

## Действия владельца

1. Откройте https://search.google.com/search-console/ и проверьте список ресурсов. Если нет доменного ресурса learnword.online, добавьте его без протокола и www. Выберите подтверждение через DNS TXT. В REG.RU откройте управление зоной learnword.online и добавьте отдельную запись TXT для @ со значением google-site-verification=… из Google. Сохраните существующие SPF и записи Яндекса. После обновления DNS нажмите «Подтвердить». Оставьте запись в зоне.
2. В https://webmaster.yandex.ru/ проверьте права на https://learnword.online/. В DNS уже есть yandex-verification. Если кабинет требует другой код, добавьте его отдельной TXT-записью по инструкции кабинета.
3. В обоих кабинетах проверьте карту https://learnword.online/sitemap.xml и отправьте её, если отсутствует. После релиза проверьте главную и /about через проверку URL Google и переобход страниц Яндекса.
4. Откройте https://metrika.yandex.ru/ и выберите счётчик 109403787. В «Цели» проверьте JavaScript-события с точным совпадением идентификаторов. Создайте только отсутствующие цели. Основная цель REGISTER_SUCCESS означает успешный ответ регистрации до подтверждения почты. Дополнительные цели AI_CARDS_GENERATED и REVIEW_FINISHED отражают использование продукта. Для просмотра формы используйте страницу /register.
5. До релиза выгрузите последние 28 полных дней, если есть история. Сохраните показы, клики, CTR и позиции по запросам и страницам. В Метрике выделите переходы из поисковых систем и сохраните визиты, целевые визиты REGISTER_SUCCESS и их долю. Отметьте дату смены учёта просмотров. Сравните с 28 полными днями после релиза. Если история недоступна, начните с первого полного периода.

## Выпуск

Собирайте через npm run build в lw-app или штатный Dockerfile. Прямой ng build пропускает postbuild. Публикуйте HTML и nginx.conf вместе. При добавлении маршрутов синхронизируйте app.routes.ts, nginx.conf и scripts/check-seo.sh. Для новых индексируемых страниц также обновите pages.json, seo.service.ts, scripts/seo.mjs и sitemap.xml. Текст страниц пока рендерит Angular.

## Внешний Nginx и www

21 декабря 2026 года на внешнем Nginx настроены отдельные HTTP и HTTPS блоки www.learnword.online. Оба возвращают 301 на https://learnword.online$request_uri. Для HTTP оставлено исключение /.well-known/acme-challenge/ с корнем /var/www/lw-acme. При восстановлении сервера создайте этот каталог до продления сертификата.

Сертификат www отдельный, путь /etc/letsencrypt/live/www.learnword.online/. Продлением управляет certbot.timer с webroot и командой nginx -t && systemctl reload nginx. Для проверки используйте sudo certbot renew --cert-name www.learnword.online --dry-run. После восстановления проверьте curl -I 'https://www.learnword.online/about?utm_source=test' и сохранение пути и параметров в Location.

## Контроль после выпуска

- Проверьте / и /about в исходном HTML. Должны быть разные title и собственные canonical. /login должен вернуть 200 с noindex, неизвестный путь — 404.
- В браузере без блокировщика проверьте по одному просмотру на /, /about, /register и одно событие REGISTER_SUCCESS при успешной тестовой регистрации. Сверьте с отчётом Метрики. Ошибка регистрации не должна давать цель.
- Просмотры зависят от JavaScript и успешной навигации Angular. На localhost, /confirm и /reset-password счётчик не запускается при прямом входе. Для проверки очереди без отправки данных выполните node scripts/check-analytics.cjs из lw-app.
