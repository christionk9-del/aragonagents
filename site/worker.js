// Runs simulations away from the page so it never freezes. app.js falls back to calling job() directly.
import { simulate, fan, outcomes, blockStarts } from './sim.js';
const draws = new Map();
export function job({ days, firm, opts, charts }) {
  if (!draws.has(days.length)) draws.set(days.length, blockStarts(days.length));
  const { eq, runs, nets, ...r } = simulate(days, firm, opts, draws.get(days.length), charts);
  return charts ? { ...r, nets, fan: fan(eq), outcomes: outcomes(runs) } : r;
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope)
  onmessage = e => postMessage({ id: e.data.id, r: job(e.data) });
