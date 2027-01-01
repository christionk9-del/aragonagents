import { sampleEval, strategyStats, parseCsv, mean } from './sim.js';
import { job } from './worker.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const usd = (v, d = 0) => v === null || v === undefined ? '–' : (v < -.5 ? '−' : '') + '$' + Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: v % 1 ? d : 0 });
const pct = v => v === null ? '–' : (v < -.005 ? '−' : '') + Math.abs(Math.round(v * 100)) + '%';
const num = v => v === null ? 'Never' : Math.round(v).toLocaleString('en-US');
const link = u => /^https:\/\//.test(u) ? `<a href="${esc(u)}">${esc(new URL(u).hostname.replace('www.', ''))}</a>` : esc(u);
const pause = () => new Promise(r => setTimeout(r));

// ---- Simulations run in a worker, one at a time, and finished ones are remembered.
const waiting = new Map(), cache = new Map(); let worker = null, jobId = 0;
function direct() { worker = null; for (const [id, w] of waiting) { waiting.delete(id); pause().then(() => w.done(job(w.msg))); } }
try {
  worker = new Worker(new URL('worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = e => { const w = waiting.get(e.data.id); waiting.delete(e.data.id); w?.done(e.data.r); };
  worker.onerror = direct;
} catch { worker = null; }
function sim(s, firm, opts, charts = false) {
  const key = JSON.stringify([s.id, firm.id, firm.fee, opts, charts]);
  if (!cache.has(key)) {
    if (cache.size > 300) cache.clear();
    cache.set(key, new Promise(done => {
      const msg = { id: ++jobId, days: s.days, firm, opts, charts };
      if (worker) { waiting.set(msg.id, { msg, done }); worker.postMessage(msg); } else pause().then(() => done(job(msg)));
    }));
  }
  return cache.get(key);
}

let strategies, firms, last, sampleSeed = 11, matchRun = 0;
const KEY = 'aragon-settings';
let st = { strategy: 'donchian-mnq-3', plan: 'topstep-50k', contracts: 2, funded: null, stop: 1000, price: null, strength: 'half' };
try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* storage may be blocked */ }
const save = () => { try { if (!strat(st.strategy).noSave) localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* not essential */ } };

const strat = id => strategies.find(s => s.id === id) || strategies[0];
const plan = id => firms.find(f => f.id === id) || firms[0];
// A sensible personal stop: $1,000, or just under the firm's own daily limit if that is smaller.
const safeStop = (f, want = 1000) => f.daily_loss_fail && want >= f.daily_loss_fail ? Math.floor(f.daily_loss_fail * .95 / 50) * 50 : want;

// ---- How well the strategy performs: each option is an average profit per day for 1 contract
function strengths(s) {
  const a = mean(s.days.map(d => d.pnl)), out = [{ id: 'full', name: 'Backtest', avg: a }, { id: 'half', name: 'Half', avg: a / 2 }];
  if (s.paper) out.push({ id: 'paper', name: 'Paper test', avg: mean(s.paper.map(d => d.pnl)) });
  out.push({ id: 'none', name: 'No edge', avg: 0 });
  return out;
}
const strengthLabel = (o, s) => ({ full: 'its full backtest', half: 'half its backtest', paper: `its paper test pace (${s.paper?.length} days)`, none: 'no edge at all' }[o.id] + `: ${usd(o.avg)} a day per contract`);
const options = (el, list, value) => { el.innerHTML = list.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join(''); el.value = value; };

// ---- Charts
const nice = (lo, hi, n = 5) => {
  const raw = (hi - lo || 1) / n, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].find(m => m * p >= raw) * p, out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-6; v += step) out.push(Math.abs(v) < step / 1e6 ? 0 : v);
  return out;
};
const charts = {};
function chart(id, label, draw) { charts[id] = { label, draw }; render(id); }
function render(id) {
  const box = $(id), c = charts[id], w = box.clientWidth, h = box.clientHeight;
  if (!c || !w) return;
  const m = { l: 62, r: 14, t: 12, b: 42 };
  const g = {
    w, h, m, body: '',
    scale(x0, x1, y0, y1) { g.x = v => m.l + (v - x0) / (x1 - x0) * (w - m.l - m.r); g.y = v => h - m.b - (v - y0) / (y1 - y0) * (h - m.t - m.b); g.inv = px => x0 + (px - m.l) / (w - m.l - m.r) * (x1 - x0); g.dom = [x0, x1, y0, y1]; },
    add(s) { g.body += s; },
    axes(fy, xt, xlabel) {
      const [, , y0, y1] = g.dom;
      for (const v of nice(y0, y1)) g.add(`<line x1="${m.l}" x2="${w - m.r}" y1="${g.y(v)}" y2="${g.y(v)}" stroke="${v === 0 ? '#6f747d' : '#232428'}"/><text x="${m.l - 8}" y="${g.y(v) + 4}" text-anchor="end">${fy(v)}</text>`);
      for (const [v, t] of xt) g.add(`<text x="${g.x(v)}" y="${h - m.b + 18}" text-anchor="middle">${t}</text>`);
      g.add(`<text x="${(m.l + w - m.r) / 2}" y="${h - 4}" text-anchor="middle">${xlabel}</text>`);
    },
    line(pts, color, width = 2, extra = '') { g.add(`<path d="M${pts.map(p => g.x(p[0]).toFixed(1) + ' ' + g.y(p[1]).toFixed(1)).join('L')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" ${extra}/>`); },
    area(pts, color, op) { const f = p => g.x(p[0]).toFixed(1) + ' '; g.add(`<path d="M${pts.map(p => f(p) + g.y(p[1]).toFixed(1)).join('L')}L${[...pts].reverse().map(p => f(p) + g.y(p[2]).toFixed(1)).join('L')}Z" fill="${color}" fill-opacity="${op}"/>`); },
    text(x, y, t, anchor = 'start') { g.add(`<text class="on" x="${x}" y="${y}" text-anchor="${anchor}" paint-order="stroke" stroke="#0a0a0b" stroke-width="4">${t}</text>`); },
  };
  const hover = c.draw(g);
  box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(c.label)}">${g.body}<line id="${id}-x" y1="${m.t}" y2="${h - m.b}" stroke="#c3c8d0" stroke-dasharray="3 3" visibility="hidden"/></svg>`;
  const cross = $(id + '-x'), tip = $('tip');
  const hide = () => { cross.setAttribute('visibility', 'hidden'); tip.hidden = true; };
  const show = e => {
    const r = box.getBoundingClientRect(), hit = hover(Math.max(g.dom[0], Math.min(g.dom[1], g.inv(e.clientX - r.left))));
    if (!hit) return;
    cross.setAttribute('x1', g.x(hit.x)); cross.setAttribute('x2', g.x(hit.x)); cross.setAttribute('visibility', 'visible');
    tip.textContent = hit.text; tip.hidden = false;
    tip.style.left = Math.max(8, Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8)) + 'px';
    tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 14) + 'px';
  };
  // Mouse: follow the pointer. Touch: tap or slide, and the numbers stay until you tap elsewhere or scroll.
  box.onpointermove = show; box.onpointerdown = e => { hideTip(); hideTip = hide; show(e); };
  box.onpointerleave = e => { if (e.pointerType === 'mouse') hide(); }; box.onpointercancel = hide;
}
let hideTip = () => {};
addEventListener('pointerdown', e => { if (!e.target.closest('.chart')) hideTip(); });
addEventListener('scroll', () => hideTip(), { passive: true });
const widths = {}, ro = new ResizeObserver(es => es.forEach(e => { const k = e.target.id, w = e.target.clientWidth + 'x' + e.target.clientHeight; if (widths[k] !== w) { widths[k] = w; render(k); } }));
document.querySelectorAll('.chart').forEach(el => ro.observe(el));

