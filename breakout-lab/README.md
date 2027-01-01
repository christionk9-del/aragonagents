# ARAGON Breakout Lab

Research and paper-trading workspace from **ARAGON Trading Agents**.

**SIMULATION ONLY — NO BROKER CONNECTION**

This product helps traders test an intraday Turtle-style breakout experiment: 20-bar Donchian entries, ATR initial stops, and a trailing 10-bar exit. It does not promise profitable trading.

## Run locally

From the `breakout-lab` folder:

```bash
cp .env.example .env
npm install
npx prisma db push
npx tsx scripts/generate-samples.ts
npm run dev
```

Open http://localhost:3000

Default database: SQLite at `data/aragon.db` (zero-config).

## Test

```bash
npm test
npm run build
bash scripts/run-api-tests.sh
```

## Docs

- Customer docs: `docs/customer/`
- Commercial drafts: `docs/commercial/`
- Synthetic samples: `public/samples/SYNTHETIC_*.csv`

Sample files are **SYNTHETIC — NOT HISTORICAL MARKET DATA**.
