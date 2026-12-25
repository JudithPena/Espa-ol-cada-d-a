@AGENTS.md

## Только для Claude Code

- Основная модель задана в `.claude/settings.json`: Sonnet. Сменить: `/model`.
- Запреты в `.claude/settings.json` закрывают `.env`, правку `state/state.json` и команды git,
  которые стирают несохранённую работу (`--hard`, `clean`, `checkout --`). Если запрет мешает задаче, скажи об этом
  автору, а не обходи его.