const months = [0, 42, 84, 126, 168, 210, 252].map(d => [d, d / 21]);
const near = (list, k, v) => list.reduce((a, b) => Math.abs(b[k] - v) < Math.abs(a[k] - v) ? b : a);

function drawResults(r, s, f, opts) {
  const F = r.fan, lo = Math.min(...F.map(p => p.q[0])), hi = Math.max(...F.map(p => p.q[4]), 0);
  chart('c-fan', `Simulated net profit over 12 months. Median ${usd(r.median_net)}, from ${usd(r.net_p5)} to ${usd(r.net_p95)}.`, g => {
    if (g.w > 560) g.m.r = 92;
    g.scale(0, 252, lo * 1.08, hi * 1.05 || 100); g.axes(usd, months, 'Months');
    g.area(F.map(p => [p.day, p.q[4], p.q[0]]), '#d8b04a', .16); g.area(F.map(p => [p.day, p.q[3], p.q[1]]), '#d8b04a', .3);
    g.line(F.map(p => [p.day, p.q[2]]), '#d8b04a', 2.5);
    const q = F.at(-1).q;
    if (g.w > 560) { let prev = Infinity; [[4, 'Best 5%'], [2, 'Middle'], [0, 'Worst 5%']].forEach(([i, t]) => { const y = g.y(q[i]) + 4; prev = prev === Infinity ? y : Math.max(y, prev + 18); g.text(g.w - g.m.r + 8, prev, t); }); }
    return d => { const p = near(F, 'day', d); return { x: p.day, text: `Month ${(p.day / 21).toFixed(1)}\nBest 5%: ${usd(p.q[4])}\nMiddle: ${usd(p.q[2])}\nWorst 5%: ${usd(p.q[0])}` }; };
  });

  const a = r.nets, n = a.length, l = a[Math.floor(n * .005)], u = a[Math.floor(n * .995)], step = nice(l, Math.max(u, l + 100), 22);
  const size = step.length > 1 ? step[1] - step[0] : 100, start = Math.floor(l / size) * size, k = Math.max(1, Math.ceil((u - start) / size)), bins = new Array(k).fill(0);
  for (const v of a) bins[Math.max(0, Math.min(k - 1, Math.floor((v - start) / size)))]++;
  $('histnote').textContent = `${pct(r.chance_of_loss)} of them lost money.`;
  chart('c-hist', `Histogram of 12-month net. ${pct(r.chance_of_loss)} lost money.`, g => {
    const top = Math.max(...bins) / n; g.scale(start, start + k * size, 0, top * 1.18);
    g.axes(pct, nice(start, start + k * size, g.w < 480 ? 3 : 5).map(v => [v, usd(v)]), 'Net after 12 months');
    bins.forEach((b, i) => { const x = g.x(start + i * size), w = Math.max(1, g.x(start + (i + 1) * size) - x - 2), y = g.y(b / n); if (b) g.add(`<rect x="${x + 1}" y="${y}" width="${w}" height="${g.y(0) - y}" rx="2" fill="${start + i * size < 0 ? '#8b919b' : '#d8b04a'}"/>`); });
    const z = g.x(0); if (z - g.m.l > 50) g.text(z - 8, g.m.t + 12, 'Lost', 'end'); if (g.w - g.m.r - z > 50) g.text(z + 8, g.m.t + 12, 'Made money');
    return v => { const i = Math.max(0, Math.min(k - 1, Math.floor((v - start) / size))); return { x: start + (i + .5) * size, text: `${usd(start + i * size)} to ${usd(start + (i + 1) * size)}\n${(bins[i] / n * 100).toFixed(1)}% of years` }; };
  });

  const O = r.outcomes, e = O.at(-1);
  chart('c-out', `After 12 months, ${pct(e.passed)} passed and ${pct(e.failed)} failed the first evaluation.`, g => {
    g.scale(0, 252, 0, 1); g.axes(pct, months, 'Months');
    g.area(O.map(p => [p.day, p.passed, 0]), '#d8b04a', .85); g.area(O.map(p => [p.day, 1, 1 - p.failed]), '#8b919b', .75);
    g.line(O.map(p => [p.day, p.passed]), '#0a0a0b', 2); g.line(O.map(p => [p.day, 1 - p.failed]), '#0a0a0b', 2);
    const X = g.w - g.m.r - 8;
    if (e.passed > .12) g.text(X, g.y(e.passed / 2) + 4, `Passed ${pct(e.passed)}`, 'end');
    if (e.failed > .12) g.text(X, g.y(1 - e.failed / 2) + 4, `Failed ${pct(e.failed)}`, 'end');
    g.text(g.x(3), g.y(.5), 'Still trading');
    return d => { const p = O[Math.round(d)]; return { x: p.day, text: `Day ${p.day}\nPassed: ${pct(p.passed)}\nFailed: ${pct(p.failed)}\nStill trading: ${pct(p.open)}` }; };
  });

  const gaps = s.days.map(d => d.pnl * opts.contracts), pts = []; let c = 0;
  gaps.forEach((v, i) => pts.push([i, c += v]));
  const pp = [[pts.length - 1, c]]; (s.paper || []).forEach((d, i) => pp.push([pts.length + i, c += d.pnl * opts.contracts]));
  const all = pts.concat(pp.slice(1)), dates = s.days.concat(s.paper || []);
  $('eqnote').textContent = `${opts.contracts} contract${opts.contracts > 1 ? 's' : ''}, before any firm's rules or fees. ${s.paper ? `The gold end is the paper test: ${usd(s.paper.reduce((x, d) => x + d.pnl, 0) * opts.contracts)} in ${s.paper.length} days.` : 'Backtest only, with no paper test yet.'}`;
  chart('c-eq', `Running profit of the strategy, ending at ${usd(c)}.`, g => {
    g.scale(0, Math.max(1, all.length - 1), Math.min(0, ...all.map(p => p[1])), Math.max(...all.map(p => p[1])) * 1.05);
    g.axes(usd, [0, .5, 1].map(q => Math.round(q * (all.length - 1))).map((i, j) => [Math.max(i, j ? 0 : all.length * .06) - (j === 2 ? all.length * .05 : 0), esc(String(dates[i].date).slice(0, 7))]), 'Trading days');
    g.line(pts, '#c3c8d0', 1.8); if (pp.length > 1) g.line(pp, '#d8b04a', 3);
    return v => { const i = Math.round(v); return { x: i, text: `${dates[i].date}\nDay: ${usd(dates[i].pnl * opts.contracts)}\nTotal: ${usd(all[i][1])}` }; };
  });
  drawSample(s, f, opts);
}

