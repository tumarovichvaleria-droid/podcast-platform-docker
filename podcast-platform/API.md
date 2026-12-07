2. Пользователи (/users)
2.1. Получить список всех пользователей
Метод: GET
URL: /users
Доступ: Только администратор (role: admin)
Параметры: Нет
Пример успешного ответа (200 OK):
[
  {
    "id": 1,
    "email": "listener@podcast.com",
    "role": "user",
    "createdAt": "2026-11-05T10:00:00.000Z",
    "updatedAt": "2026-11-05T10:00:00.000Z"
  },
  {
    "id": 2,
    "email": "admin2@podcast.com",
    "role": "admin",
    "createdAt": "2026-11-05T10:05:00.000Z",
    "updatedAt": "2026-11-05T10:05:00.000Z"
  }
]

Возможные ошибки:
401 Unauthorized — Отсутствует или недействителен токен авторизации.
403 Forbidden — Попытка доступа от имени обычного пользователя (role: user).

2.2. Получить пользователя по ID
Метод: GET
URL: /users/:id
Доступ: Только администратор (role: admin)
Параметры пути: id (integer) — Идентификатор пользователя.
Пример успешного ответа (200 OK):

{
  "id": 3,
  "email": "user3@podcast.com",
  "role": "user",
  "createdAt": "2026-11-05T10:15:00.000Z",
  "updatedAt": "2026-11-05T10:15:00.000Z"
}

Возможные ошибки:
401 Unauthorized — Токен не передан или невалиден.
403 Forbidden — Недостаточно прав доступа.
404 Not Found — Пользователь с указанным id не найден (например, /users/9999).

2.3. Создать нового пользователя
Метод: POST
URL: /users
Доступ: Только администратор (role: admin)
Параметры: Нет
Пример тела запроса:

{
  "email": "new_listener@podcast.com",
  "password": "password123",
  "role": "user"
}

Пример успешного ответа (201 Created):
{
  "id": 17,
  "email": "new_listener@podcast.com",
  "role": "user",
  "createdAt": "2026-11-05T11:30:00.000Z",
  "updatedAt": "2026-11-05T11:30:00.000Z"
}

Возможные ошибки:
400 Bad Request — Ошибка валидации.
403 Forbidden — Попытка создания пользователя обычным пользователем (role: user).
409 Conflict — Пользователь с таким email уже существует в системе.

2.4. Полное обновление пользователя
Метод: PUT
URL: /users/:id
Доступ: Только администратор (role: admin)
Параметры пути: id (integer) — Идентификатор пользователя.
Пример тела запроса:

{
  "email": "updated_user@podcast.com",
  "role": "user"
}

Пример успешного ответа (200 OK):
{
  "id": 14,
  "email": "updated_user@podcast.com",
  "role": "user",
  "updatedAt": "2026-11-05T11:35:00.000Z"
}

Возможные ошибки:
400 Bad Request — Не переданы обязательные поля или неверный формат данных.
403 Forbidden — Попытка обновления обычным пользователем (role: user).
404 Not Found — Пользователь с указанным id не найден (например, /users/9999).
409 Conflict — Новый email уже занят другим пользователем.

2.5. Частичное обновление пользователя
Метод: PATCH
URL: /users/:id
Доступ: Только администратор (role: admin)
Параметры пути: id (integer) — Идентификатор пользователя.
Пример тела запроса:

{
  "role": "admin"
}

Пример успешного ответа (200 OK):
{
  "id": 16,
  "email": "listener16@podcast.com",
  "role": "admin",
  "updatedAt": "2026-11-05T11:40:00.000Z"
}

Возможные ошибки:
400 Bad Request — Передано недопустимое значение роли.
403 Forbidden — Недостаточно прав доступа.
404 Not Found — Пользователь не найден.

2.6. Удаление пользователя
Метод: DELETE
URL: /users/:id
Доступ: Только администратор (role: admin)
Параметры пути: id (integer) — Идентификатор пользователя.
Пример успешного ответа (200 OK):

{
  "message": "Пользователь успешно удален"
}


Возможные ошибки:
403 Forbidden — Недостаточно прав доступа.
404 Not Found — Пользователь с указанным id не найден (например, /users/9999).

3. Подкасты (/podcasts)
3.1. Получить список всех подкастов
Метод: GET
URL: /podcasts
Доступ: Публичный
Параметры: Нет
Пример успешного ответа (200 OK):

[
  {
    "id": 1,
    "title": "Техно-утро",
    "description": "Ежедневные новости из мира технологий и разработки",
    "author": "Алексей Смирнов",
    "coverUrl": "https://example.com/images/tech-morning.jpg",
    "createdAt": "2026-11-01T08:00:00.000Z",
    "updatedAt": "2026-11-01T08:00:00.000Z",
    "Episodes": []
  }
]


3.2. Получить подкаст по ID
Метод: GET
URL: /podcasts/:id
Доступ: Публичный
Параметры пути: id (integer) — Идентификатор подкаста.
Пример успешного ответа (200 OK):

