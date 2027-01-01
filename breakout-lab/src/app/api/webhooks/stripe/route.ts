import { prisma } from "@/lib/server/db";
import { getStripe, grantAccess } from "@/lib/server/checkout";
import { error, json } from "@/lib/server/http";

export async function POST(request: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!stripe || !secret) return error("Stripe webhook is not configured.", 503);
  const signature = request.headers.get("stripe-signature");
  if (!signature) return error("Missing Stripe signature.", 400);
  const payload = await request.text();
  let event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch {
    return error("Invalid webhook signature.", 400);
  }

  const seen = await prisma.webhookEvent.findUnique({ where: { id: event.id } });
  if (seen) return json({ received: true, duplicate: true });

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const userId = session.metadata?.userId || session.client_reference_id;
    if (userId) {
      await grantAccess(userId, "stripe_test_mode");
      await prisma.checkoutSession.updateMany({
        where: { providerId: session.id },
        data: { status: "complete" },
      });
    }
  }

  await prisma.webhookEvent.create({ data: { id: event.id } });
  return json({ received: true });
}