function drawSample(s, f, opts) {
  const T = sampleEval(s.days, f, opts, sampleSeed), end = T.at(-1);
  $('samplenote').textContent = end.result === 'passed' ? `This one passed on day ${end.day}.` : end.result === 'failed' ? `This one failed on day ${end.day}.` : end.result === 'expired' ? `This one ran out of time on day ${end.day}.` : 'This one was still trading after 12 months.';
  const P = [{ day: 0, bal: 0, floor: -f.drawdown }, ...T];
  chart('c-sample', $('samplenote').textContent, g => {
    g.scale(0, Math.max(5, end.day), Math.min(-f.drawdown, ...P.map(p => p.bal)) * 1.12, Math.max(f.target, ...P.map(p => p.bal)) * 1.16);
    g.axes(usd, nice(0, Math.max(5, end.day), 4).filter(v => v % 1 === 0).map(v => [v, v]), 'Trading days');
    g.line([[0, f.target], [g.dom[1], f.target]], '#c3c8d0', 1.5, 'stroke-dasharray="6 4"'); g.text(g.m.l + 6, g.y(f.target) - 7, `Target ${usd(f.target)}`);
    g.line(P.map(p => [p.day, p.floor]), '#8b919b', 2); g.text(g.w - g.m.r - 4, g.y(end.floor) + 17, 'Loss limit', 'end');
    g.line(P.map(p => [p.day, p.bal]), '#d8b04a', 2.5); g.add(`<circle cx="${g.x(end.day)}" cy="${g.y(end.bal)}" r="5" fill="#d8b04a" stroke="#0a0a0b" stroke-width="2"/>`);
    return d => { const p = P[Math.min(P.length - 1, Math.round(d))]; return { x: p.day, text: `Day ${p.day}\nProfit: ${usd(p.bal)}\nLoss limit: ${usd(p.floor)}` }; };
  });
}