{
  "id": 11,
  "title": "DevTalk Pro",
  "description": "Подкаст о веб-разработке",
  "author": "Команда DevTalk",
  "coverUrl": "https://example.com/images/cover.jpg",
  "Episodes": []
}


Возможные ошибки:
404 Not Found — Подкаст с указанным id не найден (например, /podcasts/9999).

3.3. Полное обновление подкаста
Метод: PUT
URL: /podcasts/:id
Доступ: Только администратор (role: admin)
Параметры пути: id (integer) — Идентификатор подкаста.
Пример тела запроса:

{
  "title": "DevTalk Pro (Обновлено)",
  "description": "Обновленное описание подкаста о веб-разработке",
  "author": "Команда DevTalk",
  "coverUrl": "https://example.com/images/new-cover.jpg"
}

Пример успешного ответа (200 OK):
{
  "id": 11,
  "title": "DevTalk Pro (Обновлено)",
  "description": "Обновленное описание подкаста о веб-разработке",
  "author": "Команда DevTalk",
  "coverUrl": "https://example.com/images/new-cover.jpg",
  "updatedAt": "2026-11-05T12:00:00.000Z"
}


Возможные ошибки:
400 Bad Request — Отсутствует обязательное поле.
401 Unauthorized / 403 Forbidden — Нет токена или недостаточно прав.
404 Not Found — Подкаст не найден.

3.4. Частичное обновление подкаста
Метод: PATCH
URL: /podcasts/:id
Доступ: Только администратор (role: admin)
Параметры пути: id (integer) — Идентификатор подкаста.
Пример тела запроса:

{
  "title": "DevTalk Ultimate"
}

Пример успешного ответа (200 OK):
{
  "id": 11,
  "title": "DevTalk Ultimate",
  "description": "Обновленное описание подкаста о веб-разработке",
  "author": "Команда DevTalk",
  "coverUrl": "https://example.com/images/new-cover.jpg",
  "updatedAt": "2026-11-05T12:05:00.000Z"
}

Возможные ошибки:
400 Bad Request — Неверный формат переданных полей.
403 Forbidden — Недостаточно прав доступа.
404 Not Found — Подкаст не найден.

3.5. Удаление подкаста
Метод: DELETE
URL: /podcasts/:id
Доступ: Только администратор (role: admin)
Параметры пути: id (integer) — Идентификатор подкаста.
Пример успешного ответа (200 OK):

{
  "message": "Подкаст успешно удален"
}

Возможные ошибки:
403 Forbidden — Недостаточно прав доступа.
404 Not Found — Подкаст не найден.

4. Эпизоды (/episodes)
4.1. Получить список всех эпизодов
Метод: GET
URL: /episodes
Доступ: Публичный
Параметры: Нет
Пример успешного ответа (200 OK):

[
  {
    "id": 1,
    "title": "Введение в Node.js",
    "podcastName": "DevTalk Pro",
    "durationMinutes": 45,
    "audioUrl": "https://example.com/audio/ep1.mp3",
    "playsCount": 120,
    "description": "Разбираем основы асинхронности",
    "isExplicit": false,
    "podcastId": 11
  }
]

4.2. Получить эпизод по ID
Метод: GET
URL: /episodes/:id
Доступ: Публичный
Параметры пути: id (integer) — Идентификатор эпизода.
Пример успешного ответа (200 OK):

{
  "id": 1,
  "title": "Введение в Node.js",
  "podcastName": "DevTalk Pro",
  "durationMinutes": 45,
  "audioUrl": "https://example.com/audio/ep1.mp3",
  "playsCount": 120,
  "description": "Разбираем основы асинхронности",
  "isExplicit": false,
  "podcastId": 11
}


Возможные ошибки:
404 Not Found — Эпизод не найден.

4.3. Создать новый эпизод
Метод: POST
URL: /episodes
Доступ: Только администратор (role: admin)
Параметры: Нет
Пример тела запроса:

{
  "title": "Разработка на Go",
  "podcastName": "Tech Podcast v2",
  "durationMinutes": 55,
  "audioUrl": "https://example.com1/audio1.mp3",
  "description": "Введение в разработку",
  "isExplicit": false
}

Пример успешного ответа (201 Created):

{
  "id": 20,
  "title": "Разработка на Go",
  "podcastName": "Tech Podcast v2",
  "durationMinutes": 55,
  "audioUrl": "https://example.com1/audio1.mp3",
  "playsCount": 0,
  "description": "Введение в разработку",
  "isExplicit": false,
  "createdAt": "2026-11-05T12:15:00.000Z",
  "updatedAt": "2026-11-05T12:15:00.000Z"
}


Возможные ошибки:
400 Bad Request — Не заполнены обязательные поля или неверный тип данных.
403 Forbidden — Недостаточно прав доступа.

4.4. Полное обновление эпизода
Метод: PUT
URL: /episodes/:id
Доступ: Только администратор (role: admin)
Параметры пути: id (integer) — Идентификатор эпизода.
Пример тела запроса:

