# Alex Turbin — Independent AI Automation Developer

A bilingual, editorial-style portfolio and interactive engineering playground, built in **Node.js 24**. The first version uses no third-party runtime dependencies. The interface displays actual project facts, honest status labels, illustrative interface previews, separate synthetic-data demos and a public portfolio assistant.

## Quick start (Windows / Linux / macOS)

Prerequisite: Node.js 24 or later.

```bash
git clone https://github.com/Tav25/portfolio.git
cd portfolio
npm start
```

Open **http://127.0.0.1:8090/**. Default server binding is loopback-only. No API key, npm install, paid service or external font request is needed to explore the portfolio and all local demos. On Windows, double-click `START-PORTFOLIO.cmd` from the repository root or run the commands above.

```bash
npm test
```

## Interactive demos

- **[Order intake sandbox](http://127.0.0.1:8090/demo/order-intake)**: parses a fictional request, validates fields, previews structured JSON, and simulates routing after review. No real orders, email or CRM changes.
- **[Operations sandbox](http://127.0.0.1:8090/demo/operations)**: synthetic task board with status transitions and filtering.
- **[Gem puzzle demo](http://127.0.0.1:8090/demo/gem-puzzle)**: a new independent match-three demo. The earlier public Gem Puzzle project was a number-sliding puzzle; the demo is not represented as the same original game.

The case descriptions distinguish client-delivered work, reported real use, locally verified prototypes, public sources, and planned demos. Private client data and closed project source code are not included. Before external sharing, replace illustrative thumbnails with approved screenshots from the actual projects or keep the explicit illustrative labels.

## Optional OpenRouter chat

By default, **Demo mode** uses local, deterministic responses grounded in the public project catalog. It works offline and does not make model calls.

1. Copy `.env.example` to an untracked `.env` file.
2. Set `OPENROUTER_API_KEY` and an explicitly chosen `OPENROUTER_MODEL` (see [OpenRouter models](https://openrouter.ai/models)).
3. Restart the server. The UI shows whether a live model or demo mode is active.

The API key is used only server-side. Do not store it in the repository or the browser. The app caps input, history, output, concurrency and per-IP/global request counts. The actual configured model, latency, cost and answer quality require a separate test with an authorized key. Set a provider spending cap before any public deployment; application rate limits alone are not a monetary cap. If the provider fails, the local demo response is clearly labeled. The chat is an informational consultant, not an order-taking or payment service; it has no external action tools.

The public catalog is the source of truth: [src/projects.json](src/projects.json). The assistant may still make model errors, so evaluate and monitor once live mode is enabled. Do not submit confidential client details or personal data in the chat.

## Architecture

```
Browser: public/index.html + styles.css + app.js + isolated demos
    │  GET /api/projects, /api/config; POST /api/chat (same origin)
    ▼
Node.js HTTP server: server.mjs
    ├── static assets with restrictive CSP
    ├── src/projects.json (public facts, RU/EN)
    └── src/chat.mjs (local demo or optional OpenRouter HTTPS)
```

See [benchmark and roadmap](docs/PORTFOLIO-PLAN.md), [engineering decisions](docs/DECISIONS.md), [test report](docs/TEST-REPORT.md).

## Deployment: next stage, not performed

The present task is a local Node.js first version. Docker packaging is the next separate step. Before running on a dedicated publicly accessible Windows/server machine, test LAN binding, use HTTPS and a reverse proxy, keep `.env` outside version control, verify process supervision and restoration, set provider-side spend limits, add abuse controls and a privacy notice appropriate to the final configuration. Do not directly expose port 8090 to the Internet. No production deployment or real OpenRouter call has been performed by this build.

### Optional real-browser smoke test

This is separate from the zero-dependency runtime and default Node tests. With Playwright and its Chromium browser available, run:

```bash
npm install --no-save playwright
npx playwright install chromium
npm run test:browser
```

The test launches the same local server on an ephemeral port, checks the main page, case modal, filters, EN/RU, live HTTP requests to local chat and all three demos, then saves screenshots and a JSON report in the ignored `browser-test-output/` directory. Browser installation requires network access. Existing Chromium can be chosen with `BROWSER_EXECUTABLE_PATH`. This is a local test; the real OpenRouter service is not called.

### Проверка визуального качества

`npm run test:typography` — проверка читабельности, reflow, 200% размера текста и пользовательских межбуквенных/строчных интервалов в реальном Chromium. Условия теста и целевая типографическая шкала описаны в [отчете](docs/TEST-REPORT.md) и [журнале решений](docs/DECISIONS.md). Для автоматического аудита axe-core передайте `AXE_PATH` (путь к axe.min.js); Playwright, Chromium и axe-core нужны только при разработке.

`npm run test:layout` — регрессионный тест всей сетки проектов в обоих языках, десять ширин экрана (в том числе 1857 и 1920 px), фильтры, пропорции превью и положение кнопок. [Визуальные доказательства и результаты](docs/TEST-REPORT.md).