// ---- Simulator page
const ROWS = [
  ['Average net per month, whole year', r => usd(r.avg_net / 12)],
  ['Passes first try', r => pct(r.first_try_pass)], ['Fails first try', r => pct(r.first_try_fail)], ['Median trading days to pass', r => num(r.median_pass_day)],
  ['Gets any payout in 12 months', r => pct(r.any_payout)], ['Median days to first payout', r => num(r.median_first_payout_day)], ['Funded accounts lost before a payout', r => pct(r.lost_before_payout)], ['Average payouts', r => usd(r.avg_payouts)],
  ['Average fees paid', r => usd(r.avg_cost)], ['Average net in 12 months', r => usd(r.avg_net)], ['Median net in 12 months', r => usd(r.median_net)], ['Return on fees', r => pct(r.roi)],
  ['Chance of losing money', r => pct(r.chance_of_loss)], ['Worst 5% end below', r => usd(r.net_p5)], ['Best 5% end above', r => usd(r.net_p95)],
];

let runId = 0, shown = '';
async function run() {
  const me = ++runId, want = JSON.stringify(st); if (want === shown) return;
  $('view-simulator').setAttribute('aria-busy', 'true');
  const s = strat(st.strategy), base = plan(st.plan), f = { ...base, fee: st.price ?? base.fee }, S = strengths(s), pick = S.find(o => o.id === st.strength) || S[1];
  const two = st.funded && st.funded !== st.contracts;      // a different size once funded
  const opts = o => ({ contracts: st.contracts, ...(two ? { funded: st.funded } : {}), dailyStop: s.noLow ? null : st.stop || null, avgDay: o.avg });
  const res = {}, r = res[pick.id] = await sim(s, f, opts(pick), true);
  if (me !== runId) return;                 // a newer change replaced this one
  last = { s, f, S, res, opts: opts(pick) };

  $('finding').textContent = `${s.name} on ${f.firm} ${r.chance_of_loss > .5 ? 'loses money more often than not' : r.chance_of_loss > .25 ? 'makes money more often than not' : 'makes money most of the time'} at ${{ full: 'full backtest strength', half: 'half its backtest', paper: 'its paper test pace', none: 'no edge' }[pick.id]}`;
  $('tiles').innerHTML = [[pct(r.first_try_pass), 'pass on the first try'], [usd(r.avg_net / 12), 'net per month'], [usd(r.avg_net), 'net per year'], [pct(r.chance_of_loss), 'chance of losing money']].map(([b, t]) => `<div><b>${b}</b><span>${t}</span></div>`).join('');

  drawResults(r, s, f, last.opts); $('view-simulator').removeAttribute('aria-busy');
  for (const o of S) { res[o.id] = await sim(s, f, opts(o), o === pick); if (me !== runId) return; }

  const notes = [];
  if (s.noLow && st.stop) notes.push('Your file has no worst-point column, so the daily stop is not applied.');
  if (f.daily_loss_fail && (!st.stop || st.stop >= f.daily_loss_fail)) notes.push(`Your daily stop is not below this plan's ${usd(f.daily_loss_fail)} daily limit, so a bad day ends the account.`);
  if (base.automation === 'no') notes.push('This firm does not allow bots. You would place these trades by hand.');
  if (base.unknown.length) notes.push(`Not confirmed for this plan: ${base.unknown.map(k => (FIELD[k] || k).toLowerCase()).join(', ')}. The simulator uses a best guess.`);
  if (res.none.avg_net > 0) notes.push('Even a strategy with no edge shows a profit here. That usually means a rule is missing or too generous, so treat these results with doubt.');
  $('notice').textContent = notes.join(' ');

  const x = strategyStats(s.days, st.contracts), cols = S.filter(o => o.id !== 'none' || S.length < 4);
  $('metrics').innerHTML = `<thead><tr><th scope="col">If it performs like</th>${cols.map(o => `<th scope="col">${o.name}</th>`).join('')}</tr></thead><tbody>${ROWS.map(([t, fn]) => `<tr><th scope="row">${t}</th>${cols.map(o => `<td>${fn(res[o.id])}</td>`).join('')}</tr>`).join('')}
    <tr><th scope="row">Average day${two ? ' in the evaluation' : ''}</th>${cols.map(o => `<td>${usd(o.avg * st.contracts)}</td>`).join('')}</tr>
    ${two ? `<tr><th scope="row">Average day once funded</th>${cols.map(o => `<td>${usd(o.avg * st.funded)}</td>`).join('')}</tr>` : ''}
    ${[['Winning days in the backtest', pct(x.win)], ['Worst day in the backtest', usd(x.worst)], ['Longest losing streak', x.streak + ' days'], ['Deepest backtest drop', usd(-x.drawdown)]].map(([t, v]) => `<tr><th scope="row">${t}</th><td>${v}</td>${'<td></td>'.repeat(cols.length - 1)}</tr>`).join('')}</tbody>`;
  // Two tables: size in the evaluation, then size once funded. Equal sizes reuse the plain run.
  const at = (contracts, funded) => { const { funded: _, ...o } = last.opts; return sim(s, f, { ...o, contracts, ...(funded !== contracts ? { funded } : {}) }); }, Z = [], Y = [];
  for (const c of [1, 2, 3, 4, 5]) { Z.push(await at(c, two ? st.funded : c)); if (me !== runId) return; }
  for (const c of [1, 2, 3, 4, 5]) { Y.push(await at(st.contracts, c)); if (me !== runId) return; }
  shown = want;
  const many = n => `${n} contract${n > 1 ? 's' : ''}`;
  $('sizenote').textContent = two ? `Evaluation size only. Once funded, every row trades ${many(st.funded)}.` : 'Each row trades the same size before and after funding.';
  $('fundednote').textContent = `Every row passes the evaluation with ${many(st.contracts)}, then switches to the size shown. Your daily stop stays the same. Some firms limit your size when you are first funded, and that is not counted here.`;
  $('fundedsizes').innerHTML = `<thead><tr><th scope="col">Once funded</th><th scope="col">Lost before a payout</th><th scope="col">Net per month</th><th scope="col">Net per year</th><th scope="col">Median year</th><th scope="col">Chance of loss</th></tr></thead><tbody>${Y.map((q, i) => `<tr${i + 1 === (st.funded || st.contracts) ? ' class="on"' : ''}><th scope="row">${i + 1}</th><td>${pct(q.lost_before_payout)}</td><td>${usd(q.avg_net / 12)}</td><td>${usd(q.avg_net)}</td><td>${usd(q.median_net)}</td><td>${pct(q.chance_of_loss)}</td></tr>`).join('')}</tbody>`;
  $('sizes').innerHTML = `<thead><tr><th scope="col">${two ? 'To pass' : 'Contracts'}</th><th scope="col">Pass first try</th><th scope="col">Net per month</th><th scope="col">Net per year</th><th scope="col">Median year</th><th scope="col">Chance of loss</th></tr></thead><tbody>${Z.map((q, i) => { const c = i + 1; return `<tr${c === st.contracts ? ' class="on"' : ''}><th scope="row">${c}</th><td>${pct(q.first_try_pass)}</td><td>${usd(q.avg_net / 12)}</td><td>${usd(q.avg_net)}</td><td>${usd(q.median_net)}</td><td>${pct(q.chance_of_loss)}</td></tr>`; }).join('')}</tbody>`;
}

