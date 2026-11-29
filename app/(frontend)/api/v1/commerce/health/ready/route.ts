import { databaseReady } from "@/src/config/readiness";
import { readRuntimeConfig } from "@/src/config/runtime";

export const dynamic = "force-dynamic";

let probe: Promise<boolean> | undefined;

export async function GET() {
  probe ??= databaseReady(readRuntimeConfig().databaseURI).finally(() => { probe = undefined; });
  const ready = await probe;
  return Response.json({ status: ready ? "ok" : "unavailable" }, {
    status: ready ? 200 : 503, headers: { "Cache-Control": "no-store" },
  });
}
