import { createHash, randomBytes } from "node:crypto";

export const makeTrackingToken = () => randomBytes(32).toString("base64url");
export const trackingDigest = (token: string) => createHash("sha256").update(token).digest("hex");