function fillControls() {
  const s = strat(st.strategy), f = plan(st.plan), S = strengths(s);
  if (!S.some(o => o.id === st.strength)) st.strength = 'half';
  options($('strategy'), strategies.map(x => [x.id, x.name]), s.id);
  options($('firm'), [...new Set(firms.map(x => x.firm))].map(x => [x, x]), f.firm);
  options($('plan'), firms.filter(x => x.firm === f.firm).map(x => [x.id, x.plan]), f.id);
  options($('strength'), S.map(o => [o.id, strengthLabel(o, s)]), st.strength);
  $('contracts').value = st.contracts; $('funded').value = st.funded || ''; $('stop').value = st.stop || ''; $('price').value = st.price ?? f.fee;
}
function setPlan(id) { st.plan = id; st.price = null; st.stop = safeStop(plan(id)); st.contracts = Math.max(1, Math.round(plan(id).size / 25000)); st.funded = null; }
let uploads = 0, timer; const update = () => { save(); fillControls(); run(); };
const later = () => { clearTimeout(timer); timer = setTimeout(() => { save(); run(); }, 250); };

$('controls').onsubmit = e => e.preventDefault();
$('strategy').onchange = e => { st.strategy = e.target.value; update(); };
$('firm').onchange = e => { setPlan(firms.find(f => f.firm === e.target.value).id); update(); };
$('plan').onchange = e => { setPlan(e.target.value); update(); };
$('contracts').onchange = e => { st.contracts = +e.target.value; update(); };
$('funded').onchange = e => { st.funded = +e.target.value || null; update(); };
$('strength').onchange = e => { st.strength = e.target.value; update(); };
$('stop').oninput = e => { st.stop = Math.max(0, +e.target.value || 0); later(); };
$('price').oninput = e => { st.price = e.target.value === '' ? null : Math.max(0, +e.target.value || 0); later(); };
$('price').onchange = $('stop').onchange = fillControls;
$('again').onclick = () => { sampleSeed++; drawSample(last.s, last.f, last.opts); };
$('csv').onchange = async e => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const days = parseCsv(await file.text());
    strategies = strategies.filter(s => !s.noSave).concat({ id: 'mine' + ++uploads, noSave: true, name: file.name.replace(/\.[^.]+$/, '').slice(0, 40), days, noLow: days.some(d => d.noLow) });
    st.strategy = 'mine' + uploads; mst.strategy = null; $('csvmsg').textContent = `Loaded ${days.length} days.`; update(); fillMatch();
  } catch (err) { $('csvmsg').textContent = err.message; }
};
$('copy').onclick = async e => {
  const { s, f, S, res } = last, text = [`${s.name} on ${f.firm} ${f.plan}`, `${st.contracts} contract(s)${last.opts.funded ? ` to pass, ${last.opts.funded} once funded` : ''}, ${usd(st.stop)} daily stop, ${usd(f.fee, 2)} price`, '', ...S.map(o => `${o.name}: ${pct(res[o.id].first_try_pass)} pass first try, ${usd(res[o.id].avg_net)} average net, ${pct(res[o.id].chance_of_loss)} chance of loss`), '', 'Hypothetical results. Not financial advice.'].join('\n');
  try { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Copying is blocked here'; }
  setTimeout(() => { $('copy').textContent = 'Copy results'; }, 1800);
};

// ---- Best match
let mst = { strategy: null, strength: 'half' }, found = [];
function fillMatch() {
  const s = strat(mst.strategy || st.strategy), S = strengths(s); mst.strategy = s.id;
  if (!S.some(o => o.id === mst.strength)) mst.strength = 'half';
  options($('m-strategy'), strategies.map(x => [x.id, x.name]), s.id); options($('m-strength'), S.map(o => [o.id, strengthLabel(o, s)]), mst.strength);
}
async function match() {
  const me = ++matchRun, s = strat(mst.strategy), avg = strengths(s).find(o => o.id === mst.strength).avg, out = [];
  for (const f of firms) {
    $('m-status').textContent = `Testing ${f.firm}…`; const stop = safeStop(f), dailyStop = s.noLow ? null : stop, scaled = Math.min(5, Math.max(1, Math.round(f.size / 25000)));
    const all = await Promise.all(($('m-size').value === 'best' ? [1, 2, 3, 4, 5] : [scaled]).map(async c => ({ f, c, stop, r: await sim(s, f, { contracts: c, dailyStop, avgDay: avg }) })));
    const none = await sim(s, f, { contracts: 2, dailyStop, avgDay: 0 }); if (me !== matchRun) return;
    out.push({ ...all.reduce((a, b) => b.r.avg_net > a.r.avg_net ? b : a), odd: none.avg_net > 0 });
  }
  found = out; $('m-status').textContent = 'Plans with unconfirmed rules can look better than they are.'; showMatches();
}
function showMatches() {
  const key = { net: m => -m.r.avg_net, pass: m => -m.r.first_try_pass, loss: m => m.r.chance_of_loss }[$('m-sort').value], top = Math.max(1, ...found.filter(m => !m.odd).map(m => Math.abs(m.r.avg_net)));
  const card = m => `<li><h2>${esc(m.f.firm)} ${esc(m.f.plan)}</h2>
    <p class="tags"><span class="tag">${m.c} contract${m.c > 1 ? 's' : ''}, ${usd(m.stop)} daily stop</span><span class="tag">${{ yes: 'Bots allowed', no: 'No bots', ask: 'Ask about bots' }[m.f.automation]}</span>${m.f.unknown.length ? '<span class="tag warn">Rules not confirmed</span>' : ''}</p>
    <div class="bar"><i class="${m.r.avg_net < 0 ? 'neg' : ''}" style="width:${Math.min(100, Math.abs(m.r.avg_net) / top * 100)}%"></i></div>
    <div><b>${usd(m.r.avg_net / 12)}</b><span>net per month</span></div><div><b>${usd(m.r.avg_net)}</b><span>net per year</span></div><div><b>${pct(m.r.first_try_pass)}</b><span>pass first try</span></div><div><b>${pct(m.r.chance_of_loss)}</b><span>chance of loss</span></div>
    <button type="button" data-plan="${esc(m.f.id)}" data-c="${m.c}">See the full numbers</button></li>`, sorted = [...found].sort((a, b) => key(a) - key(b)), odd = sorted.filter(m => m.odd);
  $('matches').innerHTML = sorted.filter(m => !m.odd).map(card).join('');
  $('unranked').innerHTML = odd.map(card).join(''); $('unrankedhead').hidden = !odd.length;
}
$('m-strategy').onchange = e => { mst.strategy = e.target.value; fillMatch(); match(); };
$('m-strength').onchange = e => { mst.strength = e.target.value; match(); };
$('m-sort').onchange = showMatches;
$('m-size').onchange = match;
$('view-match').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  setPlan(b.dataset.plan); st.strategy = mst.strategy; st.strength = mst.strength; st.contracts = +b.dataset.c; save(); location.hash = 'simulator';
};

