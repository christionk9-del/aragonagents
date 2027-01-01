// The simulator. Same logic as test/reference_sim.py; test/sim.test.mjs checks they agree exactly.
// One path = 252 trading days of back-to-back accounts: after a failure, a new evaluation is bought.
// Money is dollars relative to the starting balance.
export const DAYS = 252, PATHS = 3000, BLOCK = 20, MONTH = 21, EPS = 1e-6;

export const mean = a => a.reduce((s, v) => s + v, 0) / (a.length || 1);

function rng(seed) {                       // mulberry32: same settings always give the same results
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Random starting points of 20-day blocks of real, consecutive days, so streaks survive.
export function blockStarts(n, paths = PATHS, seed = 1) {
  const r = rng(seed), k = Math.ceil(DAYS / BLOCK), out = [];
  for (let p = 0; p < paths; p++) out.push(Array.from({ length: k }, () => Math.floor(r() * (n - BLOCK + 1))));
  return out;
}

export function quantile(sorted, q) {
  if (!sorted.length) return null;
  const i = (sorted.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
}
const median = a => quantile([...a].sort((x, y) => x - y), .5);

// Daily profit and worst point for the chosen size, after shifting the average day to `avgDay`.
export function prepare(days, { contracts = 1, avgDay = null, dailyStop = null }) {
  const shift = avgDay === null ? 0 : avgDay - mean(days.map(d => d.pnl));
  const X = [], W = [];
  for (const d of days) {
    let x = contracts * (d.pnl + shift), w = contracts * (d.low + Math.min(shift, 0));
    if (dailyStop) { if (w <= -dailyStop) x = -dailyStop; w = Math.max(w, -dailyStop); }
    X.push(x); W.push(w);
  }
  return { X, W };
}

// Runs one path: E holds the daily results at the evaluation size, L at the size once funded. If `trace` is an array, every day of the first account is recorded in it.
function runPath(E, L, f, starts, eq, trace) {
  const trail = f.drawdown_type === 'eod_trailing';
  let bal = 0, peak = 0, age = 0, wins = 0, best = 0, since = 0, base = 0, npay = 0;
  let funded = false, paidOnce = false, cost = f.fee, paid = 0;
  let nfunded = 0, lost = 0, first = 0, firstDay = null, passDay = null, payDay = null;
  for (let t = 0; t < DAYS; t++) {
    const i = starts[Math.floor(t / BLOCK)] + t % BLOCK, size = funded ? L : E, x = size.X[i], w = Math.min(x, size.W[i]);
    if (t % MONTH === 0) cost += f.monthly_tools;
    if (f.monthly && !funded && age > 0 && age % MONTH === 0) cost += f.fee;
    let floor = trail ? Math.min(peak - f.drawdown, f.drawdown_lock) : -f.drawdown;
    if (paidOnce && f.floor_after_payout !== null) floor = f.floor_after_payout;
    // End-of-day trailing accounts are judged on the close, static ones during the day too.
    // EPS: two $1,000 stops land exactly on a $2,000 limit, and rounding must not save the account.
    let fail = bal + (trail ? x : w) <= floor + EPS;
    if (f.daily_loss_fail && w <= -f.daily_loss_fail) fail = true;
    bal += x; peak = Math.max(peak, bal); age++; since++;
    best = Math.max(best, x); if (x >= Math.max(f.payout_win_day_min, .01)) wins++;
    const ok = !funded && !fail && bal >= f.target && age >= f.eval_min_days && (!f.eval_best_day || best <= f.eval_best_day * bal);
    const expired = !funded && !fail && !ok && !!f.eval_max_days && age >= f.eval_max_days;
    if (trace && first === 0) trace.push({ day: t + 1, bal, floor, result: ok ? 'passed' : fail ? 'failed' : expired ? 'expired' : '' });
    if (first === 0 && (ok || fail || expired)) { first = ok ? 1 : 2; firstDay = t + 1; if (trace) return; }
    if (ok && passDay === null) passDay = t + 1;
    let amt = (bal - f.keep_buffer) * f.payout_share;
    if (f.payout_cap) amt = Math.min(amt, f.payout_cap);
    let done = false;
    if (funded && !fail && wins >= f.payout_win_days && since >= f.payout_every_days && amt >= f.payout_min &&
        (!f.payout_best_day || best <= f.payout_best_day * (bal - base))) {
      paid += amt * f.split; if (payDay === null) payDay = t + 1;
      bal -= amt; base = bal; npay++; paidOnce = true; wins = best = since = 0;
      done = !!f.max_payouts && npay >= f.max_payouts;
    }
    if (ok) { cost += f.activation; nfunded++; }
    if (funded && fail && !paidOnce) lost++;
    if (fail || expired || done) cost += f.fee;
    if (ok || fail || expired || done) {
      funded = ok; paidOnce = false;
      bal = peak = age = wins = best = since = base = npay = 0;
    }
    if (eq) eq[t] = paid - cost;
  }
  return { nfunded, lost, net: paid - cost, cost, paid, first, firstDay, passDay, payDay };
}

// opts.funded is the number of contracts once funded; without it the evaluation size is kept.
export function simulate(days, f, opts, starts = blockStarts(days.length), withEq = false) {
  const E = prepare(days, opts), L = opts.funded ? prepare(days, { ...opts, contracts: opts.funded }) : E, n = starts.length, eq = [], runs = [];
  for (const s of starts) { const e = withEq ? new Float32Array(DAYS) : null; runs.push(runPath(E, L, f, s, e, null)); if (e) eq.push(e); }
  const nets = runs.map(r => r.net).sort((a, b) => a - b), some = k => runs.map(r => r[k]).filter(v => v !== null);
  const share = g => runs.filter(g).length / n, avg = k => mean(runs.map(r => r[k]));
  return {
    first_try_pass: share(r => r.first === 1), first_try_fail: share(r => r.first === 2), median_pass_day: median(some('passDay')),
    any_payout: share(r => r.payDay !== null), median_first_payout_day: median(some('payDay')), avg_payouts: avg('paid'), avg_cost: avg('cost'),
    avg_net: avg('net'), median_net: quantile(nets, .5), chance_of_loss: share(r => r.net < 0), roi: avg('net') / avg('cost'),
    lost_before_payout: avg('nfunded') ? avg('lost') / avg('nfunded') : null,
    net_p5: quantile(nets, .05), net_p95: quantile(nets, .95), nets, eq, runs,
  };
}

// 12-month net profit by day: 5th, 25th, 50th, 75th and 95th percentile.
export function fan(eq, step = 4) {
  const out = [];
  for (let t = 0; t < DAYS; t = t + step < DAYS || t === DAYS - 1 ? t + step : DAYS - 1) {
    const c = Float32Array.from(eq, e => e[t]).sort();
    out.push({ day: t + 1, q: [.05, .25, .5, .75, .95].map(q => quantile(c, q)) });
  }
  return out;
}

// Share of first evaluations that have passed or failed by each day.
export function outcomes(runs) {
  const p = new Array(DAYS + 1).fill(0), x = new Array(DAYS + 1).fill(0), out = [];
  for (const r of runs) if (r.first) (r.first === 1 ? p : x)[r.firstDay]++;
  let a = 0, b = 0;
  for (let d = 0; d <= DAYS; d++) { a += p[d]; b += x[d]; out.push({ day: d, passed: a / runs.length, failed: b / runs.length, open: 1 - (a + b) / runs.length }); }
  return out;
}

export function sampleEval(days, f, opts, seed) {
  const E = prepare(days, opts), trace = [];
  runPath(E, E, f, blockStarts(days.length, 1, seed)[0], null, trace);
  return trace;
}

export function strategyStats(days, contracts = 1) {
  const p = days.map(d => d.pnl * contracts); let run = 0, streak = 0, c = 0, pk = 0, dd = 0;
  for (const v of p) { run = v < 0 ? run + 1 : 0; streak = Math.max(streak, run); c += v; pk = Math.max(pk, c); dd = Math.max(dd, pk - c); }
  return { avg: mean(p), win: p.filter(v => v > 0).length / p.length, worst: Math.min(...p), best: Math.max(...p), streak, drawdown: dd, days: p.length };
}

// "date,profit[,worst point of the day]" with an optional header row.
export function parseCsv(text) {
  const days = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const c = line.split(/[,;\t]/).map(s => s.trim().replace(/^"|"$/g, '').replace(/^\$|(?<=^-)\$/g, '')), pnl = c[1] ? Number(c[1]) : NaN;
    if (!Number.isFinite(pnl)) { if (i === 0) return; throw new Error(`Row ${i + 1} has no profit number in the second column.`); }
    const low = c[2] ? Number(c[2]) : NaN;
    days.push({ date: c[0], pnl, low: Number.isFinite(low) ? Math.min(0, low, pnl) : Math.min(0, pnl), ...(Number.isFinite(low) ? {} : { noLow: true }) });
  });
  if (days.length < 60) throw new Error(`Found ${days.length} days. At least 60 are needed for a fair test.`);
  return days;
}