{
  "title": "Обновленный выпуск",
  "podcastName": "DevTalk Pro",
  "durationMinutes": 45,
  "audioUrl": "https://example.com/audio/updated.mp3",
  "description": "Новое описание эпизода",
  "isExplicit": false
}

Пример успешного ответа (200 OK):

{
  "id": 1,
  "title": "Обновленный выпуск",
  "podcastName": "DevTalk Pro",
  "durationMinutes": 45,
  "audioUrl": "https://example.com/audio/updated.mp3",
  "description": "Новое описание эпизода",
  "isExplicit": false,
  "updatedAt": "2026-11-05T12:20:00.000Z"
}


Возможные ошибки:
400 Bad Request — Отсутствует обязательное поле или передан неверный тип данных.
403 Forbidden — Недостаточно прав доступа.
404 Not Found — Эпизод не найден.

4.5. Частичное обновление эпизода
Метод: PATCH
URL: /episodes/:id
Доступ: Только администратор (role: admin)
Параметры пути: id (integer) — Идентификатор эпизода.
Пример тела запроса:

{
  "playsCount": 150
}

Пример успешного ответа (200 OK):

{
  "id": 1,
  "title": "Обновленный выпуск",
  "playsCount": 150,
  "updatedAt": "2026-11-05T12:25:00.000Z"
}

Возможные ошибки:
400 Bad Request — Неверный формат поля.
403 Forbidden — Недостаточно прав доступа.
404 Not Found — Эпизод не найден.

4.6. Удаление эпизода
Метод: DELETE
URL: /episodes/:id
Доступ: Только администратор (role: admin)
Параметры пути: id (integer) — Идентификатор эпизода.
Пример успешного ответа (200 OK):

{
  "message": "Эпизод успешно удален"
}

Возможные ошибки:
403 Forbidden — Недостаточно прав доступа.
404 Not Found — Эпизод с указанным id не найден.

5. Подписки (/subscriptions)
5.1. Получить список подписок текущего пользователя
Метод: GET
URL: /subscriptions
Доступ: Авторизованный пользователь (Bearer Token)
Параметры: Нет
Пример успешного ответа (200 OK):

[
  {
    "id": 1,
    "userId": 1,
    "podcastId": 4,
    "subscribedAt": "2026-11-05T10:30:00.000Z",
    "Podcast": {
      "id": 4,
      "title": "IT News",
      "author": "Редакция IT"
    }
  }
]

Возможные ошибки:
401 Unauthorized — Пользователь не авторизован.

5.2. Оформить подписку на подкаст
Метод: POST
URL: /subscriptions
Доступ: Авторизованный пользователь (Bearer Token)
Параметры: Нет
Пример тела запроса:

{
  "podcastId": 4
}

Пример успешного ответа (201 Created):

{
  "id": 6,
  "userId": 1,
  "podcastId": 4,
  "subscribedAt": "2026-11-05T12:30:00.000Z",
  "createdAt": "2026-11-05T12:30:00.000Z",
  "updatedAt": "2026-11-05T12:30:00.000Z"
}

Возможные ошибки:
400 Bad Request — Поле отсутствует или имеет неверный тип данных.
401 Unauthorized — Пользователь не авторизован.
404 Not Found — Подкаст с указанным podcastId не существует.
409 Conflict — Текущий пользователь уже подписан на данный подкаст.

5.3. Полное обновление подписки
Метод: PUT
URL: /subscriptions/:id
Доступ: Авторизованный пользователь (Bearer Token)
Параметры пути: id (integer) — Идентификатор подписки.
Пример тела запроса:

{
  "podcastId": 2
}

Пример успешного ответа (200 OK):

{
  "id": 1,
  "userId": 1,
  "podcastId": 2,
  "updatedAt": "2026-11-05T12:35:00.000Z"
}

Возможные ошибки:
400 Bad Request — Неверный формат podcastId.
404 Not Found — Подписка или целевой подкаст не найдены.

5.4. Частичное обновление подписки
Метод: PATCH
URL: /subscriptions/:id
Доступ: Авторизованный пользователь (Bearer Token)
Параметры пути: id (integer) — Идентификатор подписки.
Пример тела запроса:

{
  "podcastId": 3
}

Пример успешного ответа (200 OK):

{
  "id": 5,
  "userId": 1,
  "podcastId": 3,
  "updatedAt": "2026-11-05T12:40:00.000Z"
}

Возможные ошибки:
400 Bad Request — Неверный формат данных.
404 Not Found — Подписка или подкаст не найдены.

5.5. Удаление подписки (Отписка)
Метод: DELETE
URL: /subscriptions/:id
Доступ: Авторизованный пользователь (Bearer Token)
Параметры пути: id (integer) — Идентификатор подписки.
Пример успешного ответа (200 OK):

{
  "message": "Подписка успешно удалена"
}

Возможные ошибки:
401 Unauthorized — Пользователь не авторизован.
404 Not Found — Подписка с указанным id не найдена.