// ---- Firm rules
const FIELD = { fee: 'Price', monthly_tools: 'Monthly tools for a bot', activation: 'Activation fee', target: 'Profit target', drawdown: 'Total loss limit', drawdown_type: 'How the loss limit moves', daily_loss_fail: 'Daily loss limit', eval_best_day: 'Best-day rule to pass', eval_min_days: 'Minimum days', eval_max_days: 'Time limit', payout_win_days: 'Winning days per payout', payout_every_days: 'Payout schedule', payout_best_day: 'Best-day rule for payouts', payout_share: 'Share you can withdraw', payout_cap: 'Most per payout', payout_min: 'Smallest payout', split: 'Your profit split', max_payouts: 'Payouts before the account ends', floor_after_payout: 'Loss limit after a payout', bots: 'Bots' };
const level = v => v === 0 ? 'the starting balance' : `${usd(Math.abs(v))} ${v > 0 ? 'above' : 'below'} the start`;
const SHOW = {
  fee: f => usd(f.fee, 2) + (f.monthly ? ' a month until you pass' : ' once'), monthly_tools: f => f.monthly_tools ? usd(f.monthly_tools) + ' a month' : 'None counted', activation: f => f.activation ? usd(f.activation) + ' when you pass' : 'None',
  target: f => usd(f.target), drawdown: f => usd(f.drawdown), drawdown_type: f => f.drawdown_type === 'static' ? 'Never moves' : `Trails your best close, stops at ${level(f.drawdown_lock)}`,
  daily_loss_fail: f => f.daily_loss_fail ? usd(f.daily_loss_fail) : 'None counted', eval_best_day: f => f.eval_best_day ? `Best day under ${pct(f.eval_best_day)} of profit` : 'None', eval_min_days: f => f.eval_min_days, eval_max_days: f => f.eval_max_days ? `About ${f.eval_max_days} trading days` : 'None',
  payout_win_days: f => f.payout_win_days ? `${f.payout_win_days} days of ${usd(f.payout_win_day_min)}+` : 'None', payout_every_days: f => f.payout_every_days ? `Every ${f.payout_every_days} trading days` : 'When you qualify', payout_best_day: f => f.payout_best_day ? `Best day under ${pct(f.payout_best_day)} of profit` : 'None',
  payout_share: f => pct(f.payout_share) + ' of profit', payout_cap: f => f.payout_cap ? usd(f.payout_cap) : 'No cap counted', payout_min: f => usd(f.payout_min), split: f => pct(f.split), max_payouts: f => f.max_payouts ?? 'No limit counted',
  floor_after_payout: f => f.floor_after_payout === null ? 'Does not change' : 'Set at ' + level(f.floor_after_payout), bots: f => f.bots,
};
const STATUS = { 'third-party': 'Reported by other sites', mixed: 'Part screenshot, part reported', confirmed: 'Confirmed by the firm' };
function rules() {
  options($('r-plan'), firms.map(f => [f.id, `${f.firm} ${f.plan}`]), $('r-plan').value || st.plan);
  const f = plan($('r-plan').value), [y, m, d] = f.checked.split('-').map(Number), age = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(y, m - 1, d)) / 864e5);
  $('rule').innerHTML = `<p class="tags"><span class="tag">${STATUS[f.status]}</span><span class="tag${age > 7 ? ' warn' : ''}">Last checked ${esc(f.checked)}${age > 7 ? ', may be out of date' : ''}</span></p>
    <div class="scroll"><table><tbody>${Object.entries(SHOW).map(([k, fn]) => `<tr><th scope="row">${FIELD[k]}</th><td>${esc(fn(f))}${f.unknown.includes(k) ? '<br><span class="tag warn">Not confirmed</span>' : ''}</td></tr>`).join('')}</tbody></table></div>
    <p>Sources: ${f.sources.map(link).join(', ')}.${f.website ? ` Firm's site: ${link(f.website)}.` : ''}</p>${f.unknown.filter(k => !FIELD[k]).map(k => `<p>Also not confirmed: ${esc(k)}.</p>`).join('')}`;
  const keys = ['fee', 'target', 'drawdown', 'drawdown_type', 'daily_loss_fail', 'eval_best_day', 'payout_cap', 'split'];
  $('compare').innerHTML = `<thead><tr><th scope="col">Plan</th>${keys.map(k => `<th scope="col">${FIELD[k]}</th>`).join('')}</tr></thead><tbody>${firms.map(x => `<tr><th scope="row">${esc(x.firm)} ${esc(x.plan)}</th>${keys.map(k => `<td>${esc(SHOW[k](x))}${x.unknown.includes(k) ? ' (not confirmed)' : ''}</td>`).join('')}</tr>`).join('')}</tbody>`;
}
$('r-plan').onchange = rules;

