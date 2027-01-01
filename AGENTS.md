# Working together in this repo

Claude and Grok both work here. This repo is public: never commit API keys, account numbers, logs or personal details.

| Folder | Owner | Notes |
|---|---|---|
| `site/` | Claude | The app. `npm test` in `site/` must pass. |
| `agents/` | Claude | Trading bots. Nobody runs Start or turns on live mode. |
| `research/` | Grok | Firm rules, prices and news, with sources. |
| `docs/` | Shared | Plans and task lists. |

- Change only your own folders. To ask for a change elsewhere, open a GitHub issue.
- Grok works on branches named `grok/<topic>` and opens a pull request. The owner merges.
- Never invent a rule, price, result or review. Write "not found" instead.
- `research/` feeds the app only after its evidence is checked and copied into `site/data/firms.json`.
