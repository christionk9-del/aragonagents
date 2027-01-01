import { prisma } from "@/lib/server/db";
import { appOrigin, getStripe, grantAccess, stripeConfigured } from "@/lib/server/checkout";
import { error, json, requireUser } from "@/lib/server/http";

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (!auth.user) return auth.response;
  return json({
    mode: "test",
    livePaymentsEnabled: false,
    stripeConfigured: stripeConfigured(),
    sandboxAvailable: true,
    activeAccess: Boolean(auth.user.entitlement?.activeAccess),
    message:
      "Checkout is TEST MODE. Live card charges cannot occur until the owner explicitly enables live payments.",
  });
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (!auth.user) return auth.response;
  const body = (await request.json().catch(() => null)) as { sandbox?: boolean } | null;
  const origin = appOrigin(request);

  if (body?.sandbox || !stripeConfigured()) {
    const providerId = `sandbox_${auth.user.id}_${Date.now()}`;
    await prisma.checkoutSession.create({
      data: {
        userId: auth.user.id,
        provider: "sandbox",
        providerId,
        status: "complete",
        mode: "test",
      },
    });
    await grantAccess(auth.user.id, "sandbox_test_mode");
    return json({
      mode: "test",
      sandbox: true,
      url: `${origin}/app?checkout=sandbox`,
      message: "Sandbox test-mode checkout completed. No payment was collected.",
    });
  }

  try {
    const stripe = getStripe();
    if (!stripe) return error("Stripe is not configured.", 500);
    const price = process.env.STRIPE_PRICE_ID?.trim();
    if (!price) return error("STRIPE_PRICE_ID is not set.", 500);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [{ price, quantity: 1 }],
      success_url: `${origin}/app?checkout=success`,
      cancel_url: `${origin}/checkout?canceled=1`,
      customer_email: auth.user.email,
      client_reference_id: auth.user.id,
      metadata: { userId: auth.user.id, mode: "test" },
    });
    await prisma.checkoutSession.create({
      data: {
        userId: auth.user.id,
        provider: "stripe",
        providerId: session.id,
        status: "created",
        mode: "test",
      },
    });
    return json({ mode: "test", sandbox: false, url: session.url });
  } catch (err) {
    return error(err instanceof Error ? err.message : "Checkout failed.", 500);
  }
}
