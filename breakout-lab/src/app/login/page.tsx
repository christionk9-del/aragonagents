"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { api } from "@/lib/client";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const me = await api<{ activeAccess: boolean }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      router.push(me.activeAccess ? "/app" : "/checkout");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    }
  }

  return (
    <main>
      <SiteHeader />
      <div className="shell" style={{ padding: "32px 0", maxWidth: 480 }}>
        <h1>Sign in</h1>
        <form className="panel" onSubmit={onSubmit} style={{ display: "grid", gap: 10 }}>
          <label>Email<input className="field" name="email" type="email" required /></label>
          <label>Password<input className="field" name="password" type="password" required /></label>
          {error && <p style={{ color: "var(--red)" }}>{error}</p>}
          <button className="btn btn-primary" type="submit">Sign in</button>
          <Link href="/register">Need an account?</Link>
        </form>
      </div>
    </main>
  );
}