function bots() {
  const s = strategies[0], x = strategyStats(s.days), p = s.paper;
  $('botstats').innerHTML = [['Backtest, per day', usd(x.avg)], ['Paper test, per day', usd(mean(p.map(d => d.pnl)))], ['Paper test days', p.length], ['Winning days', pct(x.win)]].map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('');
}

// ---- Pages
function go() {
  const v = ['simulator', 'match', 'rules', 'bots'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'simulator';
  document.querySelectorAll('main>section').forEach(s => { s.hidden = s.id !== 'view-' + v; });
  document.querySelectorAll('nav a').forEach(a => a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (v === 'simulator') update(); else if (v === 'match') { fillMatch(); if (!found.length) match(); } else if (v === 'rules') rules(); else bots();
  scrollTo(0, 0);
}
try {
  const get = async f => { const r = await fetch(f); if (!r.ok) throw new Error(f); return r.json(); };
  [{ strategies }, { firms }] = await Promise.all([get('data/strategies.json'), get('data/firms.json')]);
  if (!strategies.some(s => s.id === st.strategy)) st.strategy = strategies[0].id;
  if (!firms.some(f => f.id === st.plan)) setPlan(firms[0].id);
  addEventListener('hashchange', go); go();
} catch (e) { $('finding').textContent = 'The simulator could not load its data. Reload the page to try again.'; console.error(e); }
