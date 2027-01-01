import { describe, expect, it } from "vitest";

const base = process.env.TEST_BASE_URL;

async function req(path: string, init: RequestInit & { cookie?: string } = {}) {
  const headers = new Headers(init.headers);
  if (init.cookie) headers.set("cookie", init.cookie);
  if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  const res = await fetch(`${base}${path}`, { ...init, headers });
  const setCookie = res.headers.get("set-cookie") ?? "";
  const text = await res.text();
  let data: unknown = null;
  try { data = JSON.parse(text); } catch { data = text; }
  return { res, data, cookie: setCookie.split(";")[0] };
}

async function register(email: string) {
  const created = await req("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password: "password12", displayName: email }),
  });
  expect(created.res.status).toBe(200);
  const checkout = await req("/api/checkout", {
    method: "POST",
    cookie: created.cookie,
    body: JSON.stringify({ sandbox: true }),
  });
  expect(checkout.res.status).toBe(200);
  return created.cookie;
}

describe.skipIf(!base)("server-side account isolation, export, deletion, persistence", () => {
  it("isolates datasets, runs, presets, journals, and alerts between users", async () => {
    const cookieA = await register(`a-${Date.now()}@example.com`);
    const cookieB = await register(`b-${Date.now()}@example.com`);
    const csv = await fetch(`${base}/samples/SYNTHETIC_MES_5m.csv`).then((r) => r.text());

    const dataset = await req("/api/datasets", {
      method: "POST",
      cookie: cookieA,
      body: JSON.stringify({ name: "A data", instrument: "MES", timeframe: "5m", csv, synthetic: true }),
    });
    expect(dataset.res.status).toBe(200);
    const datasetId = (dataset.data as { dataset: { id: string } }).dataset.id;

    const preset = await req("/api/presets", {
      method: "POST",
      cookie: cookieA,
      body: JSON.stringify({ name: "A preset", params: { instrument: "MES", timeframe: "5m" } }),
    });
    const presetId = (preset.data as { preset: { id: string } }).preset.id;

    const run = await req("/api/runs", {
      method: "POST",
      cookie: cookieA,
      body: JSON.stringify({ datasetId, name: "A run" }),
    });
    expect(run.res.status).toBe(200);
    const runId = (run.data as { runs: Array<{ id: string }> }).runs[0].id;

    const journal = await req("/api/journals", {
      method: "POST",
      cookie: cookieA,
      body: JSON.stringify({ title: "A journal", body: "private", runId }),
    });
    const journalId = (journal.data as { journal: { id: string } }).journal.id;

    const alert = await req("/api/alerts", {
      method: "POST",
      cookie: cookieA,
      body: JSON.stringify({
        instrument: "MES",
        timeframe: "5m",
        side: "long",
        signalTime: "2024-01-08T16:00:00.000Z",
        message: "A alert",
      }),
    });
    const alertId = (alert.data as { alert: { id: string } }).alert.id;

    const dup = await req("/api/alerts", {
      method: "POST",
      cookie: cookieA,
      body: JSON.stringify({
        instrument: "MES",
        timeframe: "5m",
        side: "long",
        signalTime: "2024-01-08T16:00:00.000Z",
        message: "A alert again",
      }),
    });
    expect((dup.data as { duplicate: boolean }).duplicate).toBe(true);

    for (const path of [
      `/api/datasets/${datasetId}`,
      `/api/runs/${runId}`,
    ]) {
      const denied = await req(path, { cookie: cookieB });
      expect([403, 404]).toContain(denied.res.status);
    }
    expect([403, 404]).toContain((await req(`/api/presets/${presetId}`, { method: "DELETE", cookie: cookieB })).res.status);
    expect([403, 404]).toContain((await req(`/api/journals/${journalId}`, { method: "DELETE", cookie: cookieB })).res.status);
    expect([403, 404]).toContain((await req(`/api/alerts/${alertId}`, { method: "DELETE", cookie: cookieB })).res.status);

    const stillThere = await req(`/api/datasets/${datasetId}`, { cookie: cookieA });
    expect(stillThere.res.status).toBe(200);

    const exported = await req("/api/account/export?format=json", { cookie: cookieA });
    expect(exported.res.status).toBe(200);
    expect(JSON.stringify(exported.data)).toContain(datasetId);

    const deleted = await req("/api/account/delete", {
      method: "POST",
      cookie: cookieA,
      body: JSON.stringify({ confirm: "DELETE" }),
    });
    expect(deleted.res.status).toBe(200);
    const after = await req("/api/auth/me", { cookie: cookieA });
    expect(after.res.status).toBe(401);
  });

  it("persists a user record across a fresh login", async () => {
    const email = `persist-${Date.now()}@example.com`;
    await register(email);
    const login = await req("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password: "password12" }),
    });
    expect(login.res.status).toBe(200);
    const me = await req("/api/auth/me", { cookie: login.cookie });
    expect(me.res.status).toBe(200);
    expect((me.data as { email: string }).email).toBe(email);
  });
});
