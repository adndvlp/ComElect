import { createHash, timingSafeEqual } from "node:crypto";
import { sql } from "@payloadcms/db-postgres";
import { APIError, type CollectionBeforeValidateHook } from "payload";
import { transactionDatabase } from "./database";

export const PUBLIC_REGISTRATION = "comelectPublicRegistration";

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

export function validInstallationCode(value: unknown, env: NodeJS.ProcessEnv, now = Date.now()) {
  const expected = env.BOOTSTRAP_CODE;
  const expiresAt = Date.parse(env.BOOTSTRAP_EXPIRES_AT ?? "");
  return typeof value === "string" && value.length <= 256 && !!expected && expected.length >= 32
    && Number.isFinite(expiresAt) && expiresAt > now && timingSafeEqual(digest(value), digest(expected));
}

export const protectUserCreation: CollectionBeforeValidateHook = async ({ data, operation, req }) => {
  if (!data) return data;
  const { setupCode, ...userData } = data;
  if (operation !== "create") return userData;
  if (req.user?.role === "admin") return userData;
  if (req.context?.[PUBLIC_REGISTRATION] === true) {
    return { ...userData, role: "customer", stripeCustomerId: null };
  }

  if (!validInstallationCode(setupCode, process.env)) {
    throw new APIError("El código de instalación es inválido o venció.", 403);
  }
  const transactionID = await req.transactionID;
  if (transactionID == null) throw new APIError("La instalación requiere una transacción.", 503);
  const db = transactionDatabase(req.payload, transactionID);
  const claim = await db.execute(sql`
    INSERT INTO comelect_installation (id)
    SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM users)
    ON CONFLICT (id) DO NOTHING RETURNING id
  `);
  if (claim.rows.length !== 1) throw new APIError("La cuenta inicial ya fue creada.", 409);
  return { ...userData, role: "admin", stripeCustomerId: null };
};
