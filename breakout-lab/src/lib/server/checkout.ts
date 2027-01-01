import Stripe from "stripe";
import { prisma } from "./db";

export function paymentsLiveEnabled(): boolean {
  return process.env.PAYMENTS_LIVE_ENABLED === "true";
}

export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  if (!key.startsWith("sk_test_") && !paymentsLiveEnabled()) {
    throw new Error("Refusing non-test Stripe key because PAYMENTS_LIVE_ENABLED is not true.");
  }
  return new Stripe(key);
}

export async function grantAccess(userId: string, source: string) {
  await prisma.entitlement.upsert({
    where: { userId },
    update: { activeAccess: true, source, grantedAt: new Date() },
    create: { userId, activeAccess: true, source, grantedAt: new Date() },
  });
}

export function appOrigin(request: Request): string {
  const env = process.env.APP_ORIGIN?.trim();
  if (env) return env.replace(/\/$/, "");
  const url = new URL(request.url);
  return url.origin;
}
