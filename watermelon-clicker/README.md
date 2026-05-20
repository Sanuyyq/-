# 🍉 Арбузный Кликер — мультиплеер

Простой кликер на Node.js + Socket.IO. Все игроки в реальном времени видят:
- общее количество онлайн-игроков,
- глобальный счётчик кликов,
- топ-10 лидеров.

## Локальный запуск

```bash
npm install
npm start
```

Открой http://localhost:3000

Управление: клик мышью по арбузу или пробел.

## Деплой

Проект готов к деплою на любую Node.js-платформу. Сервер слушает порт из `process.env.PORT` (стандарт для всех PaaS).

### Render.com (бесплатно, рекомендую)

1. Залей проект в публичный GitHub-репозиторий.
2. На https://render.com → **New +** → **Web Service** → подключи репо.
3. Настройки:
   - **Environment**: Node
   - **Build command**: `npm install`
   - **Start command**: `npm start`
   - **Instance Type**: Free
4. Готово. Render сам подтянет порт и выдаст публичный URL.

> Примечание: на free-плане Render инстанс засыпает после 15 минут простоя — первый запрос будет дольше.

### Railway.app

1. https://railway.app → **New Project** → **Deploy from GitHub repo**.
2. Railway сам определит Node, выполнит `npm install` и `npm start`.

### Fly.io

```bash
fly launch          # выбери Node, без БД
fly deploy
```

### Локально с публичным URL (для теста с друзьями)

```bash
npx localtunnel --port 3000
# или
ngrok http 3000
```

## Технологии

- Express 4
- Socket.IO 4
- Vanilla JS на фронте, без сборщиков

## Структура

```
watermelon-clicker/
├── server.js          # Express + Socket.IO сервер
├── package.json
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
└── README.md
```
