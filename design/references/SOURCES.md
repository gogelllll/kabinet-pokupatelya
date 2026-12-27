# Источники дизайн-материалов

Материалы скопированы в `design/references/` без изменений, вместе с лицензиями.
Код проекта их не импортирует: это справочники для проектирования и приёмки.
Звёзды и лицензии указаны на 27.12.2026 по данным оркестратора.

| Источник | Ссылка | Звёзды | Лицензия | Что взято |
| --- | --- | --- | --- | --- |
| Anthropic Agent Skills, `frontend-design` | https://github.com/anthropics/skills | 212 770 | Apache 2.0 (`LICENSE.txt`) | Дисциплина вкуса, анти-шаблонные признаки, типографика, письмо для интерфейса. SkillFoxx не нужен. |
| Vercel Labs `web-interface-guidelines` | https://github.com/vercel-labs/web-interface-guidelines | 1 544 | MIT (`LICENSE`) | Доступность, фокус, тач-цели, формы, motion, контент. |
| `interface-design` (dammyjay93) | https://github.com/dammyjay93/interface-design | не указано | MIT (`LICENSE`) | Интерфейсы продуктов и панелей, токены, иерархия, состояния. SkillFoxx: https://skillfoxx.ru/skills/interface-design |
| `oil-ui` (oil-oil) | https://github.com/oil-oil/oil-ui | 4 903 | MIT (`LICENSE`) | Визуальный язык, «северная звезда», поверхности вместо рамок, читаемость. |
| Emil Kowalski `skills`, `emil-design-eng` | https://github.com/emilkowalski/skills | 68 672 | MIT (`LICENSE`) | Детали UI, честные числа, motion-минимум. |
| `platform-design-skills`, web (ehmo) | https://github.com/ehmo/platform-design-skills | не указано | MIT (`LICENSE`) | WCAG 2.2, семантика, адаптивность. SkillFoxx: https://skillfoxx.ru/skills/platform-design-skills |
| `better-design` (marvkr) | https://github.com/marvkr/better-design | не указано | MIT (`LICENSE`) | Методика из `SKILL.md`. SkillFoxx: https://skillfoxx.ru/mcp/better-design |
| `designer-skills` (Owl-Listener) | https://github.com/Owl-Listener/designer-skills | 3 803 | MIT (`LICENSE`) | Индекс как навигатор по этапам работы. SkillFoxx: https://skillfoxx.ru/plugins/designer-skills-collection |

## Почему не подключены MCP

`better-design` MCP не подключали. Он требует установки пакета и правки
глобального конфига. Каталог дизайн-систем рассчитан на React/shadcn.
Использован `SKILL.md` как методика.

Дополнительно проверены через SkillFoxx и не подключены:

- Front-End Checklist MCP (thedaviddias/front-end-checklist);
- SEED Design MCP;
- Gesso Anti-Slop;
- UX/UI Agent Skills.

Причина одна: MCP-серверы требуют установки и глобальной настройки.
Для статического сайта без зависимостей достаточно правил из `SKILL.md`
и чек-листов. Принципы Front-End Checklist и Gesso (анти-шаблонные проверки)
учтены в `design/REVIEW.md`.

## Состав копий

- `anthropics-frontend-design/`: `SKILL.md`, `LICENSE.txt`
- `vercel-web-interface-guidelines/`: `AGENTS.md`, `README.md`, `LICENSE`
- `interface-design/`: `SKILL.md`, `LICENSE`
- `oil-ui/`: `SKILL.md`, `visual-language.md`, `light-path.md`, `layout-and-viewport.md`, `LICENSE`
- `emil-design-eng/`: `SKILL.md`, `ui-cheatsheet.md`, `RECIPES.md`, `LICENSE`
- `better-design/`: `SKILL.md`, `LICENSE`
- `platform-design-web/`: `SKILL.md`, `LICENSE`
- `designer-skills/`: `INDEX.md`, `LICENSE`

## Примечание

Материалы взяты как справочники с сохранением лицензий. Код проекта их не импортирует.
