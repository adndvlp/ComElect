import { NextResponse, type NextRequest } from "next/server";

const requestCounts = new Map<string, { count: number; resetsAt: number }>();

function rateLimit(path: string) {
  if (/^\/api\/users\/(create|login|first-register|forgot-password|reset-password)$/.test(path)) return ["auth", 60] as const;
  if (path.startsWith("/api/v1/commerce/checkout")) return ["checkout", 240] as const;
  if (path === "/api/v1/commerce/orders/track/resend") return ["tracking-mail", 30] as const;
  if (path === "/api/track-order" || path === "/api/v1/commerce/orders/track") return ["tracking", 120] as const;
  return ["api", 1200] as const;
}

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === "/api/v1/commerce/webhooks/stripe") {
    return NextResponse.next();
  }

  const mutation = !["GET", "HEAD", "OPTIONS"].includes(request.method);
  const orderStatus = request.method === "GET" && path.startsWith("/api/v1/commerce/orders/");
  if (!mutation && !orderStatus) return NextResponse.next();
  const origin = request.headers.get("origin");
  const applicationURL = process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL;
  const expected = applicationURL ? new URL(applicationURL).origin : request.nextUrl.origin;
  if ((origin && origin !== expected) || request.headers.get("sec-fetch-site") === "cross-site") {
    return NextResponse.json({ code: "forbidden_origin", error: "Origen no permitido." }, { status: 403 });
  }

  const [bucket, limit] = orderStatus ? ["order-status", 1800] : rateLimit(path);
  const now = Date.now();
  const previous = requestCounts.get(bucket);
  const window = previous && previous.resetsAt > now ? previous : { count: 0, resetsAt: now + 60_000 };
  if (window.count >= limit) {
    return NextResponse.json({ code: "rate_limit", error: "Vuelve a intentar en un momento." }, {
      status: 429, headers: { "Retry-After": String(Math.ceil((window.resetsAt - now) / 1000)) },
    });
  }
  window.count++;
  requestCounts.set(bucket, window);

  if (Number(request.headers.get("content-length")) > 6_000_000) {
    return NextResponse.json({ code: "body_too_large", error: "La solicitud supera el tamaño permitido." }, { status: 413 });
  }
  return NextResponse.next();
}

export const config = { matcher: "/api/:path*" };
