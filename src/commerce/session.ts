import { createHash, randomBytes } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { getPayload } from "payload";
import config from "@/payload.config";
import type { Buyer } from "./store";

const sessionCookie = "comelect-checkout";

export async function commerceBuyer(request: NextRequest, create = false) {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: request.headers });
  const rawCookie = request.cookies.get(sessionCookie)?.value;
  const validCookie = rawCookie && /^[a-f0-9]{64}$/.test(rawCookie) ? rawCookie : undefined;
  const newSession = !user && !validCookie && create ? randomBytes(32).toString("hex") : undefined;
  const session = validCookie ?? newSession;
  const sessionOwner = session ? `guest:${createHash("sha256").update(session).digest("hex")}` : undefined;
  const buyer: Buyer | undefined = user ? { owner: `user:${user.id}`, user, sessionOwner }
    : sessionOwner ? { owner: sessionOwner } : undefined;
  return { payload, buyer, newSession };
}

export function withCheckoutSession(data: unknown, session?: string) {
  const response = NextResponse.json(data);
  if (session) response.cookies.set(sessionCookie, session, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
