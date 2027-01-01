import { requireUser, json } from "@/lib/server/http";

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (!auth.user) return auth.response;
  return json({
    id: auth.user.id,
    email: auth.user.email,
    displayName: auth.user.displayName,
    activeAccess: Boolean(auth.user.entitlement?.activeAccess),
    entitlementSource: auth.user.entitlement?.source ?? "none",
  });
}
