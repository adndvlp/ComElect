import { NextResponse } from "next/server";
import { AuthenticationError, getPayload, LockedAuth } from "payload";
import { z } from "zod";
import config from "@/payload.config";
import { CommerceError, readBody, readJSON, respond } from "@/src/commerce/http";

const credentials = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  password: z.string().min(1).max(128),
});

export async function POST(request: Request) {
  return respond(async () => {
    const contentType = request.headers.get("content-type") ?? "";
    const multipart = contentType.startsWith("multipart/form-data");
    let data;
    if (multipart) {
      const body = await readBody(request, 12_288);
      let parsed: unknown;
      try {
        const form = await new Response(new Uint8Array(body), { headers: { "Content-Type": contentType } }).formData();
        const raw = form.get("_payload");
        parsed = typeof raw === "string" ? JSON.parse(raw) : null;
      } catch {
        throw new CommerceError(400, "invalid_login", "Revisa tus datos de acceso.");
      }
      data = credentials.parse(parsed);
    } else {
      data = await readJSON(request, credentials, 4096);
    }
    const payload = await getPayload({ config });
    const denied = new CommerceError(401, "invalid_login", "Correo o contraseña incorrectos.");
    let result;
    try {
      result = await payload.login({ collection: "users", data, overrideAccess: false });
    } catch (error) {
      if (error instanceof AuthenticationError || error instanceof LockedAuth) throw denied;
      throw error;
    }
    if (!result.token || !result.user || (multipart && result.user.role === "customer")) throw denied;
    const { id, email, firstName, lastName, role } = result.user;
    const response = NextResponse.json({ success: true, user: { id, email, firstName, lastName, role } });
    response.cookies.set("payload-token", result.token, {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/",
      maxAge: Math.max(0, (result.exp ?? 0) - Math.floor(Date.now() / 1000)),
    });
    return response;
  });
}
