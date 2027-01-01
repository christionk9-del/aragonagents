"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { api } from "@/lib/client";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await api("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password"),
          displayName: form.get("displayName"),
        }),
      });
      router.push("/checkout");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    }
  }

  return (
    <main>
      <SiteHeader />
      <div className="shell" style={{ padding: "32px 0", maxWidth: 480 }}>
        <h1>Create account</h1>
        <p className="muted">Email and password stay on this lab. No broker credentials are requested.</p>
        <form className="panel" onSubmit={onSubmit} style={{ display: "grid", gap: 10 }}>
          <label>Display name<input className="field" name="displayName" /></label>
          <label>Email<input className="field" name="email" type="email" required /></label>
          <label>Password (8+ characters)<input className="field" name="password" type="password" minLength={8} required /></label>
          {error && <p style={{ color: "var(--red)" }}>{error}</p>}
          <button className="btn btn-primary" type="submit">Create account</button>
          <Link href="/login">Already registered?</Link>
        </form>
      </div>
    </main>
  );
}
