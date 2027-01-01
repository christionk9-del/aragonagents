"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { api } from "@/lib/client";

export default function CheckoutPage() {
  const router = useRouter();
  const [status, setStatus] = useState("Loading checkout status…");
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ activeAccess: boolean; stripeConfigured: boolean; message: string }>("/api/checkout")
      .then((data) => {
        if (data.activeAccess) router.push("/app");
        else setStatus(data.message);
      })
      .catch(() => router.push("/login"));
  }, [router]);

  async function start(sandbox: boolean) {
    try {
      const result = await api<{ url: string; message?: string }>("/api/checkout", {
        method: "POST",
        body: JSON.stringify({ sandbox }),
      });
      if (result.url.startsWith("http") && !result.url.includes("/app")) {
        window.location.href = result.url;
      } else {
        router.push("/app?checkout=sandbox");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed");
    }
  }

  return (
    <main>
      <SiteHeader />
      <div className="shell" style={{ padding: "32px 0", maxWidth: 720 }}>
        <span className="badge">TEST MODE CHECKOUT</span>
        <h1>Unlock the lab</h1>
        <p>{status}</p>
        <div className="panel" style={{ display: "grid", gap: 12 }}>
          <p>
            This walkthrough uses test mode only. The sandbox path grants access without a card.
            If Stripe test keys are configured, you can open Stripe Checkout with test cards such as
            4242 4242 4242 4242. Live payments cannot happen until the owner sets
            PAYMENTS_LIVE_ENABLED=true and supplies live credentials.
          </p>
          <button className="btn btn-primary" onClick={() => start(true)}>Complete sandbox test checkout</button>
          <button className="btn" onClick={() => start(false)}>Open Stripe test Checkout if configured</button>
          {error && <p style={{ color: "var(--red)" }}>{error}</p>}
        </div>
      </div>
    </main>
  );
}
