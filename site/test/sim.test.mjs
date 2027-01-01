// npm test (from /site)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { simulate, prepare, blockStarts, parseCsv, mean } from '../sim.js';
const load = f => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const strategies = load('../data/strategies.json').strategies, firms = load('../data/firms.json').firms;
const { starts, rows } = load('expected.json');

for (const r of rows) test(`${r.strategy} on ${r.firm} at ${r.edge}${r.funded ? `, ${r.funded} once funded` : ''}`, () => {
  const s = strategies.find(s => s.id === r.strategy), f = firms.find(f => f.id === r.firm);
  const got = simulate(s.days, f, { contracts: r.contracts, funded: r.funded, dailyStop: r.daily_stop, avgDay: r.edge * mean(s.days.map(d => d.pnl)) }, starts);
  for (const [k, v] of Object.entries(r.expect)) assert.ok(v === null ? got[k] === null : Math.abs(got[k] - v) < 1e-4, `${k}: got ${got[k]}, expected ${v}`);
});
test('same settings give the same draws', () => assert.deepEqual(blockStarts(476, 5), blockStarts(476, 5)));
test('the app\'s own draws agree with the reference', () => {
  const s = strategies[0], f = firms[0], got = simulate(s.days, f, { contracts: 2, dailyStop: 1000 });
  const want = rows.find(r => r.strategy === s.id && r.firm === f.id && r.edge === 1).expect;
  // different random draws: limits are about 3 standard errors of the reference's 600 paths
  assert.ok(Math.abs(got.first_try_pass - want.first_try_pass) < .06 && Math.abs(got.avg_net - want.avg_net) < 500);
});
test('a daily stop gives a strategy with no edge no free money', () => {
  for (const s of strategies) for (const contracts of [1, 2, 3, 4, 5]) {
    const avg = mean(prepare(s.days, { contracts, dailyStop: 1000, avgDay: 0 }).X);
    assert.ok(avg < 5 * contracts, `${s.id} at ${contracts}: ${avg.toFixed(1)} a day`);
  }
});
test('size once funded never changes the evaluation, and the same size changes nothing', () => {
  const s = strategies[0], f = firms[0], go = funded => simulate(s.days, f, { contracts: 2, funded, dailyStop: 1000 }, starts);
  const same = go(undefined), two = go(2), five = go(5);
  assert.equal(two.avg_net, same.avg_net); assert.equal(five.first_try_pass, same.first_try_pass); assert.notEqual(five.avg_net, same.avg_net);
});
test('landing exactly on the loss limit fails the account', () => {
  const day = (pnl, i) => ({ date: String(i), pnl, low: Math.min(0, pnl) });
  // a gain that does not round cleanly, then two full stops: exactly $2,000 under the peak
  for (const gain of [.1, 33.3, 41.62, 77.77, 123.45]) {
    const days = Array.from({ length: 60 }, (_, i) => day(i % 3 ? -1000 : gain, i));
    const r = simulate(days, { ...firms[0], drawdown_lock: 1e9 }, { contracts: 1 }, [new Array(13).fill(0)]);
    assert.equal(r.runs[0].firstDay, 3, `gain ${gain}`);
  }
});
test('csv', () => {
  const body = Array.from({ length: 60 }, (_, i) => `2026-01-${i},${i % 2 ? '-$50' : 75}`).join('\n');
  const d = parseCsv('date,profit\n' + body);
  assert.equal(d.length, 60); assert.equal(d[1].pnl, -50); assert.equal(d[1].low, -50);
  assert.throws(() => parseCsv('a,b\n1,2'), /At least 60/); assert.throws(() => parseCsv(body + '\nx,abc'), /Row 61/);
});
