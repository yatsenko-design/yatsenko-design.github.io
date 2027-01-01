# Сайт Oleksandr Yatsenko

Статический сайт без зависимостей. GitHub Pages раздаёт готовую папку `docs/`.

## Как менять

1. Поправить текст в `content/`, страницы в `build.mjs` или стили в `docs/assets/style.css`.
2. Выполнить `node build.mjs` (нужен Node 20.11 или новее). Страницы в `docs/` пересоберутся.
3. Закоммитить и отправить изменения. HTML в `docs/` руками не править: сборка его перезапишет. Папку `docs/assets/` сборка не трогает.

| Файл | Что внутри |
| --- | --- |
| `content/site.json` | имя, почта, ссылки, адрес сайта |
| `content/cases.json` | четыре кейса; `**текст**` выделяет белым |
| `content/about.json` | о себе, опыт, списки услуг |
| `content/results.json`, `testimonials.json`, `faq.json` | цифры, отзывы, вопросы |
| `build.mjs` | короткие тексты и разметка страниц |
| `docs/assets/` | стили, скрипт, шрифты, логотипы, картинки WebP |
| `content/images.json` | размеры картинок |

## Адрес сайта

В `content/site.json`:

- `url`: полный адрес, например `https://name.github.io`. С ним появляются превью для соцсетей, canonical и `sitemap.xml`.
- `basePath`: `/` для `name.github.io` и своего домена. Для репозитория с другим именем `/имя-репозитория/`, иначе на странице 404 не загрузятся стили.

## Публикация

GitHub → репозиторий → Settings → Pages → Deploy from a branch → `main`, папка `/docs`.

Шрифты Space Grotesk и Roboto Mono распространяются по лицензии OFL, тексты лицензий в `docs/assets/fonts/`.
