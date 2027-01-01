# Aragon simulator
Plain HTML, CSS and JavaScript with no build step.

- Run it: `npm start`, then open http://localhost:8000
- Test it: `npm test` (the engine must match `test/reference_sim.py` exactly)
- Firm rules: `data/firms.json`. After changing rules or strategies, run `python3 test/reference_sim.py` to refresh the expected results, then the tests.
- Limits: losses on trades still open during the day are not counted, and price jumps past the daily stop are ignored.

To put it online: repo **Settings > Pages > Source: GitHub Actions**, then **Actions > Publish site > Run workflow**.